// Your record on this browser: games played, wins, streaks, the shows you've
// watched with us ("Play it again"), and the Sound / Haptics switches.
//
// The web has no accounts (no Sign in with Apple), so everything iOS keeps on
// the server for a signed-in player lives here in localStorage instead. Every
// read and write is wrapped: private mode or a full quota just means nothing
// is remembered, never a crash.
//
//   localStorage keys
//     wpb-games          multiplayer game records, newest first (cap 50)
//     wpb-recent-shows   RecentShowsStore: shows you played, newest first (cap 12)
//     wpb-sound          '0' = off (default on)
//     wpb-haptics        '0' = off (default on)

import { useSyncExternalStore } from 'react'
import { PACK_TOKENS } from './packTokens'

export const GAMES_KEY = 'wpb-games'
export const RECENT_SHOWS_KEY = 'wpb-recent-shows'
export const SOUND_KEY = 'wpb-sound'
export const HAPTICS_KEY = 'wpb-haptics'

const GAMES_CAP = 50
const SHOWS_CAP = 12

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch { return fallback }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* not remembered */ }
  bump()
}

// One tiny change feed so every screen that reads these re-renders together.
let version = 0
const listeners = new Set()
function bump() { version++; listeners.forEach((fn) => fn()) }
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if ([GAMES_KEY, RECENT_SHOWS_KEY, SOUND_KEY, HAPTICS_KEY].includes(e.key)) bump()
  })
}
/** Re-render on any profile change. Returns a counter; read the data with the getters. */
export const useProfileVersion = () => useSyncExternalStore(subscribe, () => version, () => version)

// MARK: - Settings (iOS SettingsStore)

export const soundEnabled = () => { try { return localStorage.getItem(SOUND_KEY) !== '0' } catch { return true } }
export const hapticsEnabled = () => { try { return localStorage.getItem(HAPTICS_KEY) !== '0' } catch { return true } }
export function setSound(on) { try { localStorage.setItem(SOUND_KEY, on ? '1' : '0') } catch { /* ignore */ } bump() }
export function setHaptics(on) { try { localStorage.setItem(HAPTICS_KEY, on ? '1' : '0') } catch { /* ignore */ } bump() }

// MARK: - Pack from a game's theme blob

/** The built-in pack slug a game row's theme payload came from, or null. */
export function packSlugForTheme(theme) {
  if (!theme) return null
  const ap = String(theme.accentPrimary || '').toLowerCase()
  const ms = String(theme.markedSquareColor || '').toLowerCase()
  return PACK_TOKENS.find((p) => p.accentPrimary.toLowerCase() === ap && p.markedSquareColor.toLowerCase() === ms)?.slug || null
}

// MARK: - Multiplayer games (iOS game_history, kept on this browser)

/**
 * A finished game you were in:
 * { gameId, code, title, watching, showRef, packSlug, pattern, playedAt (ms),
 *   won, place (1-based or null), score, marked, photos, extraTaps, players, winners: [{ id, name }] }
 */
export const readGames = () => {
  const list = read(GAMES_KEY, [])
  return Array.isArray(list) ? list.filter((g) => g && g.gameId) : []
}

/** Record (or refresh) a finished game. Keyed by gameId, so a reload never
 *  double counts. Returns true the first time a game is recorded. */
export function recordGame(rec) {
  if (!rec?.gameId) return false
  const list = readGames()
  const i = list.findIndex((g) => g.gameId === rec.gameId)
  if (i >= 0) {
    const prev = list[i]
    // Keep the original date; refresh what the server knows now.
    list[i] = { ...prev, ...rec, playedAt: prev.playedAt || rec.playedAt }
  } else {
    list.unshift({ playedAt: Date.now(), ...rec })
  }
  list.sort((a, b) => (b.playedAt || 0) - (a.playedAt || 0))
  write(GAMES_KEY, list.slice(0, GAMES_CAP))
  return i < 0
}

/**
 * Played / Wins / Streak / Best, competitive games only (solo rounds stay out
 * of the math, as on iOS). Streak = wins in a row counting back from your
 * latest game; Best = the longest run you've had.
 */
export function profileStats(games = readGames()) {
  const played = games.length
  const wins = games.filter((g) => g.won).length
  const newestFirst = [...games].sort((a, b) => (b.playedAt || 0) - (a.playedAt || 0))
  let streak = 0
  for (const g of newestFirst) { if (g.won) streak++; else break }
  let best = 0, run = 0
  for (const g of [...newestFirst].reverse()) { run = g.won ? run + 1 : 0; best = Math.max(best, run) }
  return { played, wins, streak, best }
}

// MARK: - Recent shows (iOS RecentShowsStore: the "Play it again" shelf)

/**
 * { id, name, artworkUrl, packSlug, playCount, lastPlayedAt }. `id` is the show
 * ref's "source-id" when there is one, else the lowercased name.
 */
export const readRecentShows = () => {
  const list = read(RECENT_SHOWS_KEY, [])
  return Array.isArray(list) ? list.filter((s) => s && s.id && s.name) : []
}

/**
 * Record a game with this show. Bumps an existing entry (count, recency, pack)
 * or inserts a new one at the front. `show` is a show_ref ({ source, id, name,
 * artworkUrl }) or just a name. Exported so Hosting and Solo can call it too.
 */
export function recordRecentShow(show, packSlug = null) {
  const ref = typeof show === 'string' ? { name: show } : (show || {})
  const name = String(ref.name || '').trim()
  if (!name) return
  const id = ref.source && ref.id != null ? `${ref.source}-${ref.id}` : name.toLowerCase()
  const list = readRecentShows()
  const i = list.findIndex((s) => s.id === id)
  let entry
  if (i >= 0) {
    entry = { ...list[i], name, artworkUrl: ref.artworkUrl || list[i].artworkUrl || null,
      playCount: (list[i].playCount || 1) + 1, lastPlayedAt: Date.now() }
    if (packSlug) entry.packSlug = packSlug
    list.splice(i, 1)
  } else {
    entry = { id, name, artworkUrl: ref.artworkUrl || null, packSlug: packSlug || null, playCount: 1, lastPlayedAt: Date.now() }
  }
  list.unshift(entry)
  write(RECENT_SHOWS_KEY, list.slice(0, SHOWS_CAP))
}

export function removeRecentShow(id) { write(RECENT_SHOWS_KEY, readRecentShows().filter((s) => s.id !== id)) }
export function clearRecentShows() { write(RECENT_SHOWS_KEY, []) }

export const nightsCaption = (n) => (n === 1 ? '1 night' : `${n || 1} nights`)
