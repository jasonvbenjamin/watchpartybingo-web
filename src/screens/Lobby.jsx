// Waiting for the host: the code, invite, the draft row, and who's here.
import { prettyPattern } from '../lib/game'

export default function Lobby({ s }) {
  const { game, players, pattern, share, canDraft, draftWant = [], draftAvoid = [] } = s
  const hasDraft = draftWant.length > 0 || draftAvoid.length > 0
  return (
    <div className="wrap">
      <div className="code-card">
        <div className="dim tiny">Game code</div>
        <div className="code-big">{game?.code}</div>
        <button className="btn btn-brand" onClick={share}>Invite friends</button>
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
      <div style={{ height: 16 }} />
      <div className="dim tiny" style={{ marginBottom: 8 }}>Win pattern: {prettyPattern(pattern)} · {players.length} in the room</div>
      <div className="roster">
        {players.map((p) => (
          <div className="roster-row" key={p.id}>
            <div className="avatar">{(p.name || '?')[0].toUpperCase()}</div>
            <div className="grow">{p.name}</div>
          </div>
        ))}
      </div>
      <div className="spacer" />
      <div className="toast">⏳ Waiting for the host to start… get comfy.</div>
    </div>
  )
}
