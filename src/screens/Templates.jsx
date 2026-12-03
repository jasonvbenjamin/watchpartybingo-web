// /templates: built-in packs and the cards you've saved, 1:1 with iOS
// Features/TemplateGallery/TemplateGalleryView. Search, a category filter, tap a
// tile to set up a solo game. A saved card's ⋯ holds Play, Host, Duplicate and
// Delete (the iOS context menu).

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useLocation } from '../router'
import { paths } from '../routes'
import { useGenres } from '../lib/genres'
import {
  useCustomCards, duplicateCustomCard, deleteCustomCard, hostCustomPath, CUSTOM_PREFIX, NEUTRAL_PALETTE,
} from '../lib/customCards'
import { soloPath } from '../lib/soloSession'
import { resolveStyle, stageOf } from '../lib/theme'
import ThemedRoom from '../components/ThemedRoom'
import Button from '../components/Button'
import { Sheet } from '../components/Sheet'
import { PackThumb } from '../components/PackIcon'
import SiteFooter from '../components/SiteFooter'
import '../styles/solo.css'

/** TemplateCategory, in iOS order. */
const CATEGORIES = [
  { id: 'movies', title: 'Movies', emoji: '🎬' },
  { id: 'tv-shows', title: 'TV Shows', emoji: '📺' },
  { id: 'sports', title: 'Sports', emoji: '🏆' },
  { id: 'holidays', title: 'Holidays', emoji: '🎄' },
  { id: 'music', title: 'Music', emoji: '🎵' },
  { id: 'food', title: 'Food', emoji: '🍽️' },
  { id: 'games', title: 'Games', emoji: '🎮' },
  { id: 'other', title: 'Other', emoji: '✨' },
]
const FILTERS = [{ id: 'all', title: 'All', emoji: '🗂️' }, ...CATEGORIES, { id: 'mine', title: 'My Cards', emoji: '⭐' }]

/** TemplateGalleryViewModel.category(for:). Live sports packs file under Sports here. */
function categoryFor(slug) {
  if (slug === 'holiday-romance') return 'holidays'
  if (['horror-movies', 'rom-coms', 'sci-fi-fantasy', 'action-spy', 'animated-family'].includes(slug)) return 'movies'
  if (slug === 'cooking-competition') return 'food'
  if (slug.startsWith('live-')) return 'sports'
  return 'tv-shows'
}

