// /pack/:slug: pack preview (iOS Features/GenrePreview). STARTER SCREEN.
//
// Already real: loads the pack from public.genres, paints the screen in the
// pack's room, and shows a sample card you can dab locally (no backend writes).
// Feature agent to add: about/known-for, show pairing, full trope list, the
// real Host and Solo flows behind the two buttons.

import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from '../router'
import { paths } from '../routes'
import { getGenre } from '../lib/genres'
import { themeForGenre } from '../lib/theme'
import ThemedRoom from '../components/ThemedRoom'
import Board from '../components/Board'
import { PackThumb } from '../components/PackIcon'
import Button from '../components/Button'
import SiteFooter from '../components/SiteFooter'

/** A sample card: the first 24 tropes around FREE. */
function sampleCard(n) {
  const out = []
  let t = 0
  for (let i = 0; i < 25; i++) out.push(i === 12 ? -1 : (n ? (t++ % n) : -1))
  return out
}

export default function PackPreview() {
  const { slug } = useParams()
  const [genre, setGenre] = useState(undefined) // undefined = loading, null = not found
  const [marked, setMarked] = useState(() => new Set([12]))
  const [taps, setTaps] = useState({})

  useEffect(() => {
    let on = true
    getGenre(slug).then((g) => { if (on) setGenre(g) })
    return () => { on = false }
  }, [slug])

  const theme = useMemo(() => themeForGenre(genre || slug), [genre, slug])
  const card = useMemo(() => sampleCard(genre?.tropes?.length || 0), [genre])

  const dab = (i) => {
    setMarked((m) => new Set(m).add(i))
    setTaps((t) => ({ ...t, [i]: (t[i] || 0) + 1 }))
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
    <ThemedRoom theme={theme} phone className="screen pack-preview">
      <div className="wrap">
        <Link className="back-link" to={paths.home()}>‹ Home</Link>
        <header className="pack-preview__head">
          {genre && <PackThumb genre={genre} size={84} />}
          <div>
            <h1 className="pack-preview__name">{genre?.name || ' '}</h1>
            <p className="dim">{genre ? `${genre.tropeCount} tropes` : 'Loading…'}</p>
          </div>
        </header>
        {genre?.description && <p className="pack-preview__desc">{genre.description}</p>}
        {genre?.tropes?.length > 0 ? (
          <>
            <p className="dim tiny pack-preview__hint">A sample card. Tap a square to dab it.</p>
            <Board card={card} tropes={genre.tropes} marked={marked} taps={taps} styleId={theme.styleId} onTap={dab} />
          </>
        ) : genre && (
          <p className="dim">The sample card needs a connection. Try again in a moment.</p>
        )}
        <div className="pack-preview__actions">
          <Button to={paths.hostSetup({ pack: slug })} block>Host this pack</Button>
          <Button to={paths.solo(slug)} kind="secondary" block>Play solo</Button>
        </div>
      </div>
      <SiteFooter />
    </ThemedRoom>
  )
}
