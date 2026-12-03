// /solo/:slug: a solo game, 1:1 with iOS Features/Game/GameBoardView.
//
// Solo is the same game as live, just only you in the room: a tap opens the
// square's card (learn what it means, then Dab it +1 or Snap it +3), hold a
// square to clear it, and the score is the same formula the server uses. Fully
// local: nothing is written to the backend. Snaps stay on this device.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useSearchParams, useNavigate, useLocation } from '../router'
import { paths } from '../routes'
import { themeForGenre } from '../lib/theme'
import { FREE_INDEX } from '../lib/bingo'
import { buzz } from '../lib/game'
import {
  dealCard, newGameId, checkWin, winningIndices, squaresRemaining, progressValue, scoreStats, patternOf,
} from '../lib/engine'
import { useSource } from '../lib/useSource'
import { touchPlayed } from '../lib/customCards'
import { recordSoloGame } from '../lib/history'
import { readSoloConfig, readCurrent, writeCurrent, clearCurrent } from '../lib/soloSession'
import { snapToDataUrl } from '../lib/shareCard'
import ThemedRoom from '../components/ThemedRoom'
import Board from '../components/Board'
import Button from '../components/Button'
import { Modal } from '../components/Sheet'
import TileSheet from '../components/game/TileSheet'
import { PatternGlyph } from '../components/solo/PatternGlyph'
import WinCelebration from '../components/solo/WinCelebration'
import SnapAlbum from '../components/solo/SnapAlbum'
import '../styles/solo.css'

export default function Solo() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const config = useMemo(() => readSoloConfig(params), [params])
  const { genre, status } = useSource(slug)
  const theme = useMemo(() => themeForGenre(genre || slug), [genre, slug])

  if (status === 'loading') {
    return <ThemedRoom theme={theme} phone className="screen solo"><div className="solo__loading dim">Dealing your card…</div></ThemedRoom>
  }
  if (status !== 'ready') {
    const message = status === 'missing'
      ? (slug?.startsWith('custom-') ? 'That card isn’t saved in this browser.' : 'That pack isn’t here. It may have been renamed.')
      : 'This theme can’t make a full card right now. Check your connection and try again.'
    return <SoloError theme={theme} message={message} />
  }
  return <SoloGame key={`${slug}|${params.toString()}`} slug={slug} genre={genre} config={config} theme={theme} />
}

function SoloError({ theme, message }) {
  const navigate = useNavigate()
  return (
    <ThemedRoom theme={theme} phone className="screen solo">
      <div className="solo__error">
        <div className="solo__error-emoji" aria-hidden="true">😕</div>
        <p>{message}</p>
        <Button kind="secondary" onClick={() => navigate(paths.home())}>Back</Button>
      </div>
    </ThemedRoom>
  )
}

/** A fresh board (GameViewModel.generate). Custom cards open on their saved seed. */
function freshSession(sig, genre, config, { useSeed }) {
  const gameId = newGameId()
  const seed = useSeed && genre.seed ? genre.seed : null
  const card = dealCard(genre.tropes.length, { seed, gameId, want: config.want, avoid: config.avoid })
  return { sig, gameId, card, marked: [FREE_INDEX], taps: {}, snaps: [], hasWon: false, winShown: false, recorded: false }
}

