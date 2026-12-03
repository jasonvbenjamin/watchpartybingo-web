// /host/setup?pack=&show=: set up a live room, ported from iOS
// GenrePreviewView's setup and share steps + CreateGameModel.createRoom.
//
// One screen, top to bottom: what you're watching (or, with a show attached,
// the show as the set and a name for the game), how to win, an optional prize,
// your name, the room size. Create & Share mints the room with exactly the
// iOS payload (lib/host.js), then the host walks into their lobby; no gate.
// Rooms are invite-only for 1.0 (iOS hides the public toggle too).

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, useLocation, useNavigate, Link } from '../router'
import { paths } from '../routes'
import { getGenre } from '../lib/genres'
import { themeForGenre } from '../lib/theme'
import { ContentFilter } from '../lib/safety'
import { getCustomCard, cardToGenre } from '../lib/customCards'
import { createGame, setGamePrize } from '../lib/host'
import { readStagedShow, recordShow, searchShows, isMovie, showSubtitle, showKey } from '../lib/shows'
import { NAME_KEY, writeLastGame } from '../game/useGameSession'
import ThemedRoom from '../components/ThemedRoom'
import Button from '../components/Button'
import SiteFooter from '../components/SiteFooter'
import { PackIcon } from '../components/PackIcon'
import { ShowArtThumb, ShowHeroCard } from '../components/host/ShowArt'
import ShowCardSheet from '../components/host/ShowCardSheet'
import '../styles/host.css'

export const PATTERNS = [
  { id: 'line', name: 'Line', detail: 'Any row, column, or diagonal', cells: [10, 11, 12, 13, 14] },
  { id: 'four_corners', name: 'Four Corners', detail: 'All four corner squares', cells: [0, 4, 20, 24] },
  { id: 'x_pattern', name: 'X Pattern', detail: 'Both diagonals crossing the free space', cells: [0, 6, 12, 18, 24, 4, 8, 16, 20] },
  { id: 'blackout', name: 'Blackout', detail: 'Every single square on the card', cells: Array.from({ length: 25 }, (_, i) => i) },
]
const WATCH_IDEAS = ['Season finale', 'Reunion special', 'Movie night double feature', 'Sunday football']
const MIN_PLAYERS = 2
const MAX_PLAYERS = 24

export function PatternGlyph({ cells, size = 5 }) {
  const on = new Set(cells)
  return (
    <span className="pattern-glyph" style={{ '--dot': `${size}px` }} aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => <i key={i} className={on.has(i) ? 'on' : ''} />)}
    </span>
  )
}

