// Every player's "make it yours" moment (iOS DraftCardSheet): pick up to 6
// squares you want on your card, bench up to 4 you never want to see. Each
// toggle re-deals and re-publishes YOUR card; the window closes at your first dab.

import { Sheet } from '../Sheet'
import { FREE_INDEX } from '../../lib/bingo'
import TropeIcon from '../TropeIcon'

export default function DraftSheet({ tropes, styleId, card = [], want, avoid, canDraft, wantCap, avoidCap, onToggle, onClose }) {
  return (
    <Sheet onClose={onClose} className="draft-sheet" title={canDraft ? 'Make it yours' : 'Card locked'}>
      {canDraft ? (
        <>
          <p className="def" style={{ textAlign: 'left' }}>
            Your card re-deals as you choose. It locks at your first dab.
          </p>
          {card.length === 25 && (
            <div className="draft-preview" aria-label="Your current card">
              {card.map((tIdx, i) => (
                <div key={i} className={`draft-preview__cell${i === FREE_INDEX ? ' free' : ''}${want.includes(tIdx) ? ' want' : ''}`}>
                  {i === FREE_INDEX ? '★' : tropes[tIdx] ? <span className="draft-icon" aria-hidden="true"><TropeIcon trope={tropes[tIdx]} styleId={styleId} /></span> : '·'}
                </div>
              ))}
            </div>
          )}
          <DraftGroup title="Include" sub="Always on your card" list={want} cap={wantCap} kind="want" tropes={tropes} styleId={styleId} onToggle={onToggle} />
          {avoidCap > 0 && (
            <DraftGroup title="Avoid" sub="Kept off your card" list={avoid} cap={avoidCap} kind="avoid" tropes={tropes} styleId={styleId} onToggle={onToggle} />
          )}
          <button className="btn btn-brand" style={{ marginTop: 18 }} onClick={onClose}>Looks good</button>
        </>
      ) : (
        <>
          <div className="big-emoji">🔒</div>
          <p className="def">Your card locked at your first dab. Everyone plays the card they started with.</p>
          <button className="btn btn-dark" onClick={onClose}>Back to the game</button>
        </>
      )}
    </Sheet>
  )
}

function DraftGroup({ title, sub, list, cap, kind, tropes, styleId, onToggle }) {
  return (
    <div className="draft-group">
      <div className="draft-group__head">
        <div>
          <strong>{title}</strong>
          <span className="dim tiny" style={{ display: 'block' }}>{sub}</span>
        </div>
        <span className={`draft-cap${list.length >= cap ? ' full' : ''}`}>{list.length}/{cap}</span>
      </div>
      <div className="draft-chips">
        {tropes.map((t, i) => (
          <button key={`${kind}${i}`}
            className={`draft-chip${list.includes(i) ? ` on-${kind}` : ''}`}
            disabled={!list.includes(i) && list.length >= cap}
            onClick={() => onToggle(i, kind)}>
            <span className="draft-icon" aria-hidden="true"><TropeIcon trope={t} styleId={styleId} /></span>{t.text}
          </button>
        ))}
      </div>
    </div>
  )
}
