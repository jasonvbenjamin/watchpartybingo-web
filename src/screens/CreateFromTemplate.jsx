// /templates/:ref: set up a solo game from a pack or a saved card, 1:1 with
// iOS Features/TemplateGallery/CreateFromTemplateView. Preview (shuffle), win
// pattern, game details, then (packs only) fine-tune: include up to 6, avoid
// up to 4. Start Solo Game. Custom cards skip the draft: they're already curated.

import { useMemo, useState } from 'react'
import { useParams, useNavigate, Link } from '../router'
import { paths } from '../routes'
import { themeForGenre } from '../lib/theme'
import { dealCard, randomSeed } from '../lib/engine'
import { WANT_CAP, effectiveAvoidCap } from '../lib/bingo'
import { useSource } from '../lib/useSource'
import { soloPath } from '../lib/soloSession'
import ThemedRoom from '../components/ThemedRoom'
import Board from '../components/Board'
import Button from '../components/Button'
import { Sheet } from '../components/Sheet'
import TropeIcon from '../components/TropeIcon'
import { PatternPicker } from '../components/solo/PatternGlyph'
import DraftSection from '../components/solo/DraftSection'
import '../styles/solo.css'

export default function CreateFromTemplate() {
  const { ref } = useParams()
  const { genre, status } = useSource(ref)
  const theme = useMemo(() => themeForGenre(genre || ref), [genre, ref])

  if (status === 'ready') return <Setup key={ref} genre={genre} theme={theme} />
  return (
    <ThemedRoom theme={theme} phone className="screen">
      <div className="wrap stub">
        <Link className="back-link" to={paths.templates()}>‹ Templates</Link>
        {status === 'loading'
          ? <p className="dim">Loading…</p>
          : (
            <>
              <h1 className="stub__title">{status === 'missing' ? 'Template not found' : 'Can’t load this pack'}</h1>
              <p className="dim">{status === 'missing' ? 'It may have been deleted or renamed.' : 'Check your connection and try again.'}</p>
              <Button to={paths.templates()} kind="secondary" block>Back to Templates</Button>
            </>
          )}
      </div>
    </ThemedRoom>
  )
}

function Setup({ genre, theme }) {
  const navigate = useNavigate()
  const isCustom = !!genre.isCustom
  const tropes = genre.tropes
  const [pattern, setPattern] = useState('line')
  const [watching, setWatching] = useState('')
  const [prize, setPrize] = useState('')
  const [draft, setDraft] = useState(() => ({ want: new Set(), avoid: new Set() }))
  const { want, avoid } = draft
  const [salt, setSalt] = useState(0)
  const [baseSeed] = useState(() => genre.seed || randomSeed())
  const [detail, setDetail] = useState(null) // trope index
  const canDraft = !isCustom && tropes.length > 0
  const avoidCap = effectiveAvoidCap(tropes.length)

  const preview = useMemo(() => dealCard(tropes.length, {
    seed: (BigInt(baseSeed) + BigInt(salt)) & 0xFFFFFFFFFFFFFFFFn,
    want: [...want].sort((a, b) => a - b), avoid: [...avoid].sort((a, b) => a - b),
  }), [tropes.length, baseSeed, salt, want, avoid])

  // Include and Avoid are mutually exclusive and capped (iOS toggleWant / toggleAvoid).
  const toggle = (i, kind) => setDraft(({ want: w0, avoid: a0 }) => {
    const mine = new Set(kind === 'want' ? w0 : a0)
    const other = new Set(kind === 'want' ? a0 : w0)
    if (mine.has(i)) mine.delete(i)
    else {
      if (mine.size >= (kind === 'want' ? WANT_CAP : avoidCap)) return { want: w0, avoid: a0 }
      other.delete(i); mine.add(i)
    }
    return kind === 'want' ? { want: mine, avoid: other } : { want: other, avoid: mine }
  })
  const toggleWant = (i) => toggle(i, 'want')
  const toggleAvoid = (i) => toggle(i, 'avoid')

  const start = () => navigate(soloPath(genre.slug, {
    pattern, watching, prize,
    want: isCustom ? [] : [...want], avoid: isCustom ? [] : [...avoid],
  }), { state: { back: true } })

  const dt = detail != null ? tropes[detail] : null

  return (
    <ThemedRoom theme={theme} phone className="screen tpl-setup">
      <div className="wrap tpl-setup__wrap">
        <div className="nav-bar">
          <Link className="back-link" to={paths.templates()}>‹ Templates</Link>
          <h1 className="nav-bar__title">{genre.name}</h1>
          <span className="nav-bar__spacer" />
        </div>

        <header className="tpl-hero">
          <div className="tpl-hero__emoji" aria-hidden="true">{genre.emoji}</div>
          <h2 className="tpl-hero__title">{genre.name}</h2>
          <p className="tpl-hero__kind">{isCustom ? 'Your custom card' : 'Built-in pack'}</p>
        </header>

        <section className="setup-section">
          <div className="setup-row">
            <h2 className="setup-head"><span aria-hidden="true">▦</span> Preview</h2>
            <button type="button" className="shuffle-btn" onClick={() => setSalt((n) => n + 1)} aria-label="Shuffle preview card">⇄ Shuffle</button>
          </div>
          {preview && <div className="solo__plate"><Board card={preview} tropes={tropes} marked={[]} styleId={theme.styleId} animate={false} /></div>}
        </section>

        <PatternPicker value={pattern} onChange={setPattern} />

        <section className="setup-section">
          <h2 className="setup-head"><span aria-hidden="true">✎</span> Game details</h2>
          <label className="setup-field"><span aria-hidden="true">📺</span>
            <input value={watching} onChange={(e) => setWatching(e.target.value.slice(0, 60))} placeholder="What are you watching?" aria-label="What are you watching?" />
          </label>
          <label className="setup-field"><span aria-hidden="true">🎁</span>
            <input value={prize} onChange={(e) => setPrize(e.target.value.slice(0, 60))} placeholder="Winner gets… (optional)" aria-label="Prize, optional" />
          </label>
        </section>

        {canDraft && (
          <DraftSection tropes={tropes} styleId={theme.styleId} want={want} avoid={avoid} wantCap={WANT_CAP} avoidCap={avoidCap}
            onToggleWant={toggleWant} onToggleAvoid={toggleAvoid} onInfo={setDetail} />
        )}
        <div className="create__spacer" />
      </div>

      <div className="bottom-bar">
        <Button block icon="▶" onClick={start}>Start Solo Game</Button>
      </div>

      {dt && (
        <Sheet onClose={() => setDetail(null)} className="tile-sheet">
          <div className="tile-sheet__badge"><TropeIcon trope={dt} styleId={theme.styleId} className="tile-sheet__icon" /></div>
          <h2>{dt.text}</h2>
          <p className="def">{dt.description || 'Spot it on screen, then dab it.'}</p>
          <button type="button" className="action action-dab" onClick={() => { toggleWant(detail); setDetail(null) }}>
            <span>{want.has(detail) ? 'Remove from Include' : 'Include on my card'}</span><span className="pts">✓</span>
          </button>
          {avoidCap > 0 && (
            <button type="button" className="action action-snap" onClick={() => { toggleAvoid(detail); setDetail(null) }}>
              <span>{avoid.has(detail) ? 'Remove from Avoid' : 'Keep it off my card'}</span><span className="pts">✋</span>
            </button>
          )}
        </Sheet>
      )}
    </ThemedRoom>
  )
}