export default function HostSetup() {
  const [params] = useSearchParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const slug = params.get('pack') || ''
  const customId = params.get('custom') || ''
  // "Play it again" hands over a plain show name; a picked show arrives as source:id.
  const showParam = params.get('show') || ''
  const plainShowName = showParam && !showParam.includes(':') ? showParam : ''
  const [genre, setGenre] = useState(undefined)
  const [show, setShow] = useState(() => readStagedShow(params.get('show'), state?.show))
  const [aboutShow, setAboutShow] = useState(false)

  const [watching, setWatching] = useState(plainShowName)
  const [gameName, setGameName] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [pattern, setPattern] = useState('line')
  const [prize, setPrize] = useState('')
  const [hostName, setHostName] = useState(() => ContentFilter.limit(localStorage.getItem(NAME_KEY) || '', ContentFilter.nameLimit))
  const [maxPlayers, setMaxPlayers] = useState(8)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let on = true
    if (customId) {
      const card = getCustomCard(customId)
      setGenre(card ? cardToGenre(card) : null)
      return () => { on = false }
    }
    if (!slug) { setGenre(null); return undefined }
    getGenre(slug).then((g) => { if (on) setGenre(g && g.tropes?.length ? g : null) })
    return () => { on = false }
  }, [slug, customId])

  const theme = useMemo(() => themeForGenre(genre || slug), [genre, slug])

  // Type-ahead on "What are you watching?" (attaching a real show is a bonus,
  // never a gate: free text always works).
  useEffect(() => {
    const term = watching.trim()
    if (show || term.length < 2 || WATCH_IDEAS.includes(watching)) { setResults([]); setSearching(false); return undefined }
    setSearching(true)
    let live = true
    const t = setTimeout(async () => {
      const found = await searchShows(term)
      if (live) { setResults(found.slice(0, 5)); setSearching(false) }
    }, 350)
    return () => { live = false; clearTimeout(t) }
  }, [watching, show])

  const resolvedWatching = show
    ? (gameName.trim() || show.name)
    : (watching.trim() || genre?.name || '')
  const trimmedName = hostName.trim()
  const patternInfo = PATTERNS.find((p) => p.id === pattern)

  async function create() {
    if (busy || !genre) return
    if (!trimmedName) { setError("Add a name so your crew knows who's hosting."); return }
    // Everything below is seen by the whole room: keep it friendly, and never
    // send text that fails the check to the server.
    if (!ContentFilter.isClean(trimmedName)) { setError(ContentFilter.nameMessage); return }
    if (!ContentFilter.isClean(resolvedWatching) || !ContentFilter.isClean(prize)) {
      setError("Let's keep it friendly. Try a different title or prize."); return
    }
    setBusy(true); setError('')
    try {
      const row = await createGame({ genre, pattern, maxPlayers, watching: resolvedWatching, showRef: show, hostName: trimmedName })
      localStorage.setItem(NAME_KEY, trimmedName)
      writeLastGame({ code: row.code, gameId: row.id, host: true })
      if (prize.trim()) {
        // Kept on this device too, so the host still sees it if the server
        // can't take it yet; set_game_prize shares it with the whole room.
        try { localStorage.setItem(`wpb-prize-${row.id}`, prize.trim()) } catch { /* full */ }
        setGamePrize(row.id, prize.trim())
      }
      if (show) recordShow(show, genre.slug)
      navigate(paths.join(row.code), { replace: true, state: { autoJoin: true } })
    } catch (e) {
      setError(e?.message || "Couldn't create the room. Please try again.")
      setBusy(false)
    }
  }

  if (genre === null) {
    return (
      <ThemedRoom className="screen">
        <div className="wrap stub">
          <Link className="back-link" to={paths.host()}>‹ Back</Link>
          <h1 className="stub__title">Pick a pack first</h1>
          <p className="dim">Find tonight&apos;s show and choose a pack, then set up your room here.</p>
          <div className="spacer" />
          <Button to={paths.host()} block>Find a show</Button>
        </div>
        <SiteFooter />
      </ThemedRoom>
    )
  }

  return (
    <ThemedRoom theme={theme} className="screen host-setup">
      <div className="wrap host-wrap">
        <button type="button" className="back-link back-btn" onClick={() => (history.length > 1 ? navigate(-1) : navigate(paths.pack(slug)))}>‹ Back</button>
        <header className="step-head">
          <h1>Set up the game</h1>
          <p className="dim">{show ? "The show's locked in. Name the game and pick how to win." : "Name tonight's game and choose how to win."}</p>
        </header>

        {genre && (
          <div className="pack-strip" style={{ background: theme.card }}>
            <PackIcon genre={genre} size={40} />
            <span className="pack-strip__text"><b>{genre.name}</b><span className="dim tiny"> · {genre.tropeCount} tropes</span></span>
            <Link className="text-btn" to={paths.pack(slug) + (show ? `?show=${encodeURIComponent(showKey(show))}` : '')} state={show ? { show } : null}>Change</Link>
          </div>
        )}

        {show ? (
          <>
            <ShowHeroCard show={show} kicker={isMovie(show) ? "Tonight's movie" : "Tonight's show"}>
              <button type="button" className="glass-btn glass-btn--round" onClick={() => setAboutShow(true)} aria-label={`About ${show.name}`}>ⓘ</button>
              <button type="button" className="glass-btn glass-btn--round" onClick={() => { setShow(null); setWatching('') }} aria-label="Detach show">✕</button>
            </ShowHeroCard>
            <section className="host-stack">
              <h2 className="setup-label">Name the game</h2>
              <input className="big-field" value={gameName} placeholder="Make it yours…" aria-label="Name the game"
                onChange={(e) => setGameName(ContentFilter.limit(e.target.value, ContentFilter.titleLimit))} />
              <IdeaChips ideas={[`${show.name} Night`, `The ${show.name} Watch Party`, `Bingo & Chill: ${show.name}`]}
                value={gameName} onPick={setGameName} verb="Name it" />
              <p className="dim tiny">Pun encouraged. Skip it and we&apos;ll just call it {show.name}.</p>
            </section>
          </>
        ) : (
          <section className="host-stack">
            <h2 className="setup-label">What are you watching?</h2>
            <div className="big-field-wrap">
              <input className="big-field" value={watching} placeholder="Season finale…" aria-label="What are you watching"
                onChange={(e) => setWatching(ContentFilter.limit(e.target.value, ContentFilter.titleLimit))} />
              {searching && <span className="spinner spinner--field" aria-label="Searching" />}
            </div>
            <IdeaChips ideas={WATCH_IDEAS} value={watching} onPick={setWatching} verb="Watch" />
            {results.length > 0 ? (
              <div className="show-rows panel-well">
                {results.map((s) => (
                  <div className="show-row" key={showKey(s)}>
                    <button type="button" className="show-row__pick" onClick={() => { setShow(s); setResults([]) }}
                      aria-label={`Attach ${s.name}, ${isMovie(s) ? 'movie' : 'TV show'}`}>
                      <ShowArtThumb show={s} w={40} h={56} radius={6} />
                      <span className="show-row__text">
                        <span className="show-row__name">{s.name}</span>
                        {showSubtitle(s) && <span className="show-row__sub">{showSubtitle(s)}</span>}
                      </span>
                      <span className="kind-tag">{isMovie(s) ? 'Movie' : 'TV'}</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="dim tiny">Skip and we&apos;ll just call it &ldquo;{genre?.name}&rdquo;.</p>
            )}
          </section>
        )}

        <section className="host-stack">
          <h2 className="setup-label">How do you win?</h2>
          <div className="pattern-grid" role="radiogroup" aria-label="Win pattern">
            {PATTERNS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={pattern === p.id}
                className={`pattern-tile${pattern === p.id ? ' is-on' : ''}`} onClick={() => setPattern(p.id)}>
                <PatternGlyph cells={p.cells} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          <div className="pattern-detail panel-well">
            <PatternGlyph cells={patternInfo.cells} size={6} />
            <span className="pattern-detail__text"><b>{patternInfo.name}</b><span className="dim tiny">{patternInfo.detail}</span></span>
          </div>
        </section>

        <section className="host-stack">
          <h2 className="setup-label">Prize</h2>
          <input className="field-row" value={prize} placeholder="Loser does the dishes… (optional)" aria-label="Prize"
            onChange={(e) => setPrize(ContentFilter.limit(e.target.value, ContentFilter.titleLimit))} />
        </section>

        <section className="host-stack">
          <div className="row-between">
            <h2 className="setup-label">Your name</h2>
            <span className={`required-tag${trimmedName ? ' ok' : ''}`}>{trimmedName ? '✓ Set' : 'Required'}</span>
          </div>
          <input className="field-row" value={hostName} placeholder="Host name" aria-label="Your name" autoComplete="nickname"
            onChange={(e) => { setHostName(ContentFilter.limit(e.target.value, ContentFilter.nameLimit)); setError('') }} />
        </section>

        <section className="host-stack">
          <h2 className="setup-label">Room</h2>
          <div className="stepper panel-well">
            <span><span aria-hidden="true">👥</span> Up to {maxPlayers} players</span>
            <span className="stepper__btns">
              <button type="button" onClick={() => setMaxPlayers((n) => Math.max(MIN_PLAYERS, n - 1))} disabled={maxPlayers <= MIN_PLAYERS} aria-label="Fewer players">−</button>
              <button type="button" onClick={() => setMaxPlayers((n) => Math.min(MAX_PLAYERS, n + 1))} disabled={maxPlayers >= MAX_PLAYERS} aria-label="More players">+</button>
            </span>
          </div>
          <p className="dim tiny">Invite only. Friends join with your link or code.</p>
        </section>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="pinned-cta pinned-cta--stack">
          <Button block onClick={create} disabled={busy || !trimmedName || !genre} icon="✨">
            {busy ? 'Creating game…' : 'Create & Share'}
          </Button>
          <p className="terms-note">By joining you agree to our <a href={`${import.meta.env.BASE_URL}terms/`}>Terms</a>.</p>
          <Button kind="secondary" block to={paths.solo(slug)} icon="▶">Play solo</Button>
        </div>
      </div>
      <SiteFooter />
      {aboutShow && show && <ShowCardSheet show={show} onClose={() => setAboutShow(false)} />}
    </ThemedRoom>
  )
}

/** Tap-to-fill starters; a second tap on the active one clears it. */
function IdeaChips({ ideas, value, onPick, verb }) {
  return (
    <div className="wrap-row">
      {ideas.map((idea) => {
        const on = value === idea
        return (
          <button key={idea} type="button" className={`idea-chip${on ? ' is-on' : ''}`} aria-pressed={on}
            aria-label={`${verb} ${idea}`} onClick={() => onPick(on ? '' : ContentFilter.limit(idea, ContentFilter.titleLimit))}>
            {idea}
          </button>
        )
      })}
    </div>
  )
}
