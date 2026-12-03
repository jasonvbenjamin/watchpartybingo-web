// The wrap-up: closing credits, not a fake lobby. Standings (bingo order first,
// then points), the winning cards, and the night's album: every photo the room
// took (RLS lets a member read the whole game's snaps).

import { useEffect, useState } from 'react'
import { fetchGameSnaps, signSnapUrls } from '../lib/supabase'
import { squaresAway } from '../lib/bingo'
import { compareStandings, ordinal } from '../lib/game'

export default function Results({ s }) {
  const { game, players, winners, pattern, uid } = s
  const gameId = game?.id
  const watching = game?.watching
  const key = (x) => (x || '').toLowerCase()
  const winRank = (id) => winners.findIndex((w) => key(w.user_id) === key(id))

  const [snaps, setSnaps] = useState([])
  const [lightbox, setLightbox] = useState(null)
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

  const rows = players
    .map((p) => ({ p, win: winRank(p.user_id), score: p.score ?? 0, away: squaresAway(p.marked || [], pattern) }))
    .sort(compareStandings)
  return (
    <div className="wrap">
      <div className="code-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 44 }}>🏁</div>
        <h1 style={{ margin: '6px 0' }}>That&apos;s a wrap</h1>
        <div className="dim tiny">
          {winners.length === 0
            ? 'No bingos this round. The TV won this one.'
            : `${winners[0]?.name} was first to bingo${watching ? ` on ${watching}` : ''}.`}
        </div>
      </div>
      <div style={{ height: 16 }} />
      <div className="dim tiny" style={{ marginBottom: 8 }}>Final standings</div>
      <div className="winner-list">
        {rows.map(({ p, win, score }, idx) => {
          const entry = win >= 0 ? winners[win] : null
          const hasCard = Array.isArray(entry?.card) && entry.card.length === 25
          return (
            <div className="winner-row" key={p.id || p.user_id}
              style={hasCard ? { cursor: 'pointer' } : undefined}
              role={hasCard ? 'button' : undefined} tabIndex={hasCard ? 0 : undefined}
              onClick={hasCard ? () => s.setViewWinner(entry) : undefined}>
              <div className="rank">{idx + 1}</div>
              <div className="avatar">{(p.name || '?')[0].toUpperCase()}</div>
              <div className="grow">
                {p.name}
                {key(p.user_id) === key(uid) && <span className="dim"> (you)</span>}
                {hasCard && <span className="dim tiny"> · view card</span>}
              </div>
              <div className="away">{win >= 0 ? `🏆 ${ordinal(win)} to bingo · ${score} pts` : `${score} pts`}</div>
            </div>
          )
        })}
      </div>

      {snaps.length > 0 && (
        <>
          <div className="dim tiny" style={{ margin: '22px 0 8px' }}>📸 The night, {snaps.length} {snaps.length === 1 ? 'snap' : 'snaps'}</div>
          <div className="snap-album">
            {snaps.map((x) => (
              <button className="snap-cell" key={x.id} onClick={() => setLightbox(x)}
                aria-label={`Photo by ${x.name || 'someone'}${x.trope_text ? `: ${x.trope_text}` : ''}`}>
                <img src={x.url} alt="" loading="lazy" />
                <span className="snap-cell__who">{x.name || 'Someone'}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="spacer" />
      <div className="toast">🍿 Thanks for playing. See you at the next watch party.</div>

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <img src={lightbox.url} alt="" onClick={(e) => e.stopPropagation()} />
          <div className="lightbox__cap" onClick={(e) => e.stopPropagation()}>
            {lightbox.trope_text && <b>{lightbox.trope_text}</b>}
            <span className="dim"> · {lightbox.name || 'Someone'}</span>
          </div>
          <button className="lightbox__close" onClick={() => setLightbox(null)} aria-label="Close">✕</button>
        </div>
      )}
    </div>
  )
}
