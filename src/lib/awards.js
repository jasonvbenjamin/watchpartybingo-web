// Wrap-screen awards: one superlative per player, so nobody leaves with nothing.
//
// Computed from what the server actually holds for every player, so every
// device in the room hands out the same awards:
//   player_states.marked        squares dabbed (FREE is never in it)
//   player_states.photos_taken  snaps
//   player_states.tap_counts    per-square dab counts, IF a client wrote them
//                               (the column exists but nothing fills it today,
//                               so the "<Square> ×N" award only appears once it
//                               does; a device's own local counts would make the
//                               room disagree, so they're not used)
//   player_states.card          the card, to name that square
//   games.winners               bingo order
//
// Priority order; each award goes to at most one player and each player gets at
// most one. Ties go to the earlier bingo, then the name (A to Z).

import { FREE_INDEX, squaresAway } from './bingo'
import { isFinale, linesDone } from './blowout'

const key = (x) => String(x || '').toLowerCase()

export const AWARD_COPY = {
  first: { emoji: '⚡', title: 'First to Bingo', line: 'Called it before anyone.' },
  wave: { emoji: '🌊', title: 'Wave Rider', line: 'One line was never the plan.' },
  finale: { emoji: '🎬', title: 'Stayed for the Ending', line: 'Here for the kiss, not the credits.' },
  eagle: { emoji: '🦅', title: 'Eagle Eye', line: 'Spotted the most squares.' },
  square: { emoji: '🔁', line: "Couldn't stop seeing it" },
  paparazzi: { emoji: '📸', title: 'Paparazzi', line: 'Got it all on camera.' },
  close: { emoji: '🫣', title: 'So Close', line: 'One square from the win.' },
  cool: { emoji: '🧊', title: 'Cool Customer', line: 'Saw it all. Dabbed with restraint.' },
  company: { emoji: '🛋️', title: 'Good Company', line: 'The couch was better with you on it.' },
}

/** Squares dabbed, FREE excluded. */
const dabsOf = (p) => (Array.isArray(p.marked) ? p.marked.filter((i) => i !== FREE_INDEX).length : 0)

/** The square this player dabbed most, from tap_counts: { index, count } or null. */
function topSquare(p) {
  const counts = p.tap_counts
  if (!counts || typeof counts !== 'object') return null
  let best = null
  for (const [k, v] of Object.entries(counts)) {
    const index = Number(k)
    const count = Number(v)
    if (!Number.isInteger(index) || index === FREE_INDEX || !Number.isFinite(count)) continue
    if (!best || count > best.count || (count === best.count && index < best.index)) best = { index, count }
  }
  return best
}

/**
 * @param {object} o
 * @param {object[]} o.players   player_states rows
 * @param {object[]} o.winners   games.winners, in bingo order
 * @param {string}   o.pattern
 * @param {object[]} o.tropes    the game's custom_tropes
 * @returns {Map<string, {id:string, emoji:string, title:string, line:string}>} keyed by lowercased user_id
 */
export function computeAwards({ players = [], winners = [], pattern = 'line', tropes = [] }) {
  const winOrder = new Map(winners.map((w, i) => [key(w.user_id), i]))
  const rows = players.filter((p) => p?.user_id).map((p) => {
    const id = key(p.user_id)
    const win = winOrder.has(id) ? winOrder.get(id) : Infinity
    const card = Array.isArray(p.card) && p.card.length === 25 ? p.card : null
    const marked = Array.isArray(p.marked) ? p.marked : []
    const finale = card ? marked.filter((i) => i !== FREE_INDEX && isFinale(tropes[card[i]])).length : 0
    return { id, p, win, name: key(p.name), dabs: dabsOf(p), snaps: Number(p.photos_taken) || 0, top: topSquare(p),
      lines: linesDone(marked), finale }
  })
  // Earliest bingo, then name, then id so two "Sam"s still settle the same way everywhere.
  const tieBreak = (a, b) => (a.win - b.win) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)

  const out = new Map()
  const open = () => rows.filter((r) => !out.has(r.id))
  const give = (r, award) => { if (r) out.set(r.id, { id: award.id, emoji: award.emoji, title: award.title, line: award.line }) }
  const best = (list, score) => [...list].sort((a, b) => (score(b) - score(a)) || tieBreak(a, b))[0]

  // First to Bingo
  if (winners.length) give(rows.find((r) => r.win === 0), { id: 'first', ...AWARD_COPY.first })

  // Wave Rider: most lines (two or more) once the room had a bingo
  if (winners.length) give(best(open().filter((r) => r.lines >= 2), (r) => r.lines), { id: 'wave', ...AWARD_COPY.wave })

  // Stayed for the Ending: most finale squares
  give(best(open().filter((r) => r.finale >= 1), (r) => r.finale), { id: 'finale', ...AWARD_COPY.finale })

  // Eagle Eye: most squares dabbed
  const eagle = best(open().filter((r) => r.dabs > 0), (r) => r.dabs)
  give(eagle, { id: 'eagle', ...AWARD_COPY.eagle })

  // "<Square> ×N": the single square someone dabbed most, at least 3 times
  const sq = best(open().filter((r) => r.top && r.top.count >= 3), (r) => r.top.count)
  if (sq) {
    const t = Array.isArray(sq.p.card) ? tropes[sq.p.card[sq.top.index]] : null
    if (t?.text) give(sq, { id: 'square', emoji: t.emoji || AWARD_COPY.square.emoji, title: `${t.text} ×${sq.top.count}`, line: AWARD_COPY.square.line })
  }

  // Paparazzi: most snaps
  give(best(open().filter((r) => r.snaps >= 1), (r) => r.snaps), { id: 'paparazzi', ...AWARD_COPY.paparazzi })

  // So Close: one square from the pattern, no bingo
  const close = open().filter((r) => r.win === Infinity && squaresAway(r.p.marked || [], pattern) === 1).sort(tieBreak)[0]
  give(close, { id: 'close', ...AWARD_COPY.close })

  // Cool Customer: fewest dabs
  give(best(open(), (r) => -r.dabs), { id: 'cool', ...AWARD_COPY.cool })

  // Everyone else
  for (const r of open()) give(r, { id: 'company', ...AWARD_COPY.company })
  return out
}
