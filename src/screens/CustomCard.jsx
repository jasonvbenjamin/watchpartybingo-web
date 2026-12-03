// /create: make your own card, 1:1 with iOS Features/CustomBingo.
//
// Title and emoji, a base theme, one prompt per line (24 minimum, a leading
// emoji is detected), a live preview you can shuffle, then Save or Play. Saved
// cards live in this browser (lib/customCards). Magic Maker is in the iPhone app.

import { useMemo, useState } from 'react'
import { useNavigate, Link } from '../router'
import { MAGIC_MAKER_ENABLED } from '../lib/config'
import { paths } from '../routes'
import { themeForGenre, resolveStyle, stageOf } from '../lib/theme'
import { contrastingText } from '../lib/color'
import { dealCard, randomSeed, newGameId } from '../lib/engine'
import {
  PALETTES, MINIMUM_PROMPTS, resolvePrompts, saveCustomCard, CUSTOM_PREFIX,
} from '../lib/customCards'
import { soloPath } from '../lib/soloSession'
import ThemedRoom from '../components/ThemedRoom'
import Board from '../components/Board'
import Button from '../components/Button'
import { Sheet } from '../components/Sheet'
import EmojiPickerSheet from '../components/solo/EmojiPickerSheet'
import AppStoreMention from '../components/AppStoreMention'
import '../styles/solo.css'

