// Hosting: the host-only RPCs, with exactly the payloads the iOS app sends
// (Services/Backend/SupabaseService.swift + CreateGameModel.createRoom), so a
// web-hosted room and an iOS-hosted room are the same row to every client.
//
//   create_game(p_genre_id, p_pattern, p_is_public, p_max_players, p_theme,
//               p_custom_tropes, p_watching, p_show_ref)        -> games
//   set_player_name(p_game_id, p_name)                           -> player_states
//   start_game / end_game(p_game_id)                             -> games
//   approve_winner / reject_winner(p_game_id, p_user_id)         -> games
//   set_game_prize(p_game_id, p_prize)                           -> games   (0018)
//   set_next_game(p_game_id, p_next_code)                        -> games   (0018)

import { supabase, ensureSession } from './supabase'
import { cleanShowRef } from './shows'

/** GenreThemePayload(genre:): the six theme keys, so joiners render without the genres table. */
export function themePayload(genre) {
  // iOS decodes every field as required (GenreThemePayload), so a missing one
  // would leave iPhone players unable to open the room. Custom cards only carry
  // two colours; fill the rest from them.
  const t = genre?.theme || {}
  const accent = t.accentPrimary || t.markedSquareColor || '#E2482D'
  const marked = t.markedSquareColor || accent
  return {
    backgroundGradient: t.backgroundGradient || { kind: 'linear', colors: [accent, '#15122B'], angle: 135 },
    accentPrimary: accent,
    accentSecondary: t.accentSecondary || marked,
    accentTertiary: t.accentTertiary || '#FFC83D',
    markedSquareColor: marked,
    decorativeEmojis: t.decorativeEmojis?.length ? t.decorativeEmojis : [genre?.emoji || '🎬'],
  }
}

/** Every room holds this many. No setting: the host never has to guess the guest list. */
export const ROOM_SIZE = 30
/** What the server took before it learned 30 (create_game capped at 24). */
const LEGACY_ROOM_SIZE = 24

/** [Trope] as iOS encodes it: emoji, text, and description only when present.
 *  `finale: true` rides along on ending squares (bonus points); iOS ignores it. */
export function tropesPayload(tropes = []) {
  return tropes.map((t) => {
    const o = { emoji: String(t.emoji ?? ''), text: String(t.text ?? '') }
    if (t.description) o.description = String(t.description)
    if (t.finale === true) o.finale = true
    return o
  })
}

/** create_game at ROOM_SIZE; if the server still caps rooms lower, take its max. */
async function createGameRPC(params) {
  let res = await supabase.rpc('create_game', { ...params, p_max_players: ROOM_SIZE })
  if (res.error && String(res.error.message || '').includes('invalid_max_players')) {
    res = await supabase.rpc('create_game', { ...params, p_max_players: LEGACY_ROOM_SIZE })
  }
  return res
}

function rpcError(error, fallback) {
  const m = String(error?.message || '').toLowerCase()
  if (m.includes('not_authenticated')) return 'Hang on, still getting you signed in. Try again.'
  if (m.includes('not_host')) return 'Only the host can do that.'
  if (m.includes('fetch') || m.includes('network')) return 'No connection right now. Try again in a moment.'
  return fallback
}

/**
 * Mint a room. Returns the games row (code, host_id, theme, custom_tropes…).
 * Mirrors createRoom: genre id null (the pack travels on the row), invite-only
 * for 1.0, then the host's per-game name (best-effort, never blocks entry).
 */
export async function createGame({ genre, pattern, watching, showRef, hostName }) {
  await ensureSession()
  const { data, error } = await createGameRPC({
    p_genre_id: null,
    p_pattern: pattern,
    p_is_public: false,
    p_theme: themePayload(genre),
    p_custom_tropes: tropesPayload(genre.tropes),
    p_watching: watching ?? null,
    p_show_ref: cleanShowRef(showRef),
  })
  if (error) throw new Error(rpcError(error, "Couldn't create the room. Please try again."))
  try { await supabase.rpc('set_player_name', { p_game_id: data.id, p_name: hostName }) } catch { /* best-effort */ }
  return data
}

async function gameRPC(name, params, fallback) {
  const { data, error } = await supabase.rpc(name, params)
  if (error) throw new Error(rpcError(error, fallback))
  return data
}

export const startGame = (gameId) =>
  gameRPC('start_game', { p_game_id: gameId }, "Couldn't start the game. Try again.")
export const endGame = (gameId) =>
  gameRPC('end_game', { p_game_id: gameId }, "Couldn't wrap the game. Try again.")
export const approveWinner = (gameId, userId) =>
  gameRPC('approve_winner', { p_game_id: gameId, p_user_id: userId }, "Couldn't approve that bingo. Try again.")
export const rejectWinner = (gameId, userId) =>
  gameRPC('reject_winner', { p_game_id: gameId, p_user_id: userId }, "Couldn't reject that claim. Try again.")

// MARK: Prize + Run it back (migration 0018)
//
// Both are extras on top of a room that already works, so neither may ever
// block the host: until 0018 is live the RPCs don't exist, and a failure just
// means the room plays without a shared prize or a "Next round" card.

/** Share the prize with the whole room. Returns the fresh games row, or null. */
export async function setGamePrize(gameId, prize) {
  const p = String(prize ?? '').trim()
  if (!gameId || !p) return null
  try {
    const { data, error } = await supabase.rpc('set_game_prize', { p_game_id: gameId, p_prize: p })
    return error ? null : data
  } catch { return null }
}

/** Point a finished game at the next round's code. Returns the games row, or null. */
export async function setNextGame(gameId, nextCode) {
  if (!gameId || !nextCode) return null
  try {
    const { data, error } = await supabase.rpc('set_next_game', { p_game_id: gameId, p_next_code: nextCode })
    return error ? null : data
  } catch { return null }
}

/**
 * "Run it back": a new room with the finished game's exact pack (its theme and
 * custom_tropes as stored, not re-derived), pattern, title and show, the
 * same host name and prize. Then the old game learns the new code so everyone
 * still on the wrap screen can hop over. Returns the new games row.
 */
export async function createRematch(oldGame, { hostName, prize } = {}) {
  await ensureSession()
  const { data, error } = await createGameRPC({
    p_genre_id: null,
    p_pattern: oldGame.pattern || 'line',
    p_is_public: false,
    p_theme: oldGame.theme,
    p_custom_tropes: oldGame.custom_tropes,
    p_watching: oldGame.watching ?? null,
    p_show_ref: oldGame.show_ref ?? null,
  })
  if (error || !data?.id) throw new Error("Couldn't start the next round. Try again.")
  if (hostName) { try { await supabase.rpc('set_player_name', { p_game_id: data.id, p_name: hostName }) } catch { /* best-effort */ } }
  const p = String(prize ?? '').trim()
  if (p) {
    try { localStorage.setItem(`wpb-prize-${data.id}`, p) } catch { /* full */ }
    await setGamePrize(data.id, p)
  }
  await setNextGame(oldGame.id, data.code)
  return data
}
