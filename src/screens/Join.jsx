// The name gate. With the code already in the link (/join/CODE, or typed on
// Home), the code shows as a locked room chip and the gate only asks for a
// name; "Change" opens the code box again. With no code, it asks for both.
import SiteFooter from '../components/SiteFooter'
import ThemedRoom from '../components/ThemedRoom'
import { Link } from '../router'
import { paths } from '../routes'
import { useState } from 'react'
import { ContentFilter } from '../lib/safety'
import { TermsNote } from '../components/safety/Safety'

export default function Join({ s, entering = false }) {
  const { code, setCode, name, setName, busy, error, handleJoin } = s
  /// The name other players will read: friendly, and 24 characters at most.
  const [nameIssue, setNameIssue] = useState('')
  /// The code came with the link: don't ask for it twice.
  const [codeLocked, setCodeLocked] = useState(() => !!code?.trim())
  const submit = () => {
    if (!ContentFilter.isClean(name)) { setNameIssue(ContentFilter.nameMessage); return }
    setNameIssue('')
    handleJoin()
  }
  if (entering) {
    // The host's own room: no gate, just a beat while the seat comes back.
    return (
      <ThemedRoom className="screen">
        <div className="wrap"><div className="center">
          <p className="brand-text">Watch Party Bingo</p>
          <h1>{entering === 'jump' ? 'Jumping in' : 'Opening your room'}</h1>
          <p className="dim">Room {code}. One sec.</p>
        </div></div>
      </ThemedRoom>
    )
  }
  return (
    <ThemedRoom className="screen">
      <div className="wrap"><div className="center">
        <Link to={paths.home()} className="brand-text">Watch Party Bingo</Link>
        <h1>{codeLocked ? "What should we call you?" : 'Join the game'}</h1>
        <p className="dim">{codeLocked
          ? 'Pick a name the room will see. Make it fun.'
          : 'Pop in the code your host shared, then pick a name. Make it fun.'}</p>
        <form className="center-form" onSubmit={(e) => { e.preventDefault(); submit() }}>
          {codeLocked ? (
            <div className="room-chip">
              <span className="room-chip__label">Room</span>
              <span className="room-chip__code">{code}</span>
              <button type="button" className="room-chip__change" onClick={() => setCodeLocked(false)}>Change</button>
            </div>
          ) : (
            <input className="field code-field" placeholder="CODE" value={code} maxLength={12} aria-label="Game code"
              onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" />
          )}
          <input className="field" placeholder="Your player name" value={name} autoFocus={codeLocked} enterKeyHint="go" maxLength={ContentFilter.nameLimit} aria-label="Your player name"
            aria-invalid={!!nameIssue}
            onChange={(e) => { setName(ContentFilter.limit(e.target.value, ContentFilter.nameLimit)); setNameIssue('') }} />
          {(nameIssue || error) && <div className="error" role="alert">{nameIssue || error}</div>}
          <button className="btn btn-join" type="submit" disabled={busy || !code.trim() || !name.trim()}>
            {busy ? 'Joining…' : 'Join game'}
          </button>
          <TermsNote />
        </form>
      </div></div>
      <SiteFooter />
    </ThemedRoom>
  )
}
