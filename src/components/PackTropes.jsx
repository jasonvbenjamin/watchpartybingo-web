// The pack page's "What's on the card": a swipe reel of big trope cards by
// default, or a scrolling list of cards (art left, full description right).
import { useEffect, useRef, useState } from 'react'
import TropeIcon from './TropeIcon'

/** The reel: a swipeable row of big hero cards with the full description showing.
 *  It loops: past the last card you land on the first again, with a small
 *  "From the top" cue, so nobody has to swipe back. A copy of the last card sits
 *  before the first and a copy of the first after the last; when a swipe settles
 *  on a copy, the track jumps to the real card without animating. */
export function TropeReel({ tropes, styleId }) {
  const n = tropes.length
  const track = useRef(null)
  const settle = useRef(0)
  const [at, setAt] = useState(0)
  const [wrapped, setWrapped] = useState(false)

  const centerOn = (child) => {
    const el = track.current
    const c = el?.children[child]
    if (!c) return
    // Snap off for the jump so iOS doesn't animate or re-snap it.
    el.style.scrollSnapType = 'none'
    el.scrollLeft = c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2
    requestAnimationFrame(() => { el.style.scrollSnapType = '' })
  }
  const nearest = () => {
    const el = track.current
    const mid = el.scrollLeft + el.clientWidth / 2
    let best = 0, dist = Infinity
    Array.from(el.children).forEach((c, i) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid)
      if (d < dist) { dist = d; best = i }
    })
    return best // 0 = copy of the last, 1..n = real cards, n + 1 = copy of the first
  }

  useEffect(() => { centerOn(1) }, [n]) // start on the real first card
  useEffect(() => {
    if (!wrapped) return undefined
    const t = setTimeout(() => setWrapped(false), 1600)
    return () => clearTimeout(t)
  }, [wrapped])

  const onScroll = () => {
    const i = nearest()
    setAt(i === 0 ? n - 1 : i === n + 1 ? 0 : i - 1)
    clearTimeout(settle.current)
    settle.current = setTimeout(() => {
      const j = nearest()
      if (j === n + 1) { centerOn(1); setWrapped(true) }
      else if (j === 0) centerOn(n)
    }, 140)
  }

  const card = (t, i, copy) => (
    <article key={`${copy || ''}${i}${t.text}`} className="treel__card" aria-hidden={copy ? 'true' : undefined}>
      <span className="treel__no">{i + 1} of {n}</span>
      <span className="treel__art"><TropeIcon trope={t} styleId={styleId} /></span>
      <h3 className="treel__name">{t.text}</h3>
      {t.description && <p className="treel__desc">{t.description}</p>}
    </article>
  )
  return (
    <div className="treel">
      <div className="treel__track" ref={track} onScroll={onScroll}>
        {n > 1 && card(tropes[n - 1], n - 1, 'pre')}
        {tropes.map((t, i) => card(t, i))}
        {n > 1 && card(tropes[0], 0, 'post')}
      </div>
      <div className="treel__count" aria-live="polite">
        {wrapped ? <span className="treel__wrap">↻ From the top</span> : <>{at + 1} of {n} · swipe for more</>}
      </div>
    </div>
  )
}

/** List as cards: art large in the left third, name and the full description in the right two-thirds. */
export function TropeList({ tropes, styleId }) {
  return (
    <ul className="tlist">
      {tropes.map((t, i) => (
        <li key={`${i}${t.text}`} className="tlist__card">
          <span className="tlist__art"><TropeIcon trope={t} styleId={styleId} /></span>
          <span className="tlist__text">
            <span className="tlist__name">{t.text}</span>
            {t.description && <span className="tlist__desc">{t.description}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Two-way view switch for the pack's tropes. */
export function TropeViewToggle({ view, onChange }) {
  return (
    <div className="tview" role="radiogroup" aria-label="How to show the tropes">
      {[['reel', 'Cards'], ['list', 'List']].map(([id, label]) => (
        <button key={id} type="button" role="radio" aria-checked={view === id}
          className={`tview__opt${view === id ? ' is-on' : ''}`} onClick={() => onChange(id)}>
          <span aria-hidden="true">{id === 'reel' ? '▭' : '☰'}</span>{label}
        </button>
      ))}
    </div>
  )
}
