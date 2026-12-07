// The wrap-up (iOS ResultsOverlay): closing credits, not a fake lobby.
// Standings (bingo order first, then points; 🏆 🥈 🥉 for the bingos), the
// winning cards, your shareable win card if you got one, and the night's album:
// every photo the room took (RLS lets a member read the whole game's snaps).
// Blocked players read "Blocked player" and their photos never show here.
// Everyone leaves with an award (lib/awards), the prize goes to its winner, and
// the host can "Run it back" into round 2 while the room gets a "Jump in" card.

import { useEffect, useMemo, useState } from 'react'
import { fetchGameSnaps, signSnapUrls } from '../lib/supabase'
import { FREE_INDEX, squaresAway } from '../lib/bingo'
import { compareStandings, ptsLabel } from '../lib/game'
import { computeAwards } from '../lib/awards'
import { themeForPayload } from '../lib/theme'
import { useSafety, SafetyButton, useSafetyContextMenu } from '../components/safety/Safety'
import ShareWinButton from '../components/game/ShareWinButton'
import RecapReel from '../components/game/RecapReel'
import '../styles/blowout.css'
import Button from '../components/Button'
import { paths } from '../routes'
import '../styles/results.css'

const rankBadge = (idx, win) => (win === 0 ? '🏆' : win === 1 ? '🥈' : win === 2 ? '🥉' : `${idx + 1}.`)