export default function CustomCard() {
  const navigate = useNavigate()
  const [cardId] = useState(newGameId)
  const [baseSeed] = useState(randomSeed)
  const [salt, setSalt] = useState(0)
  const [title, setTitle] = useState('')
  const [emoji, setEmoji] = useState('🎬')
  const [rawText, setRawText] = useState('')
  const [palette, setPalette] = useState(PALETTES[0])
  const [overrides, setOverrides] = useState({})
  const [emojiTarget, setEmojiTarget] = useState(null) // 'card' | { key }
  const [magic, setMagic] = useState(false)
  const [error, setError] = useState('')

  const prompts = useMemo(() => resolvePrompts(rawText, overrides), [rawText, overrides])
  const tropes = useMemo(() => prompts.map((p) => ({ emoji: p.emoji, text: p.text, description: null })), [prompts])
  const valid = prompts.length
  const canPlay = valid >= MINIMUM_PROMPTS
  const need = Math.max(0, MINIMUM_PROMPTS - valid)

  const previewGenre = useMemo(() => ({
    slug: `${CUSTOM_PREFIX}${cardId}`, name: title.trim() || 'My Card', emoji, markedSquareColor: palette.markedSquareColor,
  }), [cardId, title, emoji, palette])
  const theme = useMemo(() => themeForGenre(previewGenre), [previewGenre])
  const preview = useMemo(() => {
    if (!canPlay) return null
    return dealCard(tropes.length, { seed: (BigInt(baseSeed) + BigInt(salt)) & 0xFFFFFFFFFFFFFFFFn })
  }, [canPlay, tropes.length, baseSeed, salt])

  const commit = (play) => {
    if (!canPlay) return
    const card = {
      id: cardId, title: title.trim() || 'My Card', emoji, palette,
      tropes: prompts.map((p) => ({ emoji: p.emoji, text: p.text })),
      seed: baseSeed, createdAt: Date.now(), lastPlayedAt: null,
    }
    if (!saveCustomCard(card)) { setError('This browser wouldn’t save your card. Check that storage is on and try again.'); return }
    if (play) navigate(soloPath(`${CUSTOM_PREFIX}${cardId}`), { state: { back: true } })
    else navigate(paths.templates(), { replace: true, state: { saved: cardId } })
  }

  return (
    <ThemedRoom theme={theme} phone className="screen create">
      <div className="wrap create__wrap">
        <div className="nav-bar">
          <Link className="back-link" to={paths.home()}>Cancel</Link>
          <h1 className="nav-bar__title">Create Card</h1>
          <span className="nav-bar__spacer" />
        </div>

        <section className="panel-well create__header">
          <div className="create__title-row">
            <button type="button" className="create__emoji" onClick={() => setEmojiTarget('card')} aria-label={`Card emoji, ${emoji}`}>
              <span>{emoji}</span><i aria-hidden="true">✎</i>
            </button>
            <input className="create__title" value={title} onChange={(e) => setTitle(e.target.value.slice(0, 40))}
              placeholder="Card title" aria-label="Card title" />
          </div>
          <div>
            <div className="create__label">Base theme</div>
            <div className="palette-rail">
              {PALETTES.map((p) => {
                const st = stageOf(resolveStyle({ slug: p.id === 'neutral' ? 'newsprint' : p.id }))
                const bg = `linear-gradient(135deg, ${st.stageRoom}, ${p.markedSquareColor})`
                const on = palette.id === p.id
                return (
                  <button key={p.id} type="button" className={`palette-chip${on ? ' is-on' : ''}`} aria-pressed={on}
                    aria-label={`${p.name} theme`} onClick={() => setPalette(p)} style={{ background: bg, color: contrastingText([st.stageRoom, p.markedSquareColor]) }}>
                    {p.name}
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        <section className="setup-section">
          <div className="setup-row">
            <h2 className="setup-head"><span aria-hidden="true">☰</span> Prompts</h2>
            {MAGIC_MAKER_ENABLED && <button type="button" className="magic-btn" onClick={() => setMagic(true)} aria-label="Magic Maker, AI card generator">✨ Magic Maker</button>}
          </div>
          <p className="setup-note">One prompt per line, {MINIMUM_PROMPTS} minimum. A leading emoji is detected automatically.</p>
          <textarea className="create__prompts" value={rawText} onChange={(e) => setRawText(e.target.value)}
            aria-label="Prompts, one per line" rows={8}
            placeholder={'🍷 Someone spills a drink\n😭 The host cries\n🚪 Dramatic exit'} />
          {prompts.length > 0 && (
            <ul className="prompt-list">
              {prompts.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setEmojiTarget({ key: p.key })} aria-label={`Emoji for ${p.text}, ${p.emoji}`}>{p.emoji}</button>
                  <span>{p.text}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="setup-section">
          <div className="setup-row">
            <h2 className="setup-head"><span aria-hidden="true">▦</span> Live preview</h2>
            <button type="button" className="shuffle-btn" disabled={!canPlay} onClick={() => setSalt((n) => n + 1)} aria-label="Shuffle preview">⇄ Shuffle</button>
          </div>
          {preview
            ? <div className="solo__plate"><Board card={preview} tropes={tropes} marked={[]} styleId={theme.styleId} animate={false} /></div>
            : (
              <div className="create__empty">
                <span aria-hidden="true">▦</span>
                <p>Add {need} more prompt{need === 1 ? '' : 's'} to preview your card</p>
              </div>
            )}
        </section>
        <div className="create__spacer" />
      </div>

      <div className="bottom-bar">
        <div className="bottom-bar__row">
          <span className={`bottom-bar__count${canPlay ? ' is-ready' : ''}`}>{valid} / {MINIMUM_PROMPTS}</span>
          <span className="dim tiny">{canPlay ? 'Ready to play' : `Add ${need} more`}</span>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="bottom-bar__actions">
          <Button kind="secondary" block disabled={!canPlay} onClick={() => commit(false)}>Save</Button>
          <Button block icon="▶" disabled={!canPlay} onClick={() => commit(true)}>Play</Button>
        </div>
      </div>

      {emojiTarget && (
        <EmojiPickerSheet title={emojiTarget === 'card' ? 'Card emoji' : 'Prompt emoji'}
          onClose={() => setEmojiTarget(null)}
          onPick={(e) => {
            if (emojiTarget === 'card') setEmoji(e)
            else setOverrides((o) => ({ ...o, [emojiTarget.key]: e }))
          }} />
      )}
      {MAGIC_MAKER_ENABLED && magic && (
        <Sheet onClose={() => setMagic(false)} title="Magic Maker" className="magic-sheet">
          <div className="big-emoji" aria-hidden="true">✨</div>
          <p className="def">Tell Magic Maker what you’re watching and it writes a full card for you. Get Magic Maker in the iPhone app.</p>
          <AppStoreMention />
          <Button block kind="secondary" onClick={() => setMagic(false)}>Write my own</Button>
        </Sheet>
      )}
    </ThemedRoom>
  )
}
