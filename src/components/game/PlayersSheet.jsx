// The live leaderboard. Tap a player to peek at their card.
import { Sheet } from '../Sheet'
import { squaresAway } from '../../lib/bingo'
import { compareStandings, ordinal, ptsLabel } from '../../lib/game'
import { useSafety, SafetyButton, useSafetyContextMenu } from '../safety/Safety'

export default function PlayersSheet({ players, pattern, uid, myMarked, hostId, winners, onClose, onViewPlayer }) {
  const key = (s) => (s || '').toLowerCase()
  const { displayName } = useSafety()
  const rowMenu = useSafetyContextMenu()
  const winRank = (id) => winners.findIndex((w) => key(w.user_id) === key(id))
  const awayOf = (p) => squaresAway(key(p.user_id) === key(uid) ? [...myMarked] : (p.marked || []), pattern)
  // A row is peekable when SOME 25-cell card exists for that player.
  const peekable = (p, win) =>
    (Array.isArray(winners[win]?.card) && winners[win].card.length === 25) ||
    (Array.isArray(p.card) && p.card.length === 25) ||
    key(p.user_id) === key(uid)
  const rows = players.map((p) => ({ p, away: awayOf(p), win: winRank(p.user_id), score: p.score ?? 0 }))
    .sort(compareStandings)
  return (
    <Sheet onClose={onClose} title={`Leaderboard (${players.length})`}>
      <div className="dim tiny" style={{ marginBottom: 12 }}>First to bingo wins · then points · tap a player to see their card</div>
      <div className="winner-list">
        {rows.map(({ p, away, win, score }, idx) => {
          const canPeek = !!onViewPlayer && peekable(p, win)
          return (
            <div className="winner-row" key={p.id || p.user_id}
              style={canPeek ? { cursor: 'pointer' } : undefined}
              role={canPeek ? 'button' : undefined} tabIndex={canPeek ? 0 : undefined}
              onKeyDown={canPeek ? (e) => { if (e.key === 'Enter') onViewPlayer(p) } : undefined}
              onClick={canPeek ? () => onViewPlayer(p) : undefined}
              {...rowMenu(p.user_id, p.name)}>
              <div className="rank">{win >= 0 ? '🏆' : idx + 1}</div>
              <div className="avatar">{(displayName(p.user_id, p.name) || '?')[0].toUpperCase()}</div>
              <div className="grow">
                {displayName(p.user_id, p.name)}
                {key(p.user_id) === key(uid) && <span className="dim"> (you)</span>}
                {key(p.user_id) === key(hostId) && <span className="tag-host" style={{ marginLeft: 8 }}>HOST</span>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="away">{win >= 0 ? ordinal(win) : ptsLabel(score)}</div>
                {win < 0 && <div className="dim" style={{ fontSize: 11 }}>{away === 0 ? 'BINGO' : `${away} away`}</div>}
              </div>
              {canPeek && <div className="dim" style={{ fontSize: 14, marginLeft: 6 }}>›</div>}
              <SafetyButton userId={p.user_id} name={p.name} />
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}
