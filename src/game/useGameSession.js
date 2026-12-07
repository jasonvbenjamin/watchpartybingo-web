// The live guest session: join by code, draft, dab, snap, standings, wrap-up.
//
// This is the old App.jsx state machine moved out of the view, line for line,
// so the screens (Join, Lobby, Game, Results) are pure renders of one object.
// Behaviour is unchanged; read the comments before "simplifying" anything here,
// most of them are the scar tissue of a real game night.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ensureSession, joinGame, leaveGame, fetchGame, fetchFinishedGameByCode, fetchPlayerStates, storeCard,
  markSquare, claimBingo, subscribeGame, recordSnap, recordRepeat, uploadSnap,
} from '../lib/supabase'
import { buildCard, hasBingo, squaresAway, FREE_INDEX, WANT_CAP, effectiveAvoidCap } from '../lib/bingo'
import { buzz, chime, humanize, roomPrize } from '../lib/game'
import {
  blowoutOn, waveOpen, finaleIndices, isFinale, bonusFor, linesDone, nextLineTargets, nextLineAway,
  FINALE_PER_CARD, FINALE_BONUS, WAVE_LINE_BONUS, BLACKOUT_BONUS,
} from '../lib/blowout'
import { startGame as rpcStartGame, endGame as rpcEndGame, approveWinner as rpcApprove, rejectWinner as rpcReject, createRematch } from '../lib/host'
import { useNavigate } from '../router'
import { paths } from '../routes'
import { PREVIEW_GAME, PREVIEW_PLAYERS, PREVIEW_TROPES } from './previewData'
import { ContentFilter, isBlockedFor } from '../lib/safety'
import { recordGame, recordRecentShow, packSlugForTheme } from '../lib/profile'

export const NAME_KEY = 'wpb-player-name'

/** Deal extras for rooms with finale squares: a couple on every card. */
function finaleDeal(game) {
  if (!blowoutOn(game)) return {}
  return { ensure: finaleIndices(game?.custom_tropes || []), ensureCount: FINALE_PER_CARD }
}
export const LAST_KEY = 'wpb-last-game'
/// A game is a NIGHT, not an account. We remember the code you're playing so a
/// reload drops you back at the join screen with it filled in, but only for the
/// length of an evening. Come back on Saturday and you get the front door.
const LAST_TTL_MS = 12 * 60 * 60 * 1000

/** The game you were in tonight: { code, gameId, host } or null. */
export function readLastGame() {
  try {
    const { code, ts, gameId, host } = JSON.parse(localStorage.getItem(LAST_KEY) || '{}')
    return code && Date.now() - ts < LAST_TTL_MS ? { code, gameId: gameId || null, host: !!host } : null
  } catch { return null }
}

/** Remember tonight's game (the host flag lets a host's reload walk straight back in). */
export function writeLastGame({ code, gameId, host = false }) {
  try { localStorage.setItem(LAST_KEY, JSON.stringify({ code, ts: Date.now(), gameId, host })) } catch { /* full */ }
}
export const readLastCode = () => readLastGame()?.code || ''

/**
 * @param {object} opts
 * @param {string} opts.initialCode  code from the URL (/join/:code or ?code=)
 * @param {boolean} opts.preview     mock board, no backend calls
 * @param {boolean} opts.autoJoin    skip the name gate (the host arriving from setup,
 *                                   or a host reloading their own room)
 */
