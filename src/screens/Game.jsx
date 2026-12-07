// The live board: draft nudge, one-away tension, the activity whisper, the card.
import Board from '../components/Board'
import { ApprovalPanel, WrapCapsule } from '../components/host/HostControls'
import HowItWorks from '../components/game/HowItWorks'
import { WaveStrip } from '../components/game/SecondWave'
import { useHoldToUndo } from '../components/useHoldToUndo'

export default function Game({ s, styleId }) {
  const { canDraft, oneAway, pulses, card, tropes, marked, taps, playing, wave } = s
  // Hold a dabbed square (or right-click it) to undo, as on iOS.
  const holdProps = useHoldToUndo({ isMarked: (i) => marked.has(i), onUndo: s.unmark, enabled: playing })
  return (
    <div className="board-area">
      {canDraft && (
        <button className="draft-banner" onClick={() => s.setDraftOpen(true)}>
          ✨ New card. Make it yours before your first dab.
        </button>
      )}
      <ApprovalPanel s={s} />
      {oneAway && <div className="oneaway">🔥 One square from bingo</div>}
      {wave && <WaveStrip away={s.waveAway} bonus={s.bonus} />}
      <div className="pulse-slot" aria-live="polite">
        {pulses.length > 0 && <div className="pulse-pill" key={pulses[pulses.length - 1].id}>{pulses[pulses.length - 1].msg}</div>}
      </div>
      {playing && <HowItWorks />}
      <div className="board-hold" {...holdProps}>
        <Board card={card} tropes={tropes} marked={marked} taps={taps} styleId={styleId} glow={oneAway}
          targets={wave ? s.waveTargets : undefined} finale={s.finaleCells}
          onTap={(i) => { if (playing) s.setSheet(i) }} />
      </div>
      <WrapCapsule s={s} />
    </div>
  )
}
