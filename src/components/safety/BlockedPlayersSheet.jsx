// Blocked players (iOS BlockedPlayersSheet): who you've blocked on this
// browser, with Unblock. Opened from Profile > Settings.

import { Sheet } from '../Sheet'
import { blockList, useBlockList } from '../../lib/safety'
import { buzz } from '../../lib/game'
import { HandIcon } from './Safety'
import '../../styles/safety.css'

export default function BlockedPlayersSheet({ onClose }) {
  const entries = useBlockList()
  return (
    <Sheet onClose={onClose} title="Blocked players" className="blocked-sheet">
      {entries.length === 0 ? (
        <div className="blocked-empty">
          <span className="blocked-empty__icon"><HandIcon /></span>
          <strong>No one&apos;s blocked</strong>
          <p>Tap ⋯ on a player or a photo in a game to block them.</p>
        </div>
      ) : (
        <>
          <ul className="blocked-list">
            {entries.map((e) => (
              <li key={e.id} className="blocked-row">
                <span className="blocked-row__icon"><HandIcon /></span>
                <span className="blocked-row__name">{e.name}</span>
                <button type="button" className="blocked-row__unblock" aria-label={`Unblock ${e.name}`}
                  onClick={() => { buzz(10); blockList.unblock(e.id) }}>Unblock</button>
              </li>
            ))}
          </ul>
          <p className="blocked-note">Blocking only changes what you see on this device.</p>
        </>
      )}
      <button type="button" className="btn2 btn2--secondary btn2--block blocked-done" onClick={onClose}>Done</button>
    </Sheet>
  )
}