export function useGameSession({ initialCode = '', preview = false, autoJoin = false } = {}) {
  const navigate = useNavigate()
  // An explicit invite link always wins over the remembered one.
  const resumeCode = useMemo(() => initialCode || readLastCode(), [initialCode])

  const [phase, setPhase] = useState('name')  // name | live
  const [code, setCode] = useState(resumeCode)
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const [uid, setUid] = useState(null)
  const [game, setGame] = useState(null)
  const [players, setPlayers] = useState([])
  const [card, setCard] = useState([])
  const [marked, setMarked] = useState(new Set([FREE_INDEX]))
  /// Per-square dab counts {index: n}: the "3×" badge. Repeats are the point
  /// engine; without this the tap that scores looks identical to a tap that does
  /// nothing. LOCAL BY NECESSITY, exactly as on iOS: the server keeps extra_taps
  /// as one scalar, so a rejoin seeds each marked square to 1.
  const [taps, setTaps] = useState({})
  /// Photos taken this game. Seeded from the server on join.
  const [photoCount, setPhotoCount] = useState(0)
  /// Realtime channel health (drives the safety-net poll below).
  const [conn, setConn] = useState('CONNECTING')

  const [sheet, setSheet] = useState(null)            // tapped cell index
  /// Card draft: up to 6 squares guaranteed on, up to 4 promised off. Open from
  /// the lobby, or from the board until your first dab.
  const [draftWant, setDraftWant] = useState([])
  const [draftAvoid, setDraftAvoid] = useState([])
  const [draftOpen, setDraftOpen] = useState(false)
  /// Serializes card publishes and the first mark: the LAST toggle's deal must
  /// reach the server last, and a dab must never race past a pending publish.
  const rpcChain = useRef(Promise.resolve())
  const [snaps, setSnaps] = useState([])              // local My Snaps gallery
  const fileRef = useRef(null)
  const pendingSnap = useRef(null)
  const [statsOpen, setStatsOpen] = useState(false)
  const [won, setWon] = useState(false)
  const [playersOpen, setPlayersOpen] = useState(false)
  const [viewWinner, setViewWinner] = useState(null)   // winner entry whose card is on screen
  const seenWinners = useRef(null)                     // seeded at join; auto-show fires once per NEW win
  const [pulses, setPulses] = useState([])
  const [liveOn, setLiveOn] = useState(() => localStorage.getItem('wpb-live') !== '0')
  const session = useRef(null)
  const pulseSeq = useRef(0)
  const liveOnRef = useRef(liveOn)
  const uidRef = useRef(null)
  uidRef.current = uid
  useEffect(() => () => session.current?.stop?.(), [])
  useEffect(() => { if (won) { chime(); buzz([0, 70, 50, 130]) } }, [won])
  useEffect(() => { localStorage.setItem('wpb-live', liveOn ? '1' : '0') }, [liveOn])

  // Preview mode: the polished board with mock data, no backend calls.
  useEffect(() => {
    if (!preview) return
    setUid('me'); setName('You'); setGame(PREVIEW_GAME)
    setCard(buildCard('preview', PREVIEW_TROPES.length)); setPlayers(PREVIEW_PLAYERS); setPhase('live')
  }, [preview])

  const tropes = game?.custom_tropes || []
  const pattern = game?.pattern || 'line'
  const playing = game?.status === 'playing'
  const finished = game?.status === 'finished'
  const winners = game?.winners || []
  const myAway = squaresAway(marked, pattern)
  const iWon = winners.some((w) => (w.user_id || '').toLowerCase() === (uid || '').toLowerCase())
  // Public games: claim_bingo answers 'pending' and the server parks us in
  // pending_winners until the host approves; derived, so a reject clears it too.
  const iPending = !iWon && (game?.pending_winners || [])
    .some((w) => (w.user_id || '').toLowerCase() === (uid || '').toLowerCase())
  const oneAway = playing && !iWon && !won && myAway === 1
  // The second half (lib/blowout): finale squares + the second wave.
  const blowout = blowoutOn(game)
  const wave = playing && waveOpen(game)
  const finaleCells = useMemo(() => {
    const out = new Set()
    if (!blowout) return out
    card.forEach((t, i) => { if (i !== FREE_INDEX && isFinale(tropes[t])) out.add(i) })
    return out
  }, [blowout, card, tropes])
  const waveTargets = useMemo(() => (wave ? nextLineTargets(marked) : new Set()), [wave, marked])
  const waveAway = wave ? nextLineAway(marked) : 0
  const bonus = useMemo(() => bonusFor({ game, card, marked }), [game, card, marked])
  /// The "Second wave" moment: once per game per device, when it opens on your watch.
  const [waveSplash, setWaveSplash] = useState(false)
  const waveSeen = useRef(null)
  useEffect(() => {
    if (!wave || !game?.id) return
    if (waveSeen.current === game.id) return
    waveSeen.current = game.id
    const k = `wpb-wave-${game.id}`
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1') } catch { /* show it anyway */ }
    setWaveSplash(true)
    buzz([0, 40, 30, 40, 30, 90])
  }, [wave, game?.id])
  const me = players.find((p) => (p.user_id || '').toLowerCase() === (uid || '').toLowerCase())
  /// The draft window: until your first dab (marked always holds FREE). Mirrors
  /// the server: set_card only accepts a re-deal while `marked` is empty.
  const canDraft = !game?.preview && !finished && marked.size <= 1

  function toggleDraft(i, kind) {
    if (!canDraft || !game) return
    const inWant = draftWant.includes(i)
    const inAvoid = draftAvoid.includes(i)
    let w = draftWant.filter((x) => x !== i)
    let a = draftAvoid.filter((x) => x !== i)
    if (kind === 'want' && !inWant) {
      if (draftWant.length >= WANT_CAP) return
      w = [...w, i]
    }
    if (kind === 'avoid' && !inAvoid) {
      if (draftAvoid.length >= effectiveAvoidCap(tropes.length)) return
      a = [...a, i]
    }
    setDraftWant(w); setDraftAvoid(a)
    try { localStorage.setItem(`wpb-draft-${game.id}`, JSON.stringify({ want: w, avoid: a })) } catch { /* ignore */ }
    const c = buildCard(game.id, tropes.length, { want: w, avoid: a, fresh: true, seedKey: `${game.id}|${uid}`, ...finaleDeal(game) })
    setCard(c)
    // Re-publish in order; the server accepts it while un-marked (0016/0017).
    rpcChain.current = rpcChain.current.then(() => storeCard(game.id, c)).catch(() => {})
    buzz(14)
  }

  /// The local score, DERIVED from the board with the server's own formula:
  ///   content squares (excl. FREE) + photos × 2 + extra taps
  /// Only a fallback: `me.score` from the server always wins.
  const localPts = useMemo(() => {
    const dabs = [...marked].filter((x) => x !== FREE_INDEX).length
    const repeats = Object.values(taps).reduce((sum, n) => sum + Math.max(0, n - 1), 0)
    return { total: dabs + photoCount * 2 + repeats + bonus.total, dabs, snaps: photoCount, repeats, bonus: bonus.total }
  }, [marked, taps, photoCount, bonus.total])
  const myScore = me?.score ?? localPts.total
  liveOnRef.current = liveOn
  useEffect(() => { if (oneAway) buzz(25) }, [oneAway])

  // Safety net for the worst seat in the house: one dropped channel on crowded
  // apartment wifi used to leave a guest on "Waiting for the host" forever.
  // Polls only while we're waiting for the game to move or the channel is
  // unhealthy, and stops dead during healthy live play.
  useEffect(() => {
    if (phase !== 'live' || !game?.id || game.preview) return
    const healthy = conn === 'SUBSCRIBED'
    const settled = game.status === 'finished'
    if (settled || (healthy && game.status === 'playing')) return
    const id = setInterval(async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const fresh = await fetchGame(game.id)
        setGame((prev) => ({ ...prev, ...fresh }))
        if (fresh.status !== 'waiting') setPlayers(await fetchPlayerStates(game.id))
      } catch { /* offline; the next tick tries again */ }
    }, 5000)
    return () => clearInterval(id)
  }, [phase, game?.id, game?.status, game?.preview, conn])

  // Run it back: on the wrap screen, the next round arrives as games.next_code.
  // Realtime brings it when the channel is up; otherwise (a dropped channel, or
  // last night's link, which never subscribes) check now and then. Visible tabs
  // only, and not forever: a round that hasn't started in 45 minutes won't.
  const mountedAt = useRef(Date.now())
  useEffect(() => {
    if (phase !== 'live' || !game?.id || game.preview || game.status !== 'finished' || game.next_code) return
    if (conn === 'SUBSCRIBED') return
    const id = setInterval(async () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - mountedAt.current > 45 * 60 * 1000) { clearInterval(id); return }
      try {
        const fresh = await fetchGame(game.id)
        if (fresh?.next_code) setGame((prev) => ({ ...prev, ...fresh }))
      } catch { /* offline; try again next tick */ }
    }, 6000)
    return () => clearInterval(id)
  }, [phase, game?.id, game?.status, game?.preview, game?.next_code, conn])

  // Hold the screen on while the game is live (best-effort; drops on finish).
  useEffect(() => {
    if (!playing || !('wakeLock' in navigator)) return
    let sentinel = null
    let released = false
    const acquire = async () => {
      if (released || document.visibilityState !== 'visible') return
      try {
        sentinel = await navigator.wakeLock.request('screen')
        sentinel.addEventListener('release', () => { sentinel = null })
      } catch { /* denied, unsupported, or hidden; play on without it */ }
    }
    const onVisible = () => { if (document.visibilityState === 'visible' && !sentinel) acquire() }
    acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      released = true
      document.removeEventListener('visibilitychange', onVisible)
      sentinel?.release?.().catch(() => {})
    }
  }, [playing])
  // Your record (Profile): once the night wraps, remember it on this device.
  // Keyed by game id, so a reload or the morning-after link never double counts.
  useEffect(() => {
    if (!finished || !game?.id || game.preview || !uid) return
    const k = (x) => (x || '').toLowerCase()
    if (!me && !players.some((p) => k(p.user_id) === k(uid))) return
    const place = winners.findIndex((w) => k(w.user_id) === k(uid))
    const packSlug = packSlugForTheme(game.theme)
    const showName = game.show_ref?.name || game.watching || ''
    const isNew = recordGame({
      gameId: game.id, code: game.code, title: game.watching || game.show_ref?.name || null,
      showRef: game.show_ref || null, packSlug, pattern,
      won: place >= 0, place: place >= 0 ? place + 1 : null,
      score: me?.score ?? localPts.total,
      marked: (me?.marked?.length ?? localPts.dabs) || 0,
      photos: me?.photos_taken ?? localPts.snaps, extraTaps: me?.extra_taps ?? localPts.repeats,
      players: players.length, winners: winners.map((w) => ({ id: w.user_id, name: w.name })),
    })
    if (isNew && showName) recordRecentShow(game.show_ref?.name ? game.show_ref : showName, packSlug)
  }, [finished, game?.id, uid, me?.score, players.length, winners.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // Celebrate on the server's word too (host-approved claims, lost responses).
  useEffect(() => { if (iWon) setWon(true) }, [iWon])

  // The winning-card moment: when someone ELSE bingos, show the room their card.
  useEffect(() => {
    if (!seenWinners.current) return
    for (const w of winners) {
      const key = (w.user_id || '').toLowerCase()
      if (seenWinners.current.has(key)) continue
      seenWinners.current.add(key)
      // Blocked players get no room-wide moment on this device (iOS RoomBingoParty).
      if (key !== (uid || '').toLowerCase() && !isBlockedFor(key, uid) && Array.isArray(w.card) && w.card.length === 25) {
        setViewWinner(w)
        buzz([0, 60, 40, 60])
      }
    }
  }, [winners, uid])

  async function handleJoin() {
    if (!code.trim() || !name.trim()) return
    if (!ContentFilter.isClean(name)) { setError(ContentFilter.nameMessage); return }
    setBusy(true); setError('')
    try {
      const id = await ensureSession()
      setUid(id)
      localStorage.setItem(NAME_KEY, name.trim())
      const joinCode = code.trim().toUpperCase()
      const ps = await joinGame(joinCode, name.trim(), [])
      const g = await fetchGame(ps.game_id)
      writeLastGame({ code: joinCode, gameId: ps.game_id, host: (g.host_id || '').toLowerCase() === (id || '').toLowerCase() })
      setGame(g)
      // Wins that happened before we joined aren't news; don't replay them.
      seenWinners.current = new Set((g.winners || []).map((w) => (w.user_id || '').toLowerCase()))
      // Restore any persisted draft BEFORE dealing: the deal is deterministic per
      // (game, player, draft), so a rejoin re-generates the exact drafted card.
      let savedDraft = { want: [], avoid: [] }
      try { savedDraft = { want: [], avoid: [], ...JSON.parse(localStorage.getItem(`wpb-draft-${g.id}`) || '{}') } } catch { /* ignore */ }
      setDraftWant(savedDraft.want); setDraftAvoid(savedDraft.avoid)
      const myCard = ps.card?.length === 25 ? ps.card : buildCard(g.id, (g.custom_tropes || []).length || 25,
        { want: savedDraft.want, avoid: savedDraft.avoid, seedKey: `${g.id}|${id}`, ...finaleDeal(g) })
      setCard(myCard)
      storeCard(g.id, myCard) // publish once so others can peek from the leaderboard
      // Rejoining must restore the board we already have: join_game returns the
      // EXISTING row, marked and all. Leaving `marked` at {FREE} meant the next
      // dab flushed that empty set over the server's copy. An hour of dabbing, gone.
      setMarked(new Set([FREE_INDEX, ...(ps.marked || [])]))
      setTaps(Object.fromEntries((ps.marked || []).map((i) => [i, 1])))
      setPhotoCount(ps.photos_taken || 0)
      setPlayers(await fetchPlayerStates(g.id))
      session.current = subscribeGame(g.id, {
        onGame: (row) => setGame((prev) => ({ ...prev, ...row })),
        onPlayers: (payload) => {
          // Splice the one changed row in by user_id instead of refetching the
          // whole roster on every mark (big parties, mark bursts).
          if (!payload || payload.eventType === 'DELETE' || !payload.new) {
            fetchPlayerStates(g.id).then(setPlayers).catch(() => {})
            return
          }
          const row = payload.new
          setPlayers((prev) => {
            const i = prev.findIndex((p) => p.user_id === row.user_id)
            if (i === -1) return [...prev, row]
            const next = prev.slice(); next[i] = { ...next[i], ...row }; return next
          })
        },
        onPulse: (pl) => showPulse(pl),
        onStatus: (status) => setConn(status),
      })
      setPhase('live')
    } catch (e) {
      // The morning after: join_game refuses a finished game. If the game is
      // simply OVER, show them the night (RLS decides who's allowed to look).
      if (/not_found|no rows|invalid/i.test(e?.message || '')) {
        const done = await fetchFinishedGameByCode(code.trim().toUpperCase())
        if (done) {
          setGame(done)
          seenWinners.current = new Set((done.winners || []).map((w) => (w.user_id || '').toLowerCase()))
          setPlayers(await fetchPlayerStates(done.id).catch(() => []))
          setPhase('live')   // `finished` renders Results, not the board
          return
        }
      }
      setError(humanize(e))
    } finally { setBusy(false) }
  }

  // The host lands here straight from setup (their seat already exists:
  // join_game hands back the existing row), so there's no name gate to show.
  const autoJoined = useRef(false)
  useEffect(() => {
    if (!autoJoin || preview || autoJoined.current || !code.trim() || !name.trim()) return
    autoJoined.current = true
    handleJoin()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoJoin, preview])

  // MARK: Host controls (iOS LiveGameModel startGame/approve/reject/endGame).
  // Each RPC returns the fresh games row; apply it at once so the host never
  // waits on the realtime echo, and everyone else gets it from the channel.
  const isHost = !!game && !game.preview && !!uid && (game.host_id || '').toLowerCase() === uid.toLowerCase()
  const [hostBusy, setHostBusy] = useState(false)
  async function hostAction(fn, ...args) {
    if (!isHost || hostBusy) return
    setHostBusy(true)
    try {
      const row = await fn(game.id, ...args)
      if (row?.id) setGame((prev) => ({ ...prev, ...row }))
      if (row?.status && row.status !== 'waiting') fetchPlayerStates(game.id).then(setPlayers).catch(() => {})
    } catch (e) {
      toast(e?.message || 'Something went wrong. Try again.')
    } finally { setHostBusy(false) }
  }
  const startGame = () => hostAction(rpcStartGame)
  const endGame = () => hostAction(rpcEndGame)
  const approveWinner = (userId) => hostAction(rpcApprove, userId)
  const rejectWinner = (userId) => hostAction(rpcReject, userId)

  /// The room's prize: the games row for everyone, the host's own copy as a fallback.
  const prize = roomPrize(game, isHost)

  /// "Run it back": the host mints round 2 with everything the same, points this
  /// game at it, and walks into the new lobby exactly as a fresh create does.
  const [rematchBusy, setRematchBusy] = useState(false)
  const [rematchError, setRematchError] = useState('')
  async function runItBack() {
    if (!isHost || !finished || rematchBusy || !game?.id) return
    setRematchBusy(true); setRematchError('')
    try {
      const hostName = (me?.name || name || localStorage.getItem(NAME_KEY) || '').trim()
      const row = await createRematch(game, { hostName, prize })
      if (hostName) localStorage.setItem(NAME_KEY, hostName)
      writeLastGame({ code: row.code, gameId: row.id, host: true })
      navigate(paths.join(row.code), { replace: true, state: { autoJoin: true } })
    } catch {
      setRematchError("Couldn't start the next round. Try again.")
      setRematchBusy(false)
    }
  }

  /// Everyone else: hop into the next round with the same name, no gate.
  function jumpIn() {
    const next = (game?.next_code || '').trim().toUpperCase()
    if (!next) return
    const sameName = (me?.name || name || '').trim()
    if (sameName) { try { localStorage.setItem(NAME_KEY, sameName) } catch { /* full */ } }
    navigate(paths.join(next), { state: { autoJoin: true, jumpIn: true } })
  }

  /// Copy the invite link (the lobby's second button; share() is the first).
  async function copyLink() {
    const link = `${location.origin}${import.meta.env.BASE_URL}join/${game.code}`
    try { await navigator.clipboard.writeText(link); toast('🔗 Invite link copied') } catch { toast(`Code: ${game.code}`) }
  }

  function persistMark(nextSet) {
    if (game?.preview) { if (!won && hasBingo(nextSet, pattern)) setWon(true); return }
    const arr = [...nextSet].filter((x) => x !== FREE_INDEX).sort((a, b) => a - b)
    // Ride the same chain as card publishes: the first mark seals the card.
    rpcChain.current = rpcChain.current.then(() => markSquare(game.id, arr)).catch(() => {})
    if (!iWon && !won && hasBingo(nextSet, pattern)) doClaim()
  }

  async function doClaim() {
    try {
      const res = await claimBingo(game.id, card.length === 25 ? card : null)
      if (res?.status === 'won') setWon(true)
    } catch { /* server rejects a non-win; ignore */ }
  }

  function interact(i, kind) {
    buzz(kind === 'snap' ? 28 : 14)
    session.current?.pulse?.({ userId: uid, name, squareIndex: i, text: tropes[card[i]]?.text, kind })
    const already = marked.has(i)
    if (!already && blowout && !game?.preview) {
      const after = new Set(marked); after.add(i)
      if (finaleCells.has(i)) toast(`🎬 Finale square! +${FINALE_BONUS}`)
      if (wave && linesDone(after) > Math.max(1, linesDone(marked))) toast(`🌊 Bonus line! +${WAVE_LINE_BONUS}`)
      if (wave && after.size >= 25 && marked.size < 25) toast(`💥 BLACKOUT! +${BLACKOUT_BONUS}`)
    }
    setMarked((prev) => {
      const next = new Set(prev)
      if (!already) { next.add(i); persistMark(next) }
      return next
    })
    // A snap proves the square happened but isn't a repeat.
    setTaps((prev) => ({ ...prev, [i]: kind === 'snap' ? Math.max(1, prev[i] || 0) : (prev[i] || 0) + 1 }))
    if (!game?.preview) {
      if (kind === 'snap') recordSnap(game.id).catch(() => {})
      else if (already) recordRepeat(game.id).catch(() => {})
    }
    if (kind === 'snap') setPhotoCount((n) => n + 1)
    setSheet(null)
  }

  /// Hold a square (or right-click it) to undo a dab: iOS LiveGameModel.unmarkSquare.
  /// The square comes off the board and its local count clears; the full set
  /// goes to the server on the same chain as every mark. FREE never comes off.
  function unmark(i) {
    if (!playing || i === FREE_INDEX || !marked.has(i)) return
    buzz(10)
    const next = new Set(marked)
    next.delete(i)
    setMarked(next)
    setTaps((prev) => { const t = { ...prev }; delete t[i]; return t })
    if (game?.preview) return
    const arr = [...next].filter((x) => x !== FREE_INDEX).sort((a, b) => a - b)
    rpcChain.current = rpcChain.current.then(() => markSquare(game.id, arr)).catch(() => {})
  }

  /// Peek at ANY player's card from the leaderboard. Card preference: winner
  /// snapshot → server-published card (set_card) → local card (self).
  function openPlayerCard(p) {
    const k = (s) => (s || '').toLowerCase()
    const win = winners.find((w) => k(w.user_id) === k(p.user_id))
    const isSelf = k(p.user_id) === k(uid)
    const cardArr = (Array.isArray(win?.card) && win.card.length === 25) ? win.card
      : (Array.isArray(p.card) && p.card.length === 25) ? p.card
      : (isSelf && card.length === 25) ? card : null
    if (!cardArr) return
    const markedArr = win?.marked
      || (isSelf ? [...marked].filter((x) => x !== FREE_INDEX) : (p.marked || []))
    const away = squaresAway(new Set([...markedArr, FREE_INDEX]), pattern)
    const subtitle = win ? "got BINGO. Here's the winning card."
      : away === 0 ? 'BINGO on the board' : `current card, ${away} to go`
    setViewWinner({ user_id: p.user_id, name: isSelf ? 'You' : p.name, card: cardArr, marked: markedArr, subtitle, emoji: win ? '🏆' : '👀' })
  }

  /// A brief toast in the pulse stack: one place transient messages appear.
  function toast(msg) {
    const id = ++pulseSeq.current
    setPulses((p) => [...p.slice(-2), { id, msg }])
    setTimeout(() => setPulses((p) => p.filter((x) => x.id !== id)), 2600)
  }

  /// Leaving is a real action with a real consequence for the room.
  async function handleHome() {
    if (game?.preview || finished) { location.href = import.meta.env.BASE_URL; return }
    const ask = isHost
      ? 'Leave this game? Your card is gone, and the next player in becomes the host.'
      : 'Leave this game? Your card is gone if you do.'
    if (!confirm(ask)) return
    session.current?.stop?.()
    localStorage.removeItem(LAST_KEY)   // don't resume a game we just walked out of
    if (game?.id) await leaveGame(game.id)
    location.href = import.meta.env.BASE_URL
  }

  async function share() {
    const link = `${location.origin}${import.meta.env.BASE_URL}join/${game.code}`
    const text = game.watching ? `Join my game. We're watching ${game.watching}.` : 'Join my game.'
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Watch Party Bingo', text, url: link })
      } catch { /* the user dismissed the sheet; not an error */ }
      return
    }
    // Desktop has no navigator.share: copy the LINK, and say so.
    try {
      await navigator.clipboard.writeText(link)
      toast('🔗 Invite link copied')
    } catch {
      toast(`Code: ${game.code}`)
    }
  }

  // A teammate just marked a square: names only, never the square.
  function showPulse(pl) {
    if (!liveOnRef.current) return
    // Blocked players go quiet: no "<name> dabbed" pill.
    if (isBlockedFor(pl?.userId, uidRef.current)) return
    const who = pl?.name || 'Someone'
    const verb = pl?.kind === 'snap' ? 'snapped' : 'dabbed'
    const id = ++pulseSeq.current
    setPulses((p) => [...p.slice(-2), { id, msg: `${who} ${verb}` }])
    setTimeout(() => setPulses((p) => p.filter((x) => x.id !== id)), 3200)
  }

  // Snap = capture a photo, then mark + score. Preview has no camera.
  function startSnap(i) {
    setSheet(null)
    if (game?.preview) { interact(i, 'snap'); return }
    pendingSnap.current = { index: i, trope: tropes[card[i]]?.text }
    fileRef.current?.click()
  }
  function onSnapFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    const pend = pendingSnap.current
    pendingSnap.current = null
    if (!file || !pend) return
    const url = URL.createObjectURL(file)
    setSnaps((s) => [{ id: url, url, trope: pend.trope }, ...s])
    interact(pend.index, 'snap')
    uploadSnap(game.id, uid, file, { squareIndex: pend.index, tropeText: pend.trope, name }).catch(() => {})
  }

  return {
    // join gate
    phase, code, setCode, name, setName, busy, error, handleJoin,
    // game state
    uid, game, players, card, marked, taps, tropes, pattern, playing, finished, winners, me,
    myAway, myScore, localPts, iWon, iPending, oneAway, won, conn, pulses,
    // the second half
    blowout, wave, waveTargets, waveAway, finaleCells, bonus, waveSplash, setWaveSplash,
    // draft
    canDraft, draftWant, draftAvoid, draftOpen, setDraftOpen, toggleDraft,
    wantCap: WANT_CAP, avoidCap: effectiveAvoidCap(tropes.length),
    // sheets
    sheet, setSheet, statsOpen, setStatsOpen, playersOpen, setPlayersOpen, viewWinner, setViewWinner,
    snaps, liveOn, setLiveOn,
    // actions
    interact, unmark, startSnap, onSnapFile, fileRef, openPlayerCard, handleHome, share, toast, copyLink,
    // host
    isHost, hostBusy, startGame, endGame, approveWinner, rejectWinner,
    // prize + run it back
    prize, runItBack, rematchBusy, rematchError, jumpIn,
  }
}