export default function Templates() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { genres } = useGenres()
  const cards = useCustomCards()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState(state?.saved ? 'mine' : 'all')
  const [menu, setMenu] = useState(null) // a saved card
  const [confirmDelete, setConfirmDelete] = useState(false)
  const rail = useRef(null)
  useEffect(() => {
    rail.current?.querySelector('.is-on')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [filter])

  const q = search.trim().toLowerCase()
  const shownGenres = useMemo(() => genres
    .filter((g) => filter === 'all' || filter === categoryFor(g.slug))
    .filter((g) => !q || g.name.toLowerCase().includes(q)), [genres, filter, q])
  const shownCards = useMemo(() => cards.filter((c) => !q || (c.title || '').toLowerCase().includes(q)), [cards, q])
  const showsBuiltIns = filter !== 'mine'
  const showsMine = filter === 'all' || filter === 'mine'

  const open = (slug) => navigate(paths.template(slug))
  const closeMenu = () => { setMenu(null); setConfirmDelete(false) }

  return (
    <ThemedRoom phone className="screen templates">
      <div className="wrap templates__wrap">
        <div className="nav-bar">
          <Link className="back-link" to={paths.home()}>‹ Home</Link>
          <h1 className="nav-bar__title">Templates</h1>
          <Link className="nav-bar__link" to={paths.tropes()}>Every square</Link>
        </div>

        <label className="search-field">
          <span aria-hidden="true">🔍</span>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search templates" aria-label="Search templates" />
        </label>

        <div className="chip-rail" role="tablist" aria-label="Filter" ref={rail}>
          {FILTERS.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={filter === f.id}
              className={`chip${filter === f.id ? ' is-on' : ''}`} onClick={() => setFilter(f.id)}>
              <span className="chip__emoji" aria-hidden="true">{f.emoji}</span><span>{f.title}</span>
            </button>
          ))}
        </div>

        {showsBuiltIns && shownGenres.length > 0 && (
          <section className="tpl-section">
            <SectionHead title="Built-in packs" count={shownGenres.length} />
            <div className="tpl-grid">
              {shownGenres.map((g) => (
                <button key={g.slug} type="button" className="tpl-pack" onClick={() => open(g.slug)}>
                  <PackThumb genre={g} size={58} />
                  <span className="tpl-pack__name">{g.name}</span>
                  <span className="tpl-pack__meta">{g.tropeCount} tropes</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {showsMine && (
          <section className="tpl-section">
            <SectionHead title="My Cards" count={shownCards.length} />
            {shownCards.length === 0 && !q ? (
              <div className="tpl-empty">
                <div className="tpl-empty__emoji" aria-hidden="true">✏️</div>
                <strong>No custom cards yet</strong>
                <p>Build your own card with any prompts you like.</p>
                <Button icon="+" to={paths.create()}>Create your own</Button>
              </div>
            ) : (
              <div className="tpl-grid">
                {shownCards.map((c) => <SavedCardTile key={c.id} card={c} onOpen={() => open(`${CUSTOM_PREFIX}${c.id}`)} onMenu={() => setMenu(c)} />)}
                <Link className="tpl-new" to={paths.create()}><span aria-hidden="true">+</span>New card</Link>
              </div>
            )}
          </section>
        )}

        {(showsBuiltIns ? shownGenres.length : 0) + (showsMine ? shownCards.length : 0) === 0 && (q || !showsMine) && (
          <div className="tpl-none"><span aria-hidden="true">🔍</span><p>Nothing matches your search</p></div>
        )}
      </div>
      <SiteFooter />

      {menu && (
        <Sheet onClose={closeMenu} title={`${menu.emoji} ${menu.title}`} className="card-menu">
          {!confirmDelete ? (
            <div className="card-menu__list">
              <Button block icon="▶" onClick={() => navigate(soloPath(`${CUSTOM_PREFIX}${menu.id}`), { state: { back: true } })}>Play</Button>
              <Button block kind="secondary" icon="👥" onClick={() => navigate(hostCustomPath(menu.id))}>Host with friends</Button>
              <Button block kind="secondary" icon="⧉" onClick={() => { duplicateCustomCard(menu.id); closeMenu() }}>Duplicate</Button>
              <Button block kind="secondary" className="card-menu__danger" icon="🗑" onClick={() => setConfirmDelete(true)}>Delete</Button>
            </div>
          ) : (
            <div className="card-menu__list">
              <p className="def">Delete this card from this browser? This can’t be undone.</p>
              <Button block kind="destructive" onClick={() => { deleteCustomCard(menu.id); closeMenu() }}>Delete card</Button>
              <Button block kind="secondary" onClick={() => setConfirmDelete(false)}>Keep it</Button>
            </div>
          )}
        </Sheet>
      )}
    </ThemedRoom>
  )
}

function SectionHead({ title, count }) {
  return <h2 className="tpl-head">{title} <span>{count}</span></h2>
}

function SavedCardTile({ card, onOpen, onMenu }) {
  const p = card.palette || NEUTRAL_PALETTE
  const st = stageOf(resolveStyle({ slug: p.id === 'neutral' ? 'newsprint' : p.id }))
  return (
    <div className="tpl-card" style={{ background: `linear-gradient(135deg, ${st.stageRoom}, ${st.stageTile})`, '--accent-bar': p.markedSquareColor }}>
      <button type="button" className="tpl-card__open" onClick={onOpen}
        aria-label={`${card.title}, custom card, ${card.tropes.length} prompts`}>
        <span className="tpl-card__emoji" aria-hidden="true">{card.emoji}</span>
        <span className="tpl-card__title">{card.title}</span>
        <span className="tpl-card__meta"><i aria-hidden="true" />{card.tropes.length} prompts</span>
      </button>
      <button type="button" className="tpl-card__more" onClick={onMenu} aria-label={`More for ${card.title}`}>⋯</button>
    </div>
  )
}
