// MOCK (preview only): three looks for a pack's "What's on the card" list,
// switched with ?look=cards | tiles | reel. With no ?look the old list shows.
import { useState } from 'react'
import TropeIcon from './TropeIcon'

/** 1. Collectible cards: a 2-up grid of portrait cards, tap to flip for the description. */
export function TropeCards({ tropes, styleId }) {
  const [flipped, setFlipped] = useState(() => new Set())
  const flip = (i) => setFlipped((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n })
  return (
    <ul className="tcards">
      {tropes.map((t, i) => (
        <li key={`${i}${t.text}`}>
          <button type="button" className={`tcard${flipped.has(i) ? ' is-flipped' : ''}`} onClick={() => flip(i)}
            aria-label={`${t.text}. ${flipped.has(i) ? t.description || '' : 'Tap to read'}`}>
            <span className="tcard__face tcard__front">
              <span className="tcard__no">{String(i + 1).padStart(2, '0')}</span>
              <span className="tcard__art"><TropeIcon trope={t} styleId={styleId} /></span>
              <span className="tcard__name">{t.text}</span>
            </span>
            <span className="tcard__face tcard__back">
              <span className="tcard__name tcard__name--sm">{t.text}</span>
              <span className="tcard__desc">{t.description}</span>
              <span className="tcard__hint">Tap to flip back</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** 2. Art tiles like the board: 3-up squares, tap one for its sheet. */
export function TropeTiles({ tropes, styleId, onOpen }) {
  return (
    <ul className="ttiles">
      {tropes.map((t, i) => (
        <li key={`${i}${t.text}`}>
          <button type="button" className="ttile" onClick={() => onOpen(t)}>
            <span className="ttile__art"><TropeIcon trope={t} styleId={styleId} /></span>
            <span className="ttile__name">{t.text}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** 3. The reel: a swipeable row of big hero cards with the full description showing. */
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

/** The description's opening line ("Cue the snow."), or its first clause when it has none. */
export function hookOf(desc = '') {
  const first = desc.split(/(?<=[.!?])\s/)[0] || ''
  if (first.length <= 60) return first
  const lead = first.split(':')[0]
  return lead.length < first.length && lead.length <= 48 ? `${lead}…` : first // long ones clamp to two lines
}

/** 1b. No-flip cards: art, name and the hook always showing; a tap opens the full read. */
export function TropeHookCards({ tropes, styleId, onOpen }) {
  return (
    <ul className="tcards">
      {tropes.map((t, i) => {
        const hook = hookOf(t.description)
        return (
          <li key={`${i}${t.text}`}>
            <button type="button" className="tcard tcard--hook" onClick={() => onOpen(t)}>
              <span className="tcard__face tcard__front">
                <span className="tcard__no">{String(i + 1).padStart(2, '0')}</span>
                <span className="tcard__art"><TropeIcon trope={t} styleId={styleId} /></span>
                <span className="tcard__name">{t.text}</span>
                {hook && <span className="tcard__hook">{hook}</span>}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Elevated list: art on a pack-coloured tile, the name, and the hook. Tap for the full read. */
export function TropeList({ tropes, styleId, onOpen }) {
  return (
    <ul className="tlist">
      {tropes.map((t, i) => {
        const hook = hookOf(t.description)
        return (
          <li key={`${i}${t.text}`}>
            <button type="button" className="tlist__row" onClick={() => onOpen(t)}>
              <span className="tlist__art"><TropeIcon trope={t} styleId={styleId} /></span>
              <span className="tlist__text">
                <span className="tlist__name">{t.text}</span>
                {hook && <span className="tlist__hook">{hook}</span>}
              </span>
              <span className="tlist__chev" aria-hidden="true">›</span>
            </button>
          </li>
        )
      })}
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
