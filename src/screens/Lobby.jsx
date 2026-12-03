// Waiting for the show (iOS Features/Multiplayer/LobbyView.swift): what you're
// in the lobby of, the code and the invite, the draft row, the room summary,
// who's here. The host gets the pinned Start; guests get the waiting note.
import { prettyPattern } from '../lib/game'
import { themeForPayload } from '../lib/theme'
import { PACK_TOKENS } from '../lib/packTokens'
import { ShowHeroCard } from '../components/host/ShowArt'
import Button from '../components/Button'
import '../styles/host.css'
import { useSafety, SafetyButton, useSafetyContextMenu } from '../components/safety/Safety'

export default function Lobby({ s }) {
  const { game, players, pattern, share, canDraft, draftWant = [], draftAvoid = [], isHost } = s
  const hasDraft = draftWant.length > 0 || draftAvoid.length > 0
  const theme = themeForPayload(game?.theme, game?.watching)
  const pack = PACK_TOKENS.find((p) => p.slug === theme.styleId)
  const show = game?.show_ref?.name ? game.show_ref : null
  const prize = isHost ? readPrize(game?.id) : null
  const hostId = (game?.host_id || '').toLowerCase()
  const roster = [...players].sort((a, b) => ((b.user_id || '').toLowerCase() === hostId) - ((a.user_id || '').toLowerCase() === hostId))
  const { displayName } = useSafety()
  const rowMenu = useSafetyContextMenu()

  return (
    <div className="wrap lobby">
      <div className="lobby-toast-slot" aria-live="polite">
        {s.pulses?.length > 0 && <div className="pulse-pill" key={s.pulses[s.pulses.length - 1].id}>{s.pulses[s.pulses.length - 1].msg}</div>}
      </div>
      {show ? (
        <ShowHeroCard show={show} kicker="Watching" title={game.watching || show.name} height={156}
          subtitle={game.watching && game.watching !== show.name ? show.name : undefined} />
      ) : (
        <div className="pack-banner" style={{ background: theme.tile }}>
          <span className="pack-banner__emoji" aria-hidden="true">{pack?.emoji || '📺'}</span>
          <span className="eyebrow">Tonight&apos;s game</span>
          <span className="pack-banner__title">{game?.watching || pack?.name || 'Watch Party Bingo'}</span>
          <span className="pack-banner__sub">
            {!game?.watching || game.watching === pack?.name ? `${prettyPattern(pattern)} to win` : `${pack?.emoji || ''} ${pack?.name || ''} pack`}
          </span>
        </div>
      )}

      <div className="code-card">
        <div className="dim tiny">Game code</div>
        <button type="button" className="code-big code-big--btn" onClick={s.copyLink} aria-label={`Game code ${game?.code}. Copy the invite link`}>
          {game?.code}
        </button>
        <button className="btn btn-brand" onClick={share}>Invite friends</button>
        {isHost && (
          <button type="button" className="text-btn lobby__copy" onClick={s.copyLink}>Copy invite link</button>
        )}
        <div className="dim tiny lobby__note">Friends play right in their browser. No app needed.</div>
      </div>

      {canDraft && (
        <button className={`draft-row${hasDraft ? ' active' : ''}`} onClick={() => s.setDraftOpen(true)}>
          <span className="draft-row__icon">🃏</span>
          <span className="draft-row__text">
            <strong>Make your card yours</strong>
            <span className="dim tiny">
              {hasDraft
                ? `${draftWant.length} picked · ${draftAvoid.length} benched`
                : 'Pick a few squares you want, bench a few you don’t.'}
            </span>
          </span>
          <span className="draft-row__chev">›</span>
        </button>
      )}

      <div className="summary panel-well">
        <div className="summary__row"><span><span aria-hidden="true">✅</span>&nbsp; Win pattern</span><b>{prettyPattern(pattern)}</b></div>
        <div className="summary__row">
          <span><span aria-hidden="true">{game?.is_public ? '🌐' : '🔒'}</span>&nbsp; {game?.is_public ? 'Public game' : 'Private game'}</span>
          <b>{players.length}/{game?.max_players ?? 8} players</b>
        </div>
        {prize && <div className="summary__row"><span><span aria-hidden="true">🏆</span>&nbsp; Prize</span><b>{prize}</b></div>}
      </div>

      <div className="dim tiny lobby__label">Players ({players.length})</div>
      <div className="roster">
        {roster.map((p) => {
          const shown = displayName(p.user_id, p.name)
          return (
            <div className="roster-row" key={p.id || p.user_id} {...rowMenu(p.user_id, p.name)}>
              <div className="avatar">{(shown || '?')[0].toUpperCase()}</div>
              <div className="grow">{shown}</div>
              {(p.user_id || '').toLowerCase() === hostId && <span className="tag-host">HOST</span>}
              <SafetyButton userId={p.user_id} name={p.name} />
            </div>
          )
        })}
      </div>
      <div className="spacer" />
      {isHost ? (
        <div className="host-bar">
          <Button block onClick={s.startGame} disabled={s.hostBusy} icon="▶">{s.hostBusy ? 'Starting…' : 'Start Game'}</Button>
          <p className="dim tiny">
            {players.length > 1
              ? `${players.length} players ready. Start whenever you like.`
              : 'Start now, or wait for friends to join with the code.'}
          </p>
        </div>
      ) : (
        <div className="toast">⏳ Waiting for the host to start… get comfy.</div>
      )}
    </div>
  )
}

function readPrize(gameId) {
  if (!gameId) return null
  try { return localStorage.getItem(`wpb-prize-${gameId}`) } catch { return null }
}
