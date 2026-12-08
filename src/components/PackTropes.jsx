// The pack page's "What's on the card": a swipe reel of big trope cards by
// default, or a scrolling list of cards (art left, full description right).
import { useState } from 'react'
import TropeIcon from './TropeIcon'

/** The reel: a swipeable row of big hero cards with the full description showing. */
export function TropeReel({ tropes, styleId }) {
  const [at, setAt] = useState(0)
  const onScroll = (e) => {
    const el = e.currentTarget
    const w = el.firstElementChild?.getBoundingClientRect().width || 1
    setAt(Math.min(tropes.length - 1, Math.round(el.scrollLeft / (w + 12))))
  }
  return (
    <div className="treel">
      <div className="treel__track" onScroll={onScroll}>
        {tropes.map((t, i) => (
          <article key={`${i}${t.text}`} className="treel__card">
            <span className="treel__art"><TropeIcon trope={t} styleId={styleId} /></span>
            <h3 className="treel__name">{t.text}</h3>
            {t.description && <p className="treel__desc">{t.description}</p>}
          </article>
        ))}
      </div>
      <div className="treel__count">{at + 1} of {tropes.length} · swipe for more</div>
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
