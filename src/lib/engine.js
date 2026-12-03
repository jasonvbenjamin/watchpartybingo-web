// The solo game engine, ported 1:1 from iOS Core/Engine:
//   SeededGenerator.swift (SplitMix64 over an FNV-1a seed)
//   CardGenerator.swift   (generateCardWithDrafts: wants first, avoids benched, two shuffles)
//   BingoEngine.swift     (line / four corners / X / blackout; remaining; winning indices)
//   SquareEngine.swift    (mark, dab again, unmark, THE scoring rule)
// Pure functions, no storage, no network. Solo is the same game as live, just
// only you in the room.

import { CONTENT_SQUARES, FREE_INDEX, CARD_SIZE } from './bingo'

const MASK = 0xFFFFFFFFFFFFFFFFn

/** SeededGenerator: SplitMix64. `seed` is a BigInt (0 is remapped like iOS). */
export function seededGenerator(seed) {
  let state = BigInt.asUintN(64, BigInt(seed)) || 0x9E3779B97F4A7C15n
  return {
    next() {
      state = (state + 0x9E3779B97F4A7C15n) & MASK
      let z = state
      z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & MASK
      z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & MASK
      return z ^ (z >> 31n)
    },
  }
}

/** SeededGenerator.makeSeed: FNV-1a 64 over the UTF-8 bytes of "gameId|playerId". */
export function makeSeed(gameId, playerId = 'solo-player') {
  let h = 1469598103934665603n
  for (const b of new TextEncoder().encode(`${gameId}|${playerId}`)) {
    h = ((h ^ BigInt(b)) * 1099511628211n) & MASK
  }
  return h
}

/** A fresh random 64-bit seed, as a decimal string (safe in JSON/localStorage). */
export function randomSeed() {
  const a = new Uint32Array(2)
  try { crypto.getRandomValues(a) } catch { a[0] = Math.random() * 2 ** 32; a[1] = Math.random() * 2 ** 32 }
  return ((BigInt(a[0]) << 32n) | BigInt(a[1])).toString()
}

export const newGameId = () => {
  try { return crypto.randomUUID() } catch { return `${Date.now()}-${Math.random().toString(36).slice(2)}` }
}

function fisherYates(a, rng) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Number(rng.next() % BigInt(i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
}

/**
 * CardGenerator.generateCardWithDrafts. Returns 25 trope indices with FREE (-1)
 * at 12, or null when the pool can't fill a card (iOS throws insufficientTropes).
 */
export function generateCard(tropeCount, { want = [], avoid = [], rng }) {
  if (tropeCount < CONTENT_SQUARES) return null
  const seen = new Set()
  const wantClean = want.filter((i) => i >= 0 && i < tropeCount && !seen.has(i) && seen.add(i)).slice(0, CONTENT_SQUARES)
  const avoidSet = new Set(avoid)
  const wantSet = new Set(wantClean)
  const remaining = []
  for (let i = 0; i < tropeCount; i++) if (!wantSet.has(i) && !avoidSet.has(i)) remaining.push(i)
  fisherYates(remaining, rng)
  let selected = [...wantClean, ...remaining.slice(0, CONTENT_SQUARES - wantClean.length)]
  if (selected.length < CONTENT_SQUARES) {
    const chosen = new Set(selected)
    const filler = avoid.filter((i) => i >= 0 && i < tropeCount && !chosen.has(i))
    fisherYates(filler, rng)
    selected = selected.concat(filler.slice(0, CONTENT_SQUARES - selected.length))
  }
  if (selected.length !== CONTENT_SQUARES) return null
  fisherYates(selected, rng) // second shuffle = placement
  return [...selected.slice(0, 12), -1, ...selected.slice(12, 24)]
}

/** A card from a fixed seed (custom cards, template previews) or a game id (packs). */
export function dealCard(tropeCount, { seed, gameId, want = [], avoid = [] }) {
  const rng = seededGenerator(seed != null ? BigInt(seed) : makeSeed(gameId))
  return generateCard(tropeCount, { want, avoid, rng })
}

// ---- BingoEngine ----

export const LINES = [
  [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24],
  [0, 5, 10, 15, 20], [1, 6, 11, 16, 21], [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24],
  [0, 6, 12, 18, 24], [4, 8, 12, 16, 20],
]
const FOUR_CORNERS = [0, 4, 20, 24]
const X_PATTERN = [0, 4, 6, 8, 12, 16, 18, 20, 24]
const BLACKOUT = Array.from({ length: CARD_SIZE }, (_, i) => i)

/** BingoPattern: raw values match the backend. */
export const PATTERNS = [
  { id: 'line', name: 'Line', detail: 'Any row, column, or diagonal', preview: [10, 11, 12, 13, 14], target: 5 },
  { id: 'four_corners', name: 'Four Corners', detail: 'All four corner squares', preview: FOUR_CORNERS, target: 4 },
  { id: 'x_pattern', name: 'X Pattern', detail: 'Both diagonals crossing the free space', preview: X_PATTERN, target: 9 },
  { id: 'blackout', name: 'Blackout', detail: 'Every single square on the card', preview: BLACKOUT, target: 25 },
]
export const patternOf = (id) => PATTERNS.find((p) => p.id === id) || PATTERNS[0]

const normalize = (marked) => { const s = new Set(marked); s.add(FREE_INDEX); return s }

export function squaresRemaining(marked, pattern) {
  const m = normalize(marked)
  const need = (s) => s.filter((i) => !m.has(i)).length
  switch (pattern) {
    case 'four_corners': return need(FOUR_CORNERS)
    case 'x_pattern': return need(X_PATTERN)
    case 'blackout': return need(BLACKOUT)
    default: return Math.min(...LINES.map(need))
  }
}

export const checkWin = (marked, pattern) => squaresRemaining(marked, pattern) === 0

export function winningIndices(marked, pattern) {
  const m = normalize(marked)
  switch (pattern) {
    case 'four_corners': return FOUR_CORNERS
    case 'x_pattern': return X_PATTERN
    case 'blackout': return BLACKOUT
    default: return LINES.find((l) => l.every((i) => m.has(i))) || []
  }
}

/** Footer progress, 0...1 (GameBoardView.progressValue). */
export function progressValue(marked, pattern) {
  const target = patternOf(pattern).target
  const done = Math.max(0, target - squaresRemaining(marked, pattern))
  return Math.min(1, done / target)
}

// ---- SquareEngine ----

/**
 * THE scoring rule, both modes (mirrors the server's _compute_score):
 * content squares (not FREE) + photos x 2 + extra taps, where extra taps is
 * every repeat after the first. `taps` is { [cellIndex]: count }.
 */
export function scoreStats(marked, taps, photoCount) {
  const extraTaps = Object.values(taps || {}).reduce((n, c) => n + Math.max(0, c - 1), 0)
  const totalMarked = [...marked].filter((i) => i !== FREE_INDEX).length
  return { totalMarked, photosTaken: photoCount, extraTaps, points: totalMarked + photoCount * 2 + extraTaps }
}
