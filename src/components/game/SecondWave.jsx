// The second wave: the moment the room's first bingo lands, the game turns into
// a points chase for everyone, winners included. Every new line is +5, a
// blackout is +15, and finale squares pay +3 on top. Numbers: lib/blowout.
import { WAVE_LINE_BONUS, BLACKOUT_BONUS, FINALE_BONUS } from '../../lib/blowout'
import { prefersReducedMotion } from '../../lib/game'

/** Above the board while the wave is on: where your next bonus is. */
export function WaveStrip({ away, bonus }) {
  return (
    <div className="wave-strip" role="status">
      <span className="wave-strip__tag">🌊 Second wave</span>
      <span className="wave-strip__text">
        {away === 1 ? <b>One square from a bonus line</b> : away > 1 ? <>Next bonus line: <b>{away} away</b></> : <b>Every square is lit</b>}
      </span>
      {bonus?.total > 0 && <span className="wave-strip__pts">+{bonus.total}</span>}
    </div>
  )
}

/** The full-screen beat when the wave opens. Tap anywhere to play on. */
export function WaveSplash({ winnerName, iWon, onClose }) {
  const still = prefersReducedMotion()
  return (
    <div className="wave-splash" role="dialog" aria-modal="true" aria-label="Second wave" onClick={onClose}>
      <div className={`wave-splash__card${still ? ' is-still' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="wave-splash__wave" aria-hidden="true">🌊</div>
        <div className="wave-splash__kicker">{iWon ? 'You called it. Now run it up.' : `${winnerName || 'Someone'} got bingo.`}</div>
        <h2 className="wave-splash__title">Second wave</h2>
        <p className="wave-splash__sub">The show isn&apos;t over and neither is the game.</p>
        <ul className="wave-splash__rules">
          <li><b>+{WAVE_LINE_BONUS}</b><span>every new line</span></li>
          <li><b>+{FINALE_BONUS}</b><span>every finale square</span></li>
          <li><b>+{BLACKOUT_BONUS}</b><span>blackout</span></li>
        </ul>
        <p className="wave-splash__fine">Most points takes every place after the bingos.</p>
        <button type="button" className="wave-splash__go" onClick={onClose}>Keep dabbing</button>
      </div>
    </div>
  )
}
