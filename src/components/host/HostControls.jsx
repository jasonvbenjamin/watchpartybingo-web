// The host's in-game controls (iOS MultiplayerGameView approvalPanel +
// wrapCapsule + the wrap confirmation).
//
// Wrapping up is the payoff, not the damage: it's how the room gets the
// standings and the winning cards, so it reads as closing credits, not a red
// demolition button. It's still one-way, so it asks first.

import { useState } from 'react'
import { Modal } from '../Sheet'
import Button from '../Button'
import '../../styles/host.css'

/** Bingo claims waiting on the host (public rooms; invite rooms auto-approve). */
export function ApprovalPanel({ s }) {
  const pending = s.game?.pending_winners || []
  if (!s.isHost || !pending.length) return null
  const nameFor = (w) => s.players.find((p) => (p.user_id || '').toLowerCase() === (w.user_id || '').toLowerCase())?.name || w.name || 'A player'
  return (
    <section className="approval panel-lift" aria-label="Approve winners">
      <h2 className="setup-label">Approve winners</h2>
      {pending.map((w) => (
        <div className="approval__row" key={w.user_id}>
          <b>{nameFor(w)}</b>
          <span className="approval__btns">
            <button type="button" className="approval__yes" disabled={s.hostBusy}
              onClick={() => s.approveWinner(w.user_id)} aria-label={`Approve ${nameFor(w)}`}>✓</button>
            <button type="button" className="approval__no" disabled={s.hostBusy}
              onClick={() => s.rejectWinner(w.user_id)} aria-label={`Reject ${nameFor(w)}`}>✕</button>
          </span>
        </div>
      ))}
    </section>
  )
}

/** The host's one door to the ending; it exists on every night, bingo or not. */
export function WrapCapsule({ s }) {
  const [confirming, setConfirming] = useState(false)
  if (!s.isHost || !s.playing) return null
  return (
    <>
      <button type="button" className="wrap-capsule" onClick={() => setConfirming(true)}
        aria-label="Wrap up the game and show everyone the results">
        <span aria-hidden="true">🏁</span> {s.winners.length ? 'Wrap it up & see results' : 'Wrap it up & see the stats'}
      </button>
      {confirming && (
        <Modal onClose={() => setConfirming(false)} label="Wrap up and show the results?" className="wrap-confirm">
          <div className="wrap-confirm__emoji" aria-hidden="true">🏁</div>
          <h2>Wrap up and show the results?</h2>
          <p className="dim">The board stops and everyone sees the final standings.</p>
          <Button block disabled={s.hostBusy} onClick={async () => { await s.endGame(); setConfirming(false) }}>
            {s.hostBusy ? 'Wrapping…' : 'Show Results'}
          </Button>
          <Button block kind="secondary" onClick={() => setConfirming(false)}>Keep Playing</Button>
        </Modal>
      )}
    </>
  )
}
