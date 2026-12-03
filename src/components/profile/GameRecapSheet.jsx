// One recap for every finished game on the Profile timeline (iOS
// GameRecapSheet): solo rounds and watch parties. Read-only.

import { Sheet } from '../Sheet'
import { prettyPattern } from '../../lib/game'
import { displayNameFor } from '../../lib/safety'
import { ShowThumb } from './PlayItAgainSheet'
import '../../styles/profile.css'

const when = (ms) => (ms ? new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '')
const dash = (n) => (n == null ? '-' : String(n))

/** Oxford-comma list: "A", "A and B", "A, B, and C". */
const listOf = (names) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`)

export default function GameRecapSheet({ recap, onClose }) {
  const { kind, game } = recap
  const solo = kind === 'solo'
  const title = solo ? (game.title || 'Solo round') : (game.title || `${prettyPattern(game.pattern)} Night`)
  const badge = solo ? 'Solo round'
    : game.players > 0 ? `Watch party · ${game.players === 1 ? '1 player' : `${game.players} players`}` : 'Watch party'
  const winners = !solo && !game.won ? (game.winners || []).map((w) => displayNameFor(w.id, w.name)).filter(Boolean) : []

  return (
    <Sheet onClose={onClose} className="recap-sheet" title={undefined}>
      <div className="recap__head">
        {solo ? <div className="recap__emoji" aria-hidden="true">{game.emoji || '🎬'}</div>
          : <ShowThumb show={{ artworkUrl: game.showRef?.artworkUrl, packSlug: game.packSlug }} size={64} />}
        <h2 className="recap__title">{title}</h2>
        <span className="recap__badge">{badge}</span>
      </div>
      <div className={`recap__result${game.won ? ' is-win' : ''}`}>{game.won ? '🏆 Bingo' : 'Played it out'}</div>
      <div className="stat-tiles">
        <StatTile value={dash(game.marked)} label="Marked" icon="✓" />
        <StatTile value={dash(solo ? game.photos ?? 0 : game.photos)} label="Snaps" icon="📸" />
        <StatTile value={dash(game.extraTaps)} label="Extra Dabs" icon="👆" />
        <StatTile value={dash(game.score ?? 0)} label="Points" icon="⭐" />
      </div>
      {winners.length > 0 && <div className="recap__winners">🏆 Won by {listOf(winners)}</div>}
      <div className="recap__meta">{[prettyPattern(game.pattern), when(game.playedAt)].filter(Boolean).join(' · ')}</div>
      <button type="button" className="btn2 btn2--block" onClick={onClose}>Done</button>
    </Sheet>
  )
}

export function StatTile({ value, label, icon }) {
  return (
    <div className="stat-tile">
      <span className="stat-tile__icon" aria-hidden="true">{icon}</span>
      <span className="stat-tile__value">{value}</span>
      <span className="stat-tile__label">{label}</span>
    </div>
  )
}
