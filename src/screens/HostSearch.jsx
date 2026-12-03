// /host: one search for the whole front door, ported from iOS
// Features/Home/ShowPickerSheet.swift. Two stages:
//   1. Find it: a big search field; shows as poster rows (with a peek), pack
//      hits as chips, your recent shows, and real shelves before you type.
//   2. Stage it: the picked show becomes the set and the packs deal out as a
//      deck, the best match for tonight's show leading, with a pinned
//      "Play <Pack>" so choosing is unmistakable. The last card is Magic Maker
//      (paid, iPhone only), hidden while MAGIC_MAKER_ENABLED is false.
// Picking a pack opens the pack page with the show attached; ?q= prefills.

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams, Link } from '../router'
import { paths } from '../routes'
import { useGenres } from '../lib/genres'
import { themeForGenre } from '../lib/theme'
import {
  searchShows, browseRails, recentShows, lastGenreSlug, showDetail, matchPacks, stageShow,
  isMovie, showSubtitle, showKey,
} from '../lib/shows'
import ThemedRoom from '../components/ThemedRoom'
import Button from '../components/Button'
import SiteFooter from '../components/SiteFooter'
import { ShowArtThumb, ShowPosterCard, ShowHeroCard } from '../components/host/ShowArt'
import { DeckCarousel, PackDeckCard, DeckChip } from '../components/host/PackDeck'
import ShowCardSheet from '../components/host/ShowCardSheet'
import { APP_STORE_URL } from '../components/AppStoreMention'
import { MAGIC_MAKER_ENABLED } from '../lib/config'
import '../styles/host.css'

const MAGIC_ID = 'magic-maker-card'

