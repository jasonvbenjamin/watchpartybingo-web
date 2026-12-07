// The host's in-game controls (iOS MultiplayerGameView approvalPanel +
// wrapCapsule + the wrap confirmation).
//
// Wrapping up is the payoff, not the damage: it's how the room gets the
// standings and the winning cards, so it reads as closing credits, not a red
// demolition button. It's still one-way, so it asks first.

import { useState } from 'react'
import { Modal } from '../Sheet'
import Button from '../Button'
import { squaresAway } from '../../lib/bingo'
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

/** The host's one door to the ending; it exists on every night, bingo or not.
 *  The first bingo is not the end of the game: everyone else is still playing
 *  for their own (and, in the second wave, for points). So the confirm says
 *  who you'd be cutting off, and Keep Playing is the button that's easy to hit. */
export function WrapCapsule({ s }) {
  const [confirming, setConfirming] = useState(false)
  if (!s.isHost || !s.playing) return null
  const key = (x) => (x || '').toLowerCase()
  const won = new Set((s.winners || []).map((w) => key(w.user_id)))
  const still = (s.players || []).filter((p) => !won.has(key(p.user_id)) && key(p.user_id) !== key(s.uid))
  const close = still.filter((p) => squaresAway(p.marked || [], s.pattern) <= 2).length
  const ask = still.length
    ? `${still.length} ${still.length === 1 ? 'player is' : 'players are'} still playing for their own bingo`
    : 'Everyone else is still dabbing'
  return (
    <>
      <button type="button" className="wrap-capsule" onClick={() => setConfirming(true)}
        aria-label="End the game for everyone and show the results">
        <span aria-hidden="true">🏁</span> End game for everyone
      </button>
      {confirming && (
        <Modal onClose={() => setConfirming(false)} label="Are you sure you want to end the game?" className="wrap-confirm">
          <div className="wrap-confirm__emoji" aria-hidden="true">✋</div>
          <h2>Are you sure? The show&apos;s still on.</h2>
          <p className="dim">
            {ask}{close > 0 ? `, and ${close} ${close === 1 ? 'is' : 'are'} two squares or less away` : ''}.
            {' '}Ending now stops every board in the room. Best saved for the credits.
          </p>
          <Button block onClick={() => setConfirming(false)}>Keep playing</Button>
          <Button block kind="secondary" disabled={s.hostBusy} onClick={async () => { await s.endGame(); setConfirming(false) }}>
            {s.hostBusy ? 'Ending…' : 'End it for everyone'}
          </Button>
        </Modal>
      )}
    </>
  )
}
