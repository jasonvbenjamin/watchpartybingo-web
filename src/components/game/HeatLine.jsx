// Who in the room is close, by name, live (iOS MultiplayerGameView.heatLine):
// "🔥 One away: Priya and Sam" lit, "Two away: Jo" quieter beside it. Always on
// while anyone is close, so the room feels it without opening the leaderboard.
// Everyone but you (your own state has its own banner); never a winner or a
// blocked player; never which square.
import { squaresAway, FREE_INDEX } from '../../lib/bingo'
import { useSafety } from '../safety/Safety'

const key = (s) => (s || '').toLowerCase()

function list(names) {
  if (names.length <= 1) return names[0] || ''
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`
}

export default function HeatLine({ players, pattern, uid, winners, playing }) {
  const { isBlocked } = useSafety()
  if (!playing) return null
  const won = new Set((winners || []).map((w) => key(w.user_id)))
  const one = []
  const two = []
  for (const p of players || []) {
    const k = key(p.user_id)
    if (!k || k === key(uid) || won.has(k) || isBlocked(p.user_id)) continue
    const away = squaresAway(new Set([...(p.marked || []), FREE_INDEX]), pattern)
    if (away === 1) one.push(p.name)
    else if (away === 2) two.push(p.name)
  }
  if (!one.length && !two.length) return null
  return (
    <div className="heat-line" aria-live="polite">
      {one.length > 0 && <span className="heat-chip heat-chip--one">🔥 One away: {list(one)}</span>}
      {two.length > 0 && <span className="heat-chip heat-chip--two">Two away: {list(two)}</span>}
    </div>
  )
}