function SoloGame({ slug, genre, config, theme }) {
  const navigate = useNavigate()
  const location = useLocation()
  const sig = `${slug}|${config.pattern}|${config.want}|${config.avoid}`
  const tropes = genre.tropes
  const [s, setS] = useState(() => {
    const saved = readCurrent(sig)
    const valid = saved && Array.isArray(saved.card) && saved.card.length === 25
      && saved.card.every((t) => t === -1 || (t >= 0 && t < tropes.length))
    return valid ? saved : freshSession(sig, genre, config, { useSeed: true })
  })
  const [active, setActive] = useState(null)     // square index whose sheet is open
  const [showWin, setShowWin] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [album, setAlbum] = useState(false)     // the end-of-game snaps wrap
  const [snapError, setSnapError] = useState('')
  const snapFor = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => { if (s.card) writeCurrent(s) }, [s])

  const marked = useMemo(() => new Set(s.marked), [s.marked])
  const stats = scoreStats(s.marked, s.taps, s.snaps.length)
  const remaining = squaresRemaining(s.marked, config.pattern)
  const winning = useMemo(() => new Set(s.hasWon ? winningIndices(s.marked, config.pattern) : []), [s.hasWon, s.marked, config.pattern])
  const pattern = patternOf(config.pattern)

  // Win: the celebration lands a beat after the winning dab (650ms, like iOS).
  useEffect(() => {
    if (!s.hasWon || s.winShown) return undefined
    const t = setTimeout(() => { setShowWin(true); setS((x) => ({ ...x, winShown: true })) }, 650)
    return () => clearTimeout(t)
  }, [s.hasWon, s.winShown])

  /** Writes exactly one history record per game: on a win, or an explicit End with real progress. */
  const persistResult = (state, didWin) => {
    if (state.recorded) return false
    const st = scoreStats(state.marked, state.taps, state.snaps.length)
    if (!didWin && st.totalMarked <= 1) return false
    recordSoloGame({
      pack: slug, packName: genre.name, emoji: genre.emoji, pattern: config.pattern,
      points: st.points, won: didWin, totalMarked: st.totalMarked, photosTaken: st.photosTaken,
      extraTaps: st.extraTaps, customCardId: genre.customCardId || null,
    })
    if (genre.customCardId) touchPlayed(genre.customCardId)
    return true
  }

  // A win is logged the moment it lands (iOS onChange(of: hasWon)).
  useEffect(() => {
    if (s.hasWon && !s.recorded && persistResult(s, true)) setS((x) => ({ ...x, recorded: true }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.hasWon, s.recorded])

  /** SquareEngine.mark + the win check, as a pure step. */
  const markInto = (x, i, pat) => {
    const markedNext = [...x.marked, i]
    const next = { ...x, marked: markedNext, taps: { ...x.taps, [i]: (x.taps[i] || 0) + 1 } }
    if (!x.hasWon && checkWin(markedNext, pat)) next.hasWon = true
    return next
  }

  const dab = useCallback((i) => {
    if (i === FREE_INDEX || i < 0 || i > 24) return
    buzz(12)
    setS((x) => (x.marked.includes(i)
      ? { ...x, taps: { ...x.taps, [i]: (x.taps[i] || 1) + 1 } }
      : markInto(x, i, config.pattern)))
  }, [config.pattern])

  const unmark = useCallback((i) => {
    if (i === FREE_INDEX) return
    setS((x) => {
      if (!x.marked.includes(i)) return x
      buzz(10)
      const taps = { ...x.taps }
      delete taps[i]
      return { ...x, marked: x.marked.filter((m) => m !== i), taps }
    })
  }, [])

  const restart = () => {
    setShowWin(false)
    setS(freshSession(sig, genre, config, { useSeed: false }))
  }

  const leave = (toHome) => {
    clearCurrent()
    if (!toHome && location.state?.back) navigate(-1)
    else navigate(paths.home())
  }

  const endGame = () => {
    setConfirmEnd(false)
    if (persistResult(s, s.hasWon)) setS((x) => ({ ...x, recorded: true }))
    if (s.snaps.length) setAlbum(true)
    else leave(false)
  }

  // Snap: the photo comes from the camera (phones) or a file picker.
  const requestSnap = () => {
    snapFor.current = active
    setActive(null)
    setSnapError('')
    fileRef.current?.click()
  }
  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    const i = snapFor.current
    if (!file || i == null) return
    try {
      const url = await snapToDataUrl(file)
      // A snap marks the square if it's new (+1), and the photo is worth 2.
      setS((x) => {
        const t = x.card[i]
        const text = t >= 0 && t < tropes.length ? tropes[t].text : ''
        const base = x.marked.includes(i) ? x : markInto(x, i, config.pattern)
        return { ...base, snaps: [{ id: newGameId(), url, trope: text }, ...base.snaps] }
      })
      buzz([10, 30, 10])
    } catch {
      setSnapError('That photo didn’t load. Try another.')
    }
  }

  // Hold a square to clear it (iOS long-press), or right click on a computer.
  const press = useRef({ timer: null, fired: false, x: 0, y: 0 })
  const tileIndex = (target) => {
    const el = target.closest?.('.tile')
    return el?.parentElement ? [...el.parentElement.children].indexOf(el) : -1
  }
  const onPointerDown = (e) => {
    const i = tileIndex(e.target)
    if (i < 0) return
    press.current.fired = false
    press.current.x = e.clientX; press.current.y = e.clientY
    clearTimeout(press.current.timer)
    press.current.timer = setTimeout(() => {
      if (marked.has(i)) { press.current.fired = true; unmark(i) }
    }, 500)
  }
  const cancelPress = () => clearTimeout(press.current.timer)
  const onPointerMove = (e) => {
    if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) cancelPress()
  }

  const t = active != null ? s.card[active] : -1
  const activeTrope = t >= 0 && t < tropes.length ? tropes[t] : null
  const headerTitle = config.watching && config.watching !== genre.name ? config.watching : `${genre.emoji}  ${genre.name}`

  return (
    <ThemedRoom theme={theme} phone className="screen solo">
      <div className="solo__wrap">
        <header className="solo__head">
          <button type="button" className="solo__circle" aria-label="End game" onClick={() => { buzz(6); setConfirmEnd(true) }}>✕</button>
          <div className="solo__title">
            <div className="solo__name">{headerTitle}</div>
            <div className="solo__pattern"><PatternGlyph pattern={config.pattern} dot={4} /> {pattern.name}</div>
          </div>
          <button type="button" className="solo__circle" aria-label="New card" onClick={() => { buzz(6); restart() }}>↻</button>
        </header>

        <div className="solo__board"
          onPointerDown={onPointerDown} onPointerUp={cancelPress} onPointerCancel={cancelPress}
          onPointerLeave={cancelPress} onPointerMove={onPointerMove}
          onClickCapture={(e) => { if (press.current.fired) { e.stopPropagation(); e.preventDefault(); press.current.fired = false } }}
          onContextMenu={(e) => {
            const i = tileIndex(e.target)
            if (i < 0) return
            e.preventDefault()
            if (!press.current.fired) unmark(i)
          }}>
          <Board card={s.card} tropes={tropes} marked={marked} taps={s.taps} winning={winning}
            styleId={theme.styleId} onTap={(i) => setActive(i)} />
        </div>
        <p className="solo__hint">Tap a square to dab it. Hold it to clear.</p>
        {snapError && <p className="error solo__hint" role="alert">{snapError}</p>}

        <div className="solo__footer" role="status" aria-live="polite">
          <div className="solo__footer-row">
            <span className="solo__pts">★ {stats.points} pts</span>
            <span className="solo__left">
              {remaining === 0 ? 'BINGO' : `${remaining} ${remaining === 1 ? 'square' : 'squares'} to ${pattern.name}`}
            </span>
          </div>
          <div className="solo__bar"><span style={{ width: `${progressValue(s.marked, config.pattern) * 100}%` }} /></div>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />

      {active != null && (
        <TileSheet trope={activeTrope} styleId={theme.styleId} marked={marked.has(active)}
          tapCount={s.taps[active] || 0} onClose={() => setActive(null)}
          onDab={() => { dab(active); setActive(null) }} onSnap={requestSnap} />
      )}

      {confirmEnd && (
        <Modal onClose={() => setConfirmEnd(false)} label="End this game?" className="solo-confirm">
          <h2>End this game?</h2>
          <p className="dim">Your solo game will be saved to your recent games.</p>
          <div className="solo-confirm__actions">
            <Button block kind="destructive" onClick={endGame}>End Game</Button>
            <Button block kind="secondary" onClick={() => setConfirmEnd(false)}>Keep Playing</Button>
          </div>
        </Modal>
      )}

      {album && (
        <Modal onClose={() => leave(false)} label="Your snaps" className="solo-wrap-album">
          <h2>Nice night</h2>
          <p className="dim">{stats.points} points on {genre.name}.</p>
          <SnapAlbum snaps={s.snaps} />
          <Button block onClick={() => leave(false)}>Done</Button>
        </Modal>
      )}

      {showWin && (
        <WinCelebration genreName={genre.name} pattern={config.pattern} stats={stats} theme={theme} snaps={s.snaps}
          share={{ card: s.card, tropes, marked, taps: s.taps, winning }}
          onPlayAgain={restart} onDone={() => leave(true)} />
      )}
    </ThemedRoom>
  )
}
