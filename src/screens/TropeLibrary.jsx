// /tropes: the Trope Library, 1:1 with iOS Features/TropeLibrary. Every square
// in the game, sectioned by deck, searchable over title and description. Pure
// reference: no play action, no selection.

import { useMemo, useState } from 'react'
import { Link } from '../router'
import { paths } from '../routes'
import { useGenres } from '../lib/genres'
import { CONTENT_SQUARES } from '../lib/bingo'
import ThemedRoom from '../components/ThemedRoom'
import TropeIcon from '../components/TropeIcon'
import { PackIcon } from '../components/PackIcon'
import SiteFooter from '../components/SiteFooter'
import '../styles/solo.css'

export default function TropeLibrary() {
  const { genres, loading } = useGenres()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()

  const decks = useMemo(() => genres.filter((g) => g.tropes?.length), [genres])
  const total = decks.reduce((n, g) => n + g.tropes.length, 0)
  const sections = useMemo(() => decks.map((g) => ({
    genre: g,
    tropes: q ? g.tropes.filter((t) => t.text.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q)) : g.tropes,
  })).filter((s) => s.tropes.length), [decks, q])
  const matches = sections.reduce((n, s) => n + s.tropes.length, 0)

  return (
    <ThemedRoom phone className="screen library">
      <div className="wrap library__wrap">
        <div className="nav-bar">
          <Link className="back-link" to={paths.home()}>‹ Home</Link>
          <h1 className="nav-bar__title">Trope Library</h1>
          <span className="nav-bar__spacer" />
        </div>

        <label className="search-field">
          <span aria-hidden="true">🔍</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search every square" aria-label="Search every square" />
        </label>

        <header className="library__head">
          <h2>Every Square</h2>
          <p className="dim">
            {!decks.length
              ? (loading ? 'Loading the library…' : 'The library needs a connection. Try again in a moment.')
              : q
                ? `${matches} ${matches === 1 ? 'square' : 'squares'} in ${sections.length} ${sections.length === 1 ? 'deck' : 'decks'}`
                : `${total} squares across ${decks.length} decks. Your card draws ${CONTENT_SQUARES} of them.`}
          </p>
        </header>

        {decks.length > 0 && sections.length === 0 && (
          <div className="tpl-none"><span aria-hidden="true">🔍</span><p>No squares match “{query.trim()}”</p></div>
        )}

        {sections.map(({ genre, tropes }) => (
          <section key={genre.slug} className="library__deck" aria-label={genre.name}>
            <h3 className="library__deck-head">
              <PackIcon genre={genre} size={24} />
              <Link to={paths.pack(genre.slug)}>{genre.name}</Link>
              <span>{tropes.length}</span>
            </h3>
            <div className="library__grid">
              {tropes.map((t) => (
                <article key={t.text} className="library__card">
                  <TropeIcon trope={t} styleId={genre.slug} className="library__icon" />
                  <h4>{t.text}</h4>
                  {t.description && <p>{t.description}</p>}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
      <SiteFooter />
    </ThemedRoom>
  )
}
