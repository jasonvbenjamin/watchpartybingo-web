// /join/:code (and /join, /preview): the live guest flow.
//
// One session object drives every beat: the name gate, then the lobby, the
// board, and the wrap-up. The URL stays /join/CODE the whole night, so a reload
// lands back on the name gate with the code filled in (rejoin restores the board).

import { useParams, useSearchParams, useLocation } from '../router'
import { useGameSession, readLastGame } from '../game/useGameSession'
import Join from './Join'
import GameRoom from './GameRoom'

export default function JoinRoute({ preview = false }) {
  const { code: pathCode = '' } = useParams()
  const [params] = useSearchParams()
  const initialCode = (params.get('code') || pathCode).trim().toUpperCase()
  // One session per room: "Run it back" and "Jump in" move from /join/OLD to
  // /join/NEW on the same route, and the old room's state and channel must go.
  return <JoinSession key={initialCode} initialCode={initialCode} preview={preview} />
}

function JoinSession({ initialCode, preview }) {
  const { state } = useLocation()
  // Hosts skip the name gate: arriving from setup, or reloading their own room.
  // So do players hopping into the next round with the name they already had.
  const last = readLastGame()
  const autoJoin = !preview && (!!state?.autoJoin || (!!last?.host && last.code === initialCode))
  const s = useGameSession({ initialCode, preview, autoJoin })
  if (s.phase === 'name') {
    // A host walking back in: hold the gate back until the rejoin answers.
    if (autoJoin && !s.error && s.name.trim()) return <Join s={s} entering={state?.jumpIn ? 'jump' : 'host'} />
    return <Join s={s} />
  }
  if (!s.game) return null
  return <GameRoom s={s} />
}