export default function HostSearch() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { genres } = useGenres()
  const playable = useMemo(() => genres.filter((g) => g.tropeCount > 0), [genres])

  const [query, setQuery] = useState(params.get('q') || '')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [picked, setPicked] = useState(null)
  const [about, setAbout] = useState(null)
  const [rails, setRails] = useState([])
  const [recent] = useState(() => recentShows().slice(0, 5).map((e) => e.ref))
  const inputRef = useRef(null)

  useEffect(() => { let on = true; browseRails().then((r) => on && setRails(r)); return () => { on = false } }, [])
  useEffect(() => { if (!picked) inputRef.current?.focus({ preventScroll: true }) }, [picked])

  // Debounced type-ahead (350 ms, like iOS); a stale answer never lands.
  useEffect(() => {
    const term = query.trim()
    if (term.length < 2) { setResults([]); setSearching(false); return }
    setSearching(true)
    let live = true
    const t = setTimeout(async () => {
      const found = await searchShows(term)
      if (live) { setResults(found); setSearching(false) }
    }, 350)
    return () => { live = false; clearTimeout(t) }
  }, [query])

  const term = query.trim()
  const packHits = term.length >= 2
    ? playable.filter((g) => g.name.toLowerCase().includes(term.toLowerCase()) || g.description.toLowerCase().includes(term.toLowerCase()))
    : []

  const pick = (show) => { setAbout(null); setPicked(show); window.scrollTo(0, 0) }
  const go = (slug, show) => {
    if (show) stageShow(show)
    navigate(paths.pack(slug) + (show ? `?show=${encodeURIComponent(showKey(show))}` : ''), { state: show ? { show } : null })
  }

  return (
    <ThemedRoom className="screen host-search">
      <div className="wrap host-wrap">
        <header className="host-head">
          <h1 className="host-head__title">{picked ? 'Set the stage' : "Find tonight's thing"}</h1>
          <Link to={paths.home()} className="host-head__close" aria-label="Close">✕</Link>
        </header>

        {picked
          ? <PackStage show={picked} genres={playable} onChange={() => setPicked(null)} onAbout={() => setAbout(picked)} onGo={go} />
          : (
            <div className="host-stack">
              <p className="dim">Show, movie or pack. Whatever you type, you end up in a game.</p>
              <label className="search-field">
                <span className="search-field__icon" aria-hidden="true">⌕</span>
                <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Love Is Blind, Hitch, rom-coms…"
                  aria-label="Search shows, movies, and packs" autoComplete="off" autoCorrect="off" spellCheck="false" enterKeyHint="search" />
                {searching && <span className="spinner" aria-label="Searching" />}
              </label>

              {packHits.length > 0 && (
                <section>
                  <h2 className="setup-label">Packs</h2>
                  <div className="wrap-row">
                    {packHits.map((g) => {
                      const t = themeForGenre(g)
                      return (
                        <button key={g.slug} type="button" className="pack-hit" style={{ background: t.card }}
                          onClick={() => go(g.slug, null)} aria-label={`Open the ${g.name} pack`}>
                          <span aria-hidden="true">{g.emoji}</span> {g.name}
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}

              {results.length > 0 && <ShowRows shows={results} onPick={pick} onAbout={setAbout} />}
              {results.length === 0 && term.length >= 2 && !searching && packHits.length === 0 && (
                <p className="dim tiny">Nothing yet. Check the spelling, or pick a pack and type any name during setup.</p>
              )}

              {!term && recent.length > 0 && (
                <section>
                  <h2 className="setup-label">Your shows</h2>
                  <ShowRows shows={recent} onPick={pick} onAbout={setAbout} />
                </section>
              )}

              {!term && rails.map((rail) => (
                <section key={rail.id}>
                  <h2 className="setup-label">{rail.title}</h2>
                  <div className="poster-rail">
                    {rail.shows.map((s) => <ShowPosterCard key={showKey(s)} show={s} onClick={() => pick(s)} />)}
                  </div>
                </section>
              ))}
              {!term && rails.length > 0 && <p className="dim tiny host-credit">TV data from TVmaze and TheTVDB</p>}
            </div>
          )}
      </div>
      <SiteFooter />
      {about && <ShowCardSheet show={about} onClose={() => setAbout(null)} onPlay={() => pick(about)} />}
    </ThemedRoom>
  )
}

/** Poster-first rows: the row picks, the trailing ⓘ peeks. */
function ShowRows({ shows, onPick, onAbout }) {
  return (
    <div className="show-rows panel-well">
      {shows.map((s) => (
        <div className="show-row" key={showKey(s)}>
          <button type="button" className="show-row__pick" onClick={() => onPick(s)}
            aria-label={`Pick ${s.name}${showSubtitle(s) ? `, ${showSubtitle(s)}` : ''}`}>
            <ShowArtThumb show={s} w={44} h={62} />
            <span className="show-row__text">
              <span className="show-row__name">{s.name}</span>
              {showSubtitle(s) && <span className="show-row__sub">{showSubtitle(s)}</span>}
            </span>
            <span className="kind-tag">{isMovie(s) ? 'Movie' : 'TV'}</span>
          </button>
          <button type="button" className="show-row__info" onClick={() => onAbout(s)} aria-label={`About ${s.name}`}>ⓘ</button>
        </div>
      ))}
    </div>
  )
}

/** Stage 2: the show is the set, the packs are a deck. */
function PackStage({ show, genres, onChange, onAbout, onGo }) {
  const [matched, setMatched] = useState([])
  const [resolved, setResolved] = useState(false)
  const [focused, setFocused] = useState(null)
  const [jump, setJump] = useState(0)
  const last = useMemo(() => lastGenreSlug(show), [show])

  useEffect(() => {
    let on = true
    setMatched([]); setResolved(false)
    showDetail(show).catch(() => null).then((d) => {
      if (!on) return
      setMatched(matchPacks(d, show.name)); setResolved(true)
    })
    return () => { on = false }
  }, [show])

  // Deck order: last pairing, then catalog matches, then the rest. Magic Maker
  // rides at the end, unless nothing matches: then it leads.
  const items = useMemo(() => {
    const bySlug = new Map(genres.map((g) => [g.slug, g]))
    const slugs = []
    if (last && bySlug.has(last)) slugs.push(last)
    for (const s of matched) if (!slugs.includes(s)) slugs.push(s)
    for (const g of genres) if (!slugs.includes(g.slug)) slugs.push(g.slug)
    const packs = slugs.filter((s) => bySlug.has(s)).map((s) => {
      const g = bySlug.get(s)
      const badge = last === s ? { text: 'Last time', icon: '↺' } : matched.includes(s) ? { text: 'Great match', icon: '✨' } : null
      return {
        id: s, genre: g, label: `${g.name}, ${g.tropeCount} tropes. Plays over ${show.name}.`,
        render: () => <PackDeckCard genre={g} badge={badge} />, onPick: () => onGo(s, show),
      }
    })
    const magic = {
      id: MAGIC_ID, label: `Make the ${show.name} pack with Magic Maker, in the iPhone app`,
      render: () => <MagicCard show={show} />, onPick: openMagic,
    }
    if (!MAGIC_MAKER_ENABLED) return packs
    const magicLeads = resolved && matched.length === 0 && !last
    return magicLeads ? [magic, ...packs] : [...packs, magic]
  }, [genres, matched, resolved, last, show, onGo])

  // (Re)deal: the best match leads whenever the order settles.
  const lead = items[0]?.id
  useEffect(() => { setFocused(lead); setJump((j) => j + 1) }, [lead, items.length > 1]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = items.find((x) => x.id === focused) || items[0]
  const caption = matched.length
    ? `Leading with the best match for ${show.name}. Swipe the deck. Every pack plays over any show.`
    : resolved
      ? `No ready-made match for ${show.name}. Swipe the deck. Every pack plays over anything.`
      : 'Swipe the deck. Every pack plays over any show.'

  return (
    <div className="host-stack">
      <ShowHeroCard show={show} kicker={isMovie(show) ? "Tonight's movie" : "Tonight's show"}>
        <button type="button" className="glass-btn glass-btn--round" onClick={onAbout} aria-label={`About ${show.name}`}>ⓘ</button>
        <button type="button" className="glass-btn" onClick={onChange} aria-label="Change show">Change</button>
      </ShowHeroCard>

      <section>
        <h2 className="setup-label">Pick tonight&apos;s vibe</h2>
        <p className="dim tiny">{caption}</p>
      </section>
      {items.length > 1 && (
        <DeckCarousel items={items} focused={focused} onFocus={setFocused} jump={jump} label={`Packs for ${show.name}`} />
      )}

      <div className="pinned-cta">
        {MAGIC_MAKER_ENABLED && current?.id === MAGIC_ID
          ? <Button block kind="secondary" onClick={openMagic} disabled={!APP_STORE_URL} icon="✨">Get Magic Maker in the iPhone app</Button>
          : current && <Button block onClick={current.onPick} icon="▶">{`Play ${current.genre.name}`}</Button>}
      </div>
    </div>
  )
}

function openMagic() {
  if (APP_STORE_URL) window.open(APP_STORE_URL, '_blank', 'noopener')
}

/** The upgrade moment, honest about where it lives: Magic Maker is iPhone only. */
function MagicCard({ show }) {
  return (
    <span className="deck-card__body deck-card__body--magic">
      <span className="deck-card__top">
        <span className="deck-card__sparkle" aria-hidden="true">✨</span>
        <DeckChip icon="🪄">Magic Maker</DeckChip>
      </span>
      <span className="deck-card__name">{`Make the ${show.name} pack`}</span>
      <span className="deck-card__about">50 custom tropes built for tonight. Then it lives with your packs for every rewatch.</span>
      <span className="deck-card__gold">Get Magic Maker in the iPhone app</span>
    </span>
  )
}

