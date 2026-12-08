// The pack page's "What's on the card": a swipe reel of big trope cards by
// default, or a scrolling list of cards (art left, full description right).
import { useState } from 'react'
import TropeIcon from './TropeIcon'

/** The reel: a swipeable row of big hero cards with the full description showing.
 *  It ends on a "That's the pack" card with the next steps, and never wraps around. */
export function TropeReel({ tropes, styleId, onHost, onList }) {
  const [at, setAt] = useState(0)
  const n = tropes.length
  const onScroll = (e) => {
    const el = e.currentTarget
    const max = el.scrollWidth - el.clientWidth
    setAt(max > 0 ? Math.round((el.scrollLeft / max) * n) : 0) // 0..n, n = the end card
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
        <article className="treel__card treel__card--end">
          <span className="treel__end-emoji" aria-hidden="true">🎬</span>
          <h3 className="treel__name">That&apos;s the pack</h3>
          <p className="treel__desc">All {n} tropes. Every card in the game draws from these.</p>
          {onHost && <button type="button" className="treel__host" onClick={onHost}>📺 Host this pack</button>}
          {onList && <button type="button" className="treel__list" onClick={onList}>See them all as a list</button>}
        </article>
      </div>
      <div className="treel__count">{at >= n ? `That's all ${n}` : `${at + 1} of ${n} · swipe for more`}</div>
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
