// The BINGO moment (iOS WinCelebrationView): a card stamped BINGO, confetti (a
// calm gold burst under reduced motion), the chime, the score, and "Share the
// win": a real image of the winning card. Snaps from the night sit underneath.

import { useEffect, useRef, useState } from 'react'
import Button from '../Button'
import { chime, buzz, prefersReducedMotion } from '../../lib/game'
import { patternOf } from '../../lib/engine'
import { renderShareCard, shareOrDownload } from '../../lib/shareCard'
import SnapAlbum from './SnapAlbum'

const CONFETTI = ['#E2482D', '#F0B429', '#1F4D3A', '#FBF6EC']

export default function WinCelebration({ genreName, pattern, stats, share, theme, snaps = [], onPlayAgain, onDone }) {
  const [stamp, setStamp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const blob = useRef(null)
  const reduce = prefersReducedMotion()

  useEffect(() => {
    chime(); buzz([18, 40, 30])
    const t = setTimeout(() => setStamp(true), 150)
    // Draw the share image up front, like iOS, so the share sheet opens at once.
    renderShareCard({ ...share, genreName, pattern, stats, theme }).then((b) => { blob.current = b })
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onShare = async () => {
    setBusy(true); setNote('')
    try {
      const b = blob.current || await renderShareCard({ ...share, genreName, pattern, stats, theme })
      const how = await shareOrDownload(b, 'watch-party-bingo-win.png', {
        title: `My winning ${genreName} card`, text: `BINGO on ${genreName}. Watch Party Bingo`,
      })
      if (how === 'downloaded') setNote('Saved to your downloads.')
      if (how === 'failed') setNote('Could not make the image. Try again.')
    } finally { setBusy(false) }
  }

  const colors = [...CONFETTI, theme.lit, theme.tile]
  return (
    <div className="win-overlay" role="dialog" aria-modal="true" aria-label="Bingo">
      {reduce
        ? <div className="win-burst" aria-hidden="true" />
        : (
          <div className="win-confetti" aria-hidden="true">
            {Array.from({ length: 48 }, (_, i) => (
              <span key={i} style={{
                left: `${(i * 37) % 100}%`, background: colors[i % colors.length],
                animationDelay: `${(i % 12) * 0.08}s`, animationDuration: `${2.4 + (i % 5) * 0.3}s`,
                '--spin': `${(i % 2 ? 1 : -1) * (180 + (i % 4) * 90)}deg`,
              }} />
            ))}
          </div>
        )}
      <div className="win-scroll">
        <div className="win-card">
          <div className="win-stamp-wrap">
            <span className="win-halftone" aria-hidden="true" />
            <h2 className={`win-stamp${stamp ? ' is-in' : ''}`}>BINGO</h2>
          </div>
          <p className="win-sub">{patternOf(pattern).name} complete on {genreName}</p>
          <div className="win-stats">
            <Stat value={stats.totalMarked} label="Marked" icon="✓" />
            <Stat value={stats.extraTaps} label="Extra Dabs" icon="👆" />
            <Stat value={stats.points} label="Points" icon="★" />
          </div>
          {snaps.length > 0 && <SnapAlbum snaps={snaps} compact />}
          <div className="win-actions">
            <Button block icon="↻" onClick={onPlayAgain}>Play Again</Button>
            <Button block kind="gold" icon="⇪" onClick={onShare} disabled={busy}>{busy ? 'Making your card…' : 'Share the win'}</Button>
            {note && <p className="dim tiny win-note" role="status">{note}</p>}
            <Button block kind="secondary" onClick={onDone}>Done</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Stat({ value, label, icon }) {
  return (
    <div className="win-stat">
      <span className="win-stat__icon" aria-hidden="true">{icon}</span>
      <span className="win-stat__n">{value}</span>
      <span className="win-stat__l">{label}</span>
    </div>
  )
}
