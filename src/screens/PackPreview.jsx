// /pack/:slug: the pack page, ported from the "Meet your card" step of iOS
// Features/GenrePreview/GenrePreviewView.swift. The pack is the hero (about,
// best known for, the show it plays over tonight), a sample card you can
// Shuffle and tap to read, then every trope in the pack. Host this pack goes
// to setup (the picked show rides along); Play solo goes to /solo/:slug.

import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams, useLocation, useNavigate, Link } from '../router'
import { paths } from '../routes'
import { getGenre } from '../lib/genres'
import { themeForGenre } from '../lib/theme'
import { buildCard, CONTENT_SQUARES, FREE_INDEX } from '../lib/bingo'
import { readStagedShow, showKey, stageShow } from '../lib/shows'
import ThemedRoom from '../components/ThemedRoom'
import Board from '../components/Board'
import { PackIcon } from '../components/PackIcon'
import TropeIcon from '../components/TropeIcon'
import { TropeCards, TropeHookCards, TropeTiles, TropeReel, TropeList, TropeViewToggle } from '../components/PackTropes'
import Button from '../components/Button'
import SiteFooter from '../components/SiteFooter'
import { Sheet } from '../components/Sheet'
import { ShowArtThumb } from '../components/host/ShowArt'
import ShowCardSheet from '../components/host/ShowCardSheet'
import '../styles/host.css'

/** A few pre-marked squares so the sample shows the pack's lit style. */
const SAMPLE_MARKED = new Set([12, 0, 24])

export default function PackPreview() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [genre, setGenre] = useState(undefined) // undefined = loading, null = not found
  const [deal, setDeal] = useState(0)
  const [detail, setDetail] = useState(null)
  const [aboutShow, setAboutShow] = useState(false)
  const look = params.get('look') // MOCK: hooks | cards | tiles | old
  const [view, setView] = useState(() => (params.get('view') === 'list' ? 'list' : 'reel'))
  const show = useMemo(() => readStagedShow(params.get('show'), state?.show), [params, state])

  useEffect(() => {
    let on = true
    getGenre(slug).then((g) => { if (on) setGenre(g) })
    return () => { on = false }
  }, [slug])

  const theme = useMemo(() => themeForGenre(genre || slug), [genre, slug])
  const n = genre?.tropes?.length || 0
  const card = useMemo(() => (n ? buildCard(`sample-${slug}`, n, { fresh: true, seedKey: `sample|${slug}|${deal}|${Date.now()}` }) : []),
    [n, slug, deal])

  const host = () => {
    if (show) stageShow(show)
    navigate(paths.hostSetup({ pack: slug, show: showKey(show) }), { state: show ? { show } : null })
  }

  if (genre === null) {
    return (
      <ThemedRoom className="screen">
        <div className="wrap stub">
          <Link className="back-link" to={paths.home()}>‹ Home</Link>
          <h1 className="stub__title">That pack isn&apos;t here</h1>
          <p className="dim">It may have been renamed. Pick one from Tonight&apos;s guide.</p>
          <div className="spacer" />
          <Button to={paths.home()} block>Back to Home</Button>
        </div>
        <SiteFooter />
      </ThemedRoom>
    )
  }

  return (
    <ThemedRoom theme={theme} className="screen pack-page">
      <div className="wrap host-wrap">
        <button type="button" className="back-link back-btn" onClick={() => (history.length > 1 ? navigate(-1) : navigate(paths.home()))}>‹ Back</button>

        <section className="pack-hero" style={{ background: theme.card }}>
          <div className="pack-hero__head">
            {genre && <PackIcon genre={genre} size={76} />}
            <div>
              <h1 className="pack-hero__name">{genre?.name || ' '}</h1>
              <p className="pack-hero__count">{genre ? `${n} tropes · your card draws ${CONTENT_SQUARES}` : 'Loading…'}</p>
            </div>
          </div>
          {genre?.about && <p className="pack-hero__about">{genre.about}</p>}
          {genre?.knownFor?.length > 0 && (
            <div>
              <div className="eyebrow">Best known for</div>
              <div className="wrap-row">
                {genre.knownFor.map((k) => <span key={k} className="known-chip">{k}</span>)}
              </div>
            </div>
          )}
          {show && (
            <button type="button" className="tonight-chip" onClick={() => setAboutShow(true)} aria-label={`About ${show.name}`}>
              <ShowArtThumb show={show} w={26} h={36} radius={5} />
              <span>Tonight it plays over {show.name}</span>
              <span aria-hidden="true">ⓘ</span>
            </button>
          )}
        </section>

        {n > 0 ? (
          <section className="host-stack">
            <div className="row-between">
              <h2 className="setup-label">How a game looks</h2>
              <button type="button" className="text-btn" onClick={() => setDeal((d) => d + 1)} aria-label="Shuffle sample card">⇄ Shuffle</button>
            </div>
            <Board card={card} tropes={genre.tropes} marked={SAMPLE_MARKED} styleId={theme.styleId} animate={false}
              onTap={(i) => { if (i !== FREE_INDEX && card[i] >= 0) setDetail(genre.tropes[card[i]]) }} />
            <p className="dim tiny">Spot a trope on screen, tap the square. Tap any square right now to read how it works.</p>
          </section>
        ) : genre && (
          <p className="dim">The sample card needs a connection. Try again in a moment.</p>
        )}

        <div className="pack-actions">
          <Button block onClick={host} disabled={!n} icon="📺">Host this pack</Button>
          <Button to={paths.solo(slug)} kind="secondary" block icon="▶">Play solo</Button>
        </div>

        {n > 0 && (
          <section className="host-stack">
            <div className="row-between">
              <h2 className="setup-label">What&apos;s on the card</h2>
              {!look && <TropeViewToggle view={view} onChange={setView} />}
            </div>
            <p className="dim tiny">All {n} tropes in this pack. Your card draws {CONTENT_SQUARES} at random.</p>
            {look === 'hooks' ? <TropeHookCards tropes={genre.tropes} styleId={theme.styleId} onOpen={setDetail} />
              : look === 'cards' ? <TropeCards tropes={genre.tropes} styleId={theme.styleId} />
              : look === 'tiles' ? <TropeTiles tropes={genre.tropes} styleId={theme.styleId} onOpen={setDetail} />
              : !look ? (view === 'list' ? <TropeList tropes={genre.tropes} styleId={theme.styleId} onOpen={setDetail} />
                : <TropeReel tropes={genre.tropes} styleId={theme.styleId} />)
              : (
            <ul className="trope-list">
                {genre.tropes.map((t, i) => (
                  <li key={`${i}${t.text}`} className="trope-row">
                    <span className="trope-row__icon"><TropeIcon trope={t} styleId={theme.styleId} /></span>
                    <span className="trope-row__text">
                      <b>{t.text}</b>
                      {t.description && <span>{t.description}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              )}
          </section>
        )}
      </div>
      <SiteFooter />

      {detail && (
        <Sheet onClose={() => setDetail(null)} title={detail.text} className="trope-sheet">
          <div className="trope-sheet__icon"><TropeIcon trope={detail} styleId={theme.styleId} /></div>
          {detail.description && <p className="def">{detail.description}</p>}
          <Button block kind="secondary" onClick={() => setDetail(null)}>Got it</Button>
        </Sheet>
      )}
      {aboutShow && show && <ShowCardSheet show={show} onClose={() => setAboutShow(false)} />}
    </ThemedRoom>
  )
}
