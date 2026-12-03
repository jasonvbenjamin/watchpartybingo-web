// "Share the win": renders your winning card to a PNG (lib/winCard) and hands
// it to the share sheet, or downloads it on a desktop browser.

import { useState } from 'react'
import { renderWinCard, shareWinCard } from '../../lib/winCard'
import '../../styles/results.css'

export default function ShareWinButton({ card, tropes, marked, pattern, theme, playerName, showName, stats, award = null, className = '', compact = false, kind = 'gold' }) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  if (!Array.isArray(card) || card.length !== 25) return null
  const go = async (e) => {
    e?.stopPropagation()
    if (busy) return
    setBusy(true); setNote('')
    try {
      const blob = await renderWinCard({ card, tropes, marked, pattern, theme, playerName, showName, stats, award })
      const how = await shareWinCard(blob, showName)
      if (how === 'downloaded') setNote('Saved your card')
    } catch {
      setNote("Couldn't make the image. Try again.")
    } finally { setBusy(false) }
  }
  return (
    <span className={`share-win ${compact ? 'share-win--compact' : ''} ${className}`}>
      <button type="button" className={`btn2 btn2--${kind} btn2--md share-win__btn`} onClick={go} disabled={busy}>
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
          <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2.3"
            strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
        <span>{busy ? 'Making your card…' : 'Share the win'}</span>
      </button>
      {note && <span className="share-win__note" role="status">{note}</span>}
    </span>
  )
}
