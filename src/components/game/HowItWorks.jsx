// The first-time explainer: a small card right above the first playable board
// (solo or live) that says how to play, once. "Got it" puts it away for good
// on this device (localStorage wpb-seen-how-it-works). A gentle fade in and
// out, and none at all under prefers-reduced-motion.

import { useState } from 'react'
import { prefersReducedMotion } from '../../lib/game'

export const SEEN_HOW_KEY = 'wpb-seen-how-it-works'

const seen = () => { try { return localStorage.getItem(SEEN_HOW_KEY) === '1' } catch { return false } }
/** A mouse or trackpad, where right-click is the natural undo. */
const pointerIsFine = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches

export default function HowItWorks() {
  const [state, setState] = useState(() => (seen() ? 'gone' : 'shown'))
  const [desktop] = useState(pointerIsFine)
  if (state === 'gone') return null

  const dismiss = () => {
    try { localStorage.setItem(SEEN_HOW_KEY, '1') } catch { /* private mode: it just shows again next time */ }
    if (prefersReducedMotion()) { setState('gone'); return }
    setState('leaving')
    // Matches the 0.2s fade; a timer rather than animationend, which a
    // throttled background tab may never deliver.
    setTimeout(() => setState('gone'), 220)
  }

  return (
    <section className={`how-it-works${state === 'leaving' ? ' is-leaving' : ''}`} aria-labelledby="how-it-works-title">
      <div className="how-it-works__text">
        <h2 id="how-it-works-title" className="how-it-works__title">How it works</h2>
        <ul className="how-it-works__lines">
          <li>Tap a square when it happens on screen.</li>
          <li>Repeats score again.</li>
          <li>Hold a square to take back your last dab.{desktop ? ' Right-click works too.' : ''}</li>
        </ul>
      </div>
      <button type="button" className="btn2 btn2--secondary btn2--sm how-it-works__ok" onClick={dismiss}>Got it</button>
    </section>
  )
}
