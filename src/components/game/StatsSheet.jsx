// My Stats + My Snaps + the live-activity toggle.
import { Sheet } from '../Sheet'
import { FREE_INDEX } from '../../lib/bingo'
import { canSnapWithCamera } from '../../lib/device'

export default function StatsSheet({ pts, away, marked, me, snaps = [], liveOn, onToggleLive, onClose }) {
  const contentMarked = [...marked].filter((x) => x !== FREE_INDEX).length
  const total = me?.score ?? pts.total
  const snapped = me?.photos_taken ?? pts.snaps
  const repeats = me?.extra_taps ?? pts.repeats
  return (
    <Sheet onClose={onClose} title="My Stats">
      <div className="dim tiny">{away === 0 ? 'BINGO' : `${away} away`} · {contentMarked}/24 marked</div>
      <div className="points-hero"><div className="dim">Total Points</div><div className="n">{total}</div></div>
      <div className="stat-grid">
        <div className="stat"><div className="n">{contentMarked}</div><div className="lbl">Dabbed</div></div>
        <div className="stat"><div className="n">{snapped}</div><div className="lbl">Snapped</div></div>
        <div className="stat"><div className="n">{repeats}</div><div className="lbl">Repeats</div></div>
      </div>
      <button className="toggle-row" onClick={onToggleLive} aria-pressed={liveOn}>
        <div><div style={{ fontWeight: 700 }}>Live activity</div>
          <div className="dim tiny">See when others mark squares</div></div>
        <div className={`switch${liveOn ? ' on' : ''}`}><span /></div>
      </button>
      <div className="snaps-head">📸 My Snaps ({snaps.length})</div>
      {snaps.length === 0
        ? <div className="snaps-empty">No snaps yet. {canSnapWithCamera() ? 'Tap a square, then Snap it for +3.' : 'Tap a square, then Add a photo for +3.'}</div>
        : <div className="snaps-grid">
            {snaps.map((s) => (
              <div className="snap-thumb" key={s.id}>
                <img src={s.url} alt={s.trope || 'snap'} />
                {s.trope && <span>{s.trope}</span>}
              </div>
            ))}
          </div>}
    </Sheet>
  )
}
