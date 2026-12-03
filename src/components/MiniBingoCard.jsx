// A tiny decorative bingo card for the TV: B-I-N-G-O over a 5x5 of raised
// squares, a diagonal lit like stage bulbs (iOS BroadcastParts MiniBingoCard).
const DIAGONAL = new Set([4, 8, 12, 16, 20])

export default function MiniBingoCard({ size = 124, lit = DIAGONAL }) {
  const gap = 4
  const cell = (size - gap * 4 - 12) / 5
  return (
    <div className="mini-card" style={{ '--cell': `${cell}px`, '--gap': `${gap}px` }} aria-hidden="true">
      <div className="mini-card__row">
        {'BINGO'.split('').map((l) => <span key={l} className="mini-card__letter">{l}</span>)}
      </div>
      {[0, 1, 2, 3, 4].map((r) => (
        <div className="mini-card__row" key={r}>
          {[0, 1, 2, 3, 4].map((c) => <span key={c} className={`mini-card__sq${lit.has(r * 5 + c) ? ' is-lit' : ''}`} />)}
        </div>
      ))}
    </div>
  )
}
