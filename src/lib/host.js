// Hosting: the host-only RPCs, with exactly the payloads the iOS app sends
// (Services/Backend/SupabaseService.swift + CreateGameModel.createRoom), so a
// web-hosted room and an iOS-hosted room are the same row to every client.
//
//   create_game(p_genre_id, p_pattern, p_is_public, p_max_players, p_theme,
//               p_custom_tropes, p_watching, p_show_ref)        -> games
//   set_player_name(p_game_id, p_name)                           -> player_states
//   start_game / end_game(p_game_id)                             -> games
//   approve_winner / reject_winner(p_game_id, p_user_id)         -> games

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

/** [Trope] as iOS encodes it: emoji, text, and description only when present. */
export function tropesPayload(tropes = []) {
  return tropes.map((t) => {
    const o = { emoji: String(t.emoji ?? ''), text: String(t.text ?? '') }
    if (t.description) o.description = String(t.description)
    return o
  })
}

function rpcError(error, fallback) {
  const m = String(error?.message || '').toLowerCase()
  if (m.includes('not_authenticated')) return 'Hang on, still getting you signed in. Try again.'
  if (m.includes('invalid_max_players')) return 'Pick between 2 and 24 players.'
  if (m.includes('not_host')) return 'Only the host can do that.'
  if (m.includes('fetch') || m.includes('network')) return 'No connection right now. Try again in a moment.'
  return fallback
}

/**
 * Mint a room. Returns the games row (code, host_id, theme, custom_tropes…).
 * Mirrors createRoom: genre id null (the pack travels on the row), invite-only
 * for 1.0, then the host's per-game name (best-effort, never blocks entry).
 */
export async function createGame({ genre, pattern, maxPlayers, watching, showRef, hostName }) {
  await ensureSession()
  const { data, error } = await supabase.rpc('create_game', {
    p_genre_id: null,
    p_pattern: pattern,
    p_is_public: false,
    p_max_players: maxPlayers,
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
