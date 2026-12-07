// The square's sheet: learn what the trope means, then choose how to score it.
// Matches iOS SquareInteractionSheet beat for beat. Dab leads (it's ~9 taps in
// 10); Snap is the quieter second action.

import { Sheet } from '../Sheet'
import TropeIcon from '../TropeIcon'
import { snapLabel } from '../../lib/device'

export default function TileSheet({ trope, styleId, marked, tapCount = 0, finale = false, onClose, onDab, onSnap }) {
  // A snap pays 2 for the photo, plus 1 for the square only if it's new.
  // A finale square pays 3 more the first time it's dabbed (lib/blowout).
  const first = marked ? 0 : 1 + (finale ? 3 : 0)
  const snapPts = 2 + first
  return (
    <Sheet onClose={onClose} className="tile-sheet" title={undefined}>
      <div className="tile-sheet__badge">
        {trope ? <TropeIcon trope={trope} styleId={styleId} className="tile-sheet__icon" /> : <span>⭐</span>}
      </div>
      <h2>{trope?.text || 'Square'}</h2>
      <p className="def">{trope?.description || 'Spot it on screen, then dab it. Snap a photo of the room when it happens and it’s worth more.'}</p>
      {finale && <div className="tile-sheet__finale">🎬 Finale square: +3 bonus the first time you dab it</div>}
      {tapCount > 1 && <div className="tile-sheet__count">Dabbed {tapCount}× so far</div>}
      <button className="action action-dab" onClick={onDab}>
        <span>{marked ? '✓ Dab again' : 'Dab it'}</span><span className="pts">+{marked ? 1 : first}</span>
      </button>
      <button className="action action-snap" onClick={onSnap}>
        <span>📸 {snapLabel()}</span><span className="pts">+{snapPts}</span>
      </button>
    </Sheet>
  )
}
