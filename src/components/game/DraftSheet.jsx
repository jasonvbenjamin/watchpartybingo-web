// Every player's "make it yours" moment, as a swipe deck: tonight's tropes one
// at a time. Swipe right (or tap Calling it) to keep a trope on your card, left
// (or Skip) to keep it off, Meh to move on. Up to 6 calls and the pack's skip
// limit. Players pick tropes, never positions: the card itself is dealt from
// these picks and shows when the show starts. Each pick re-deals and
// re-publishes YOUR card through onToggle; the window closes at your first dab.

import { useEffect, useRef, useState } from 'react'
import TropeIcon from '../TropeIcon'

const SWIPE_PX = 90
// End-of-deck art, made with Higgsfield for every pack. PREVIEW ONLY: it loads
// from Higgsfield's CDN until the PNG is copied into public/art.
const DECK_DONE_ART = 'https://d8j0ntlcm91z4.cloudfront.net/user_3EB2pXq6wJdlvtQYVAIppUZwTx8/hf_20261207_203431_f5e1cbd2-40f2-4d68-9643-59cea2be1c5d.png'

export default function DraftSheet({ tropes, styleId, want, avoid, canDraft, wantCap, avoidCap, onToggle, onClose }) {
  const total = tropes.length
  // Start on the first trope you haven't decided on yet.
  const [at, setAt] = useState(() => {
    if (new URLSearchParams(window.location.search).has('deckend')) return total // TEMP: preview screenshot hook, remove before merge
    const first = tropes.findIndex((_, i) => !want.includes(i) && !avoid.includes(i))
    return first === -1 ? total : first
  })
  const [history, setHistory] = useState([]) // [{ i, kind }] so Undo can step back
  const [drag, setDrag] = useState(0)
  const [leaving, setLeaving] = useState(null) // 'want' | 'avoid' | 'pass' for the exit animation
  const start = useRef(null)

  const wantFull = want.length >= wantCap
  const avoidFull = avoidCap <= 0 || avoid.length >= avoidCap
  const t = tropes[at]
  const done = at >= total

  function decide(kind) {
    if (done || leaving) return
    if (kind === 'want' && wantFull && !want.includes(at)) return
    if (kind === 'avoid' && avoidFull && !avoid.includes(at)) return
    const i = at
    // onToggle flips membership; only call it when the state actually changes.
    if (kind === 'want' && !want.includes(i)) onToggle(i, 'want')
    if (kind === 'avoid' && !avoid.includes(i)) onToggle(i, 'avoid')
    setHistory((h) => [...h, { i, kind }])
    setLeaving(kind)
    setTimeout(() => { setLeaving(null); setDrag(0); setAt(i + 1) }, 180)
  }

  function undo() {
    const last = history[history.length - 1]
    if (!last || leaving) return
    if (last.kind === 'want' && want.includes(last.i)) onToggle(last.i, 'want')
    if (last.kind === 'avoid' && avoid.includes(last.i)) onToggle(last.i, 'avoid')
    setHistory((h) => h.slice(0, -1))
    setAt(last.i)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') decide('want')
      else if (e.key === 'ArrowLeft') decide('avoid')
      else if (e.key === 'ArrowDown') decide('pass')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onDown = (e) => { if (!done) { start.current = e.clientX; e.currentTarget.setPointerCapture?.(e.pointerId) } }
  const onMove = (e) => { if (start.current != null) setDrag(e.clientX - start.current) }
  const onUp = () => {
    if (start.current == null) return
    start.current = null
    if (drag > SWIPE_PX) decide('want')
    else if (drag < -SWIPE_PX) decide('avoid')
    else setDrag(0)
  }

  if (!canDraft) {
    return (
      <div className="deck" role="dialog" aria-modal="true" aria-label="Your card is set">
        <div className="deck__end">
          <div className="deck__emoji">🔒</div>
          <h2 className="deck__title">Your card is set</h2>
          <p className="deck__sub">Picks close at your first dab.</p>
          <button type="button" className="btn2 btn2--gold btn2--lg" onClick={onClose}>Back to the game</button>
        </div>
      </div>
    )
  }

  const offset = leaving === 'want' ? 480 : leaving === 'avoid' ? -480 : leaving === 'pass' ? 0 : drag
  const tilt = offset / 18
  const lean = drag > 30 ? 'want' : drag < -30 ? 'avoid' : ''

  return (
    <div className="deck" role="dialog" aria-modal="true" aria-label="Pick your tropes">
      <div className="deck__top">
        <button type="button" className="deck__ghost" onClick={undo} disabled={!history.length}>Undo</button>
        <span className="deck__progress">{done ? 'All done' : `${at + 1} of ${total}`}</span>
        <button type="button" className="deck__done" onClick={onClose}>Done</button>
      </div>
      <div className="deck__counts">
        <span className={`deck__pill deck__pill--want${wantFull ? ' is-full' : ''}`}>♥ Calling it {want.length}/{wantCap}</span>
        {avoidCap > 0 && <span className={`deck__pill${avoidFull ? ' is-full' : ''}`}>✕ Skip {avoid.length}/{avoidCap}</span>}
      </div>

      {done ? (
        <div className="deck__end">
          <img className="deck__hero" src={DECK_DONE_ART} alt="" width="240" height="240" />
          <h2 className="deck__title">That&apos;s the deck</h2>
          <p className="deck__sub">Your card is dealt from your picks. You&apos;ll see it when the show starts.</p>
          <button type="button" className="btn2 btn2--gold btn2--lg" onClick={onClose}>Done</button>
        </div>
      ) : (
        <>
          <div className="deck__stage">
            {tropes[at + 1] && <div className="deck__card deck__card--next" aria-hidden="true" />}
            <div key={at} className={`deck__card${lean ? ` lean-${lean}` : ''}${leaving ? ' is-leaving' : ''}${leaving === 'pass' ? ' is-pass' : ''}`}
              style={{ transform: `translateX(${offset}px) rotate(${tilt}deg)` }}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <span className="deck__stamp deck__stamp--want" aria-hidden="true">CALLING IT</span>
              <span className="deck__stamp deck__stamp--avoid" aria-hidden="true">SKIP</span>
              <span className="deck__art"><TropeIcon trope={t} styleId={styleId} /></span>
              <h2 className="deck__name">{t.text}</h2>
              {t.description && <p className="deck__desc">{t.description}</p>}
              {want.includes(at) && <span className="deck__badge">♥ You&apos;re calling it</span>}
              {avoid.includes(at) && <span className="deck__badge">✕ Skipped</span>}
            </div>
          </div>
          <div className="deck__actions">
            <button type="button" className="deck__btn deck__btn--avoid" onClick={() => decide('avoid')}
              disabled={avoidFull && !avoid.includes(at)} aria-label="Skip">✕<span>Skip</span></button>
            <button type="button" className="deck__btn deck__btn--pass" onClick={() => decide('pass')} aria-label="Meh, next">Meh</button>
            <button type="button" className="deck__btn deck__btn--want" onClick={() => decide('want')}
              disabled={wantFull && !want.includes(at)} aria-label="Calling it">♥<span>Calling it</span></button>
          </div>
          <p className="deck__hint">
            {wantFull && !want.includes(at)
              ? 'You’ve called 6. Skip or Meh the rest, or tap Done.'
              : 'Swipe right if you’re calling it, left to skip it.'}
          </p>
        </>
      )}
    </div>
  )
}