export default function Results({ s }) {
  const { game, players, winners, pattern, uid, prize } = s
  const { displayName, isBlocked, openSnap } = useSafety()
  const rowMenu = useSafetyContextMenu()
  const gameId = game?.id
  const watching = game?.watching
  const key = (x) => (x || '').toLowerCase()
  const winRank = (id) => winners.findIndex((w) => key(w.user_id) === key(id))

  const [snaps, setSnaps] = useState([])
  useEffect(() => {
    if (!gameId || game?.preview) return
    let live = true
    ;(async () => {
      const rows = await fetchGameSnaps(gameId)
      if (!rows.length) return
      const urls = await signSnapUrls(rows.map((r) => r.path))
      if (!live) return
      setSnaps(rows.map((r) => ({ ...r, url: urls[r.path] })).filter((r) => r.url))
    })()
    return () => { live = false }
  }, [gameId, game?.preview])
  const visibleSnaps = useMemo(() => snaps.filter((x) => !isBlocked(x.user_id)), [snaps, isBlocked])
  const [reelOpen, setReelOpen] = useState(false)

  const rows = players
    .map((p) => ({ p, win: winRank(p.user_id), score: p.score ?? 0, away: squaresAway(p.marked || [], pattern) }))
    .sort(compareStandings)

  const awards = useMemo(() => computeAwards({ players, winners, pattern, tropes: s.tropes }),
    [players, winners, pattern, s.tropes])
  const myAward = awards.get(key(uid)) || null
  const nextCode = game?.next_code || null

  const myWin = winRank(uid)
  const me = s.me
  const firstWinner = winners[0]
  const theme = themeForPayload(game?.theme, watching)
  const showName = watching || game?.show_ref?.name || 'Watch Party Bingo'
  // The reel: blocked players' photos and names stay out, as everywhere else.
  const reelData = useMemo(() => ({
    snaps: visibleSnaps, players: players.filter((p) => !isBlocked(p.user_id)), winners, awards, pattern, showName,
    tropes: s.tropes, nameOf: (id, n) => (key(id) === key(uid) ? 'You' : displayName(id, n)),
  }), [visibleSnaps, players, winners, awards, pattern, showName, s.tropes, uid]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="wrap results">
      <div className="code-card results__head">
        <div className="results__flag" aria-hidden="true">🏁</div>
        <h1 className="results__title">That&apos;s a wrap</h1>
        <div className="dim tiny">
          {winners.length === 0
            ? 'No bingos this round. The TV won this one.'
            : `${key(firstWinner?.user_id) === key(uid) ? 'You were' : `${displayName(firstWinner?.user_id, firstWinner?.name)} was`} first to bingo${watching ? ` on ${watching}` : ''}.`}
        </div>
        {prize && (
          <div className="results__prize">
            <span aria-hidden="true">🏆</span>
            <span>{winners.length > 0
              ? `${displayName(firstWinner?.user_id, firstWinner?.name)} wins: ${prize}`
              : `Nobody claimed it tonight: ${prize}`}</span>
          </div>
        )}
        {myWin >= 0 && s.card?.length === 25 && (
          <ShareWinButton className="results__share" card={s.card} tropes={s.tropes} marked={s.marked} pattern={pattern}
            theme={theme} playerName={s.name || me?.name} showName={showName}
            stats={{
              marked: [...s.marked].filter((x) => x !== FREE_INDEX).length,
              extraTaps: me?.extra_taps ?? s.localPts.repeats,
              points: s.myScore,
            }}
            award={myAward} />
        )}
      </div>

      {!game?.preview && (players.length > 1 || visibleSnaps.length > 0) && (
        <button type="button" className="reel-cta" onClick={() => setReelOpen(true)}>
          <span className="reel-cta__icon" aria-hidden="true">🎞️</span>
          <span className="reel-cta__text">
            <b>Watch the reel</b>
            <span>{visibleSnaps.length > 0 ? `${visibleSnaps.length} ${visibleSnaps.length === 1 ? 'snap' : 'snaps'}, the awards, the final standings` : 'The awards and the final standings'}. Made to share.</span>
          </span>
          <span className="reel-cta__play" aria-hidden="true">▶</span>
        </button>
      )}

      {nextCode ? (
        <div className="next-round" role="status">
          <div className="next-round__text">
            <strong>Next round is starting</strong>
            <span className="dim tiny">Room {nextCode}</span>
          </div>
          <Button kind="gold" onClick={s.jumpIn} icon="▶">Jump in</Button>
        </div>
      ) : s.isHost && (
        <div className="run-back">
          <Button block onClick={s.runItBack} disabled={s.rematchBusy} icon="↻">
            {s.rematchBusy ? 'Setting up round 2…' : 'Run it back'}
          </Button>
          {s.rematchError && <p className="form-error" role="alert">{s.rematchError}</p>}
        </div>
      )}

      <div className="dim tiny results__label">Final standings</div>
      <div className="winner-list">
        {rows.map(({ p, win, score }, idx) => {
          const entry = win >= 0 ? winners[win] : null
          const hasCard = Array.isArray(entry?.card) && entry.card.length === 25
          const self = key(p.user_id) === key(uid)
          const shown = self ? 'You' : displayName(p.user_id, p.name)
          return (
            <div className={`winner-row${win === 0 ? ' winner-row--first' : ''}`} key={p.id || p.user_id}
              style={hasCard ? { cursor: 'pointer' } : undefined}
              role={hasCard ? 'button' : undefined} tabIndex={hasCard ? 0 : undefined}
              aria-label={hasCard ? `View ${self ? 'your' : `${shown}'s`} winning card` : undefined}
              onKeyDown={hasCard ? (e) => { if (e.key === 'Enter') s.setViewWinner({ ...entry, name: shown }) } : undefined}
              onClick={hasCard ? () => s.setViewWinner({ ...entry, name: shown }) : undefined}
              {...rowMenu(p.user_id, p.name)}>
              <div className="rank">{rankBadge(idx, win)}</div>
              <div className="avatar">{(shown || '?')[0].toUpperCase()}</div>
              <div className="grow">
                <div className="winner-row__name" style={self ? { fontWeight: 800 } : undefined}>{shown}</div>
                {awards.get(key(p.user_id)) && (
                  <div className="award">
                    <span className="award__title"><span aria-hidden="true">{awards.get(key(p.user_id)).emoji}</span> {awards.get(key(p.user_id)).title}</span>
                    <span className="award__line">{awards.get(key(p.user_id)).line}</span>
                  </div>
                )}
              </div>
              <div className="away">{ptsLabel(score)}</div>
              {hasCard && <span className="results__card-icon" aria-hidden="true">▦</span>}
              <SafetyButton userId={p.user_id} name={p.name} />
            </div>
          )
        })}
      </div>

      {visibleSnaps.length > 0 && (
        <>
          <div className="dim tiny results__label">📸 The night, {visibleSnaps.length} {visibleSnaps.length === 1 ? 'snap' : 'snaps'}</div>
          <div className="snap-album">
            {visibleSnaps.map((x) => (
              <div className="snap-cell" key={x.id} {...rowMenu(x.user_id, x.name, x)}>
                <button type="button" className="snap-cell__open" onClick={() => openSnap(x)}
                  aria-label={`Snap of ${x.trope_text || 'the night'} by ${key(x.user_id) === key(uid) ? 'you' : displayName(x.user_id, x.name || 'someone')}`}>
                  <img src={x.url} alt="" loading="lazy" />
                  <span className="snap-cell__who">
                    {x.trope_text && <b>{x.trope_text}</b>}
                    <span>{key(x.user_id) === key(uid) ? 'You' : displayName(x.user_id, x.name || 'Someone')}</span>
                  </span>
                </button>
                <SafetyButton userId={x.user_id} name={x.name} snap={x} className="snap-cell__more" />
              </div>
            ))}
          </div>
        </>
      )}

      <div className="spacer" />
      <div className="results__done">
        <Button to={paths.home()} block>Done</Button>
      </div>
      <div className="toast">🍿 Thanks for playing. See you at the next watch party.</div>
      {reelOpen && <RecapReel data={reelData} theme={theme} onClose={() => setReelOpen(false)} />}
    </div>
  )
}
