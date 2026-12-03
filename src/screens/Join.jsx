// The name gate: code + player name, then Join.
import SiteFooter from '../components/SiteFooter'
import ThemedRoom from '../components/ThemedRoom'
import { Link } from '../router'
import { paths } from '../routes'

export default function Join({ s, entering = false }) {
  const { code, setCode, name, setName, busy, error, handleJoin } = s
  if (entering) {
    // The host's own room: no gate, just a beat while the seat comes back.
    return (
      <ThemedRoom className="screen">
        <div className="wrap"><div className="center">
          <p className="brand-text">Watch Party Bingo</p>
          <h1>Opening your room</h1>
          <p className="dim">Room {code}. One sec.</p>
        </div></div>
      </ThemedRoom>
    )
  }
  return (
    <ThemedRoom className="screen">
      <div className="wrap"><div className="center">
        <Link to={paths.home()} className="brand-text">Watch Party Bingo</Link>
        <h1>Join the game</h1>
        <p className="dim">Pop in the code your host shared, then pick a name. Make it fun.</p>
        <form className="center-form" onSubmit={(e) => { e.preventDefault(); handleJoin() }}>
          <input className="field code-field" placeholder="CODE" value={code} maxLength={12} aria-label="Game code"
            onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" />
          <input className="field" placeholder="Your player name" value={name} maxLength={24} aria-label="Your player name"
            onChange={(e) => setName(e.target.value)} />
          {error && <div className="error" role="alert">{error}</div>}
          <button className="btn btn-join" type="submit" disabled={busy || !code.trim() || !name.trim()}>
            {busy ? 'Joining…' : 'Join game'}
          </button>
        </form>
      </div></div>
      <SiteFooter />
    </ThemedRoom>
  )
}
