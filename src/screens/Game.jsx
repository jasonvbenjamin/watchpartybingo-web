// The live board: draft nudge, one-away tension, the activity whisper, the card.
import Board from '../components/Board'
import { ApprovalPanel, WrapCapsule } from '../components/host/HostControls'

export default function Game({ s, styleId }) {
  const { canDraft, oneAway, pulses, card, tropes, marked, taps, playing } = s
  return (
    <div className="board-area">
      {canDraft && (
        <button className="draft-banner" onClick={() => s.setDraftOpen(true)}>
          ✨ New card. Make it yours before your first dab.
        </button>
      )}
      <ApprovalPanel s={s} />
      {oneAway && <div className="oneaway">🔥 One square from bingo</div>}
      <div className="pulse-slot" aria-live="polite">
        {pulses.length > 0 && <div className="pulse-pill" key={pulses[pulses.length - 1].id}>{pulses[pulses.length - 1].msg}</div>}
      </div>
      <Board card={card} tropes={tropes} marked={marked} taps={taps} styleId={styleId} glow={oneAway}
        onTap={(i) => { if (playing) s.setSheet(i) }} />
      <WrapCapsule s={s} />
    </div>
  )
}
