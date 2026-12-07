// The second half: finale squares and the second wave.
//
// The SERVER is the score (player_states.bonus_points, folded into score by the
// wpb_player_bonus trigger). This file mirrors that math so a dab feels instant
// and the board can point at the next payoff. Keep the numbers in step with
// public._wpb_bonus:
//   finale square dabbed            +3 (on top of the dab's own point)
//   second wave (room's first bingo): +5 for every line after your first,
//                                     +15 for a blackout
// Everything here is switched on per game by games.blowout, so older rooms
// (and rooms a pre-update iPhone made) play exactly as before.

import { FREE_INDEX, CARD_SIZE } from './bingo'

export const FINALE_BONUS = 3
export const WAVE_LINE_BONUS = 5
export const BLACKOUT_BONUS = 15
/** Finale squares guaranteed on every web-dealt card (when the deck has them). */
export const FINALE_PER_CARD = 2

const LINES = [
  [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24],
  [0, 5, 10, 15, 20], [1, 6, 11, 16, 21], [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24],
  [0, 6, 12, 18, 24], [4, 8, 12, 16, 20],
]

/** Rules on for this room? */
export const blowoutOn = (game) => !!game?.blowout

/** The second wave is open once the room has its first bingo. */
export const waveOpen = (game) => blowoutOn(game) && (!!game?.wave_at || (game?.winners || []).length > 0)

export const isFinale = (trope) => trope?.finale === true

/** Deck indices of the finale squares. */
export function finaleIndices(tropes = []) {
  const out = []
  tropes.forEach((t, i) => { if (isFinale(t)) out.push(i) })
  return out
}

const withFree = (marked) => { const m = new Set(marked); m.add(FREE_INDEX); return m }

/** Completed lines on the board. */
export function linesDone(marked) {
  const m = withFree(marked)
  return LINES.filter((l) => l.every((i) => m.has(i))).length
}

/** Cells that would complete a NEW line right now (one away). */
export function nextLineTargets(marked) {
  const m = withFree(marked)
  const out = new Set()
  for (const l of LINES) {
    const missing = l.filter((i) => !m.has(i))
    if (missing.length === 1) out.add(missing[0])
  }
  return out
}

/** Fewest squares to a new line (0 never: a done line doesn't count). */
export function nextLineAway(marked) {
  const m = withFree(marked)
  let best = Infinity
  for (const l of LINES) {
    const n = l.filter((i) => !m.has(i)).length
    if (n > 0 && n < best) best = n
  }
  return best === Infinity ? 0 : best
}

/** The local mirror of public._wpb_bonus. */
export function bonusFor({ game, card = [], marked }) {
  if (!blowoutOn(game)) return { total: 0, finale: 0, lines: 0, blackout: 0 }
  const tropes = game?.custom_tropes || []
  const m = new Set(marked)
  let finale = 0
  if (card.length === CARD_SIZE) {
    for (const i of m) {
      if (i === FREE_INDEX) continue
      if (isFinale(tropes[card[i]])) finale += FINALE_BONUS
    }
  }
  let lines = 0, blackout = 0
  if (waveOpen(game)) {
    lines = WAVE_LINE_BONUS * Math.max(0, linesDone(m) - 1)
    const all = withFree(m)
    if (all.size >= CARD_SIZE) blackout = BLACKOUT_BONUS
  }
  return { total: finale + lines + blackout, finale, lines, blackout }
}
