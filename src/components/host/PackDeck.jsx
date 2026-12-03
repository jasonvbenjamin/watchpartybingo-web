// The pack deck, ported from iOS Features/Shared/PackDeck.swift:
//   DeckCarousel  one card centred at a time, neighbours scaled back and dimmed,
//                 the next card peeking so "there's more" needs no dots.
//   PackDeckCard  the pack card: art, name, trope count, a line about it.
//   DeckChip      the small gold badge riding a card ("Great match").
// Swipe on touch, scroll or the arrow buttons on desktop, arrow keys anywhere.

import { useCallback, useEffect, useRef } from 'react'
import { PackIcon } from '../PackIcon'
import { themeForGenre } from '../../lib/theme'
import '../../styles/host.css'

export function DeckChip({ children, icon = '✨' }) {
  return <span className="deck-chip"><span aria-hidden="true">{icon}</span>{children}</span>
}

export function PackDeckCard({ genre, badge }) {
  const t = themeForGenre(genre)
  return (
    <span className="deck-card__body" style={{ background: t.card }}>
      <span className="deck-card__top">
        <PackIcon genre={genre} size={96} />
        {badge && <DeckChip icon={badge.icon}>{badge.text}</DeckChip>}
      </span>
      <span className="deck-card__name">{genre.name}</span>
      <span className="deck-card__meta">
        <span className="deck-card__dot" style={{ background: t.dab }} aria-hidden="true" />
        {genre.tropeCount} tropes
      </span>
      {genre.about && <span className="deck-card__about">{genre.about}</span>}
    </span>
  )
}

/**
 * items: [{ id, render(focused) , label, onPick }]
 * focused / onFocus: the centred card's id. jump: bump to re-centre on `focused`.
 */
export function DeckCarousel({ items, focused, onFocus, jump = 0, label = 'Packs' }) {
  const rail = useRef(null)
  const raf = useRef(0)
  const lastFocused = useRef(focused)
  lastFocused.current = focused

  const cardEls = () => [...(rail.current?.querySelectorAll('[data-deck-id]') || [])]

  const scrollTo = useCallback((id, smooth = true) => {
    const el = rail.current?.querySelector(`[data-deck-id="${CSS.escape(id)}"]`)
    if (!el || !rail.current) return
    const left = el.offsetLeft - (rail.current.clientWidth - el.clientWidth) / 2
    rail.current.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' })
  }, [])

  // External focus (first load, the matches landing): bump `jump` and the
  // focused card is brought to centre without an animation.
  useEffect(() => { if (focused) scrollTo(focused, false) }, [jump]) // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = () => {
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(() => {
      const r = rail.current
      if (!r) return
      const mid = r.scrollLeft + r.clientWidth / 2
      let best = null, dist = Infinity
      for (const el of cardEls()) {
        const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid)
        if (d < dist) { dist = d; best = el.dataset.deckId }
      }
      if (best && best !== lastFocused.current) {
        try { navigator.vibrate?.(6) } catch { /* unsupported */ }
        onFocus(best)
      }
    })
  }

  const step = (dir) => {
    const i = items.findIndex((x) => x.id === focused)
    const next = items[Math.min(items.length - 1, Math.max(0, i + dir))]
    if (next) { onFocus(next.id); scrollTo(next.id) }
  }

  return (
    <div className="deck" role="region" aria-roledescription="carousel" aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1) }
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1) }
      }}>
      <button type="button" className="deck__arrow deck__arrow--prev" onClick={() => step(-1)}
        aria-label="Previous pack" disabled={items[0]?.id === focused}>‹</button>
      <div className="deck__rail" ref={rail} onScroll={onScroll}>
        {items.map((it) => (
          <div key={it.id} data-deck-id={it.id} className={`deck__slot${it.id === focused ? ' is-focused' : ''}`}>
            <button type="button" className="deck-card" aria-label={it.label}
              onClick={() => (it.id === focused ? it.onPick() : (onFocus(it.id), scrollTo(it.id)))}>
              {it.render()}
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="deck__arrow deck__arrow--next" onClick={() => step(1)}
        aria-label="Next pack" disabled={items[items.length - 1]?.id === focused}>›</button>
    </div>
  )
}
