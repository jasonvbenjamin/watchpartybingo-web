// /join/:code (and /join, /preview): the live guest flow.
//
// One session object drives every beat: the name gate, then the lobby, the
// board, and the wrap-up. The URL stays /join/CODE the whole night, so a reload
// lands back on the name gate with the code filled in (rejoin restores the board).

import { useParams, useSearchParams } from '../router'
import { useGameSession } from '../game/useGameSession'
import Join from './Join'
import GameRoom from './GameRoom'

export default function JoinRoute({ preview = false }) {
  const { code: pathCode = '' } = useParams()
  const [params] = useSearchParams()
  const initialCode = (params.get('code') || pathCode).trim().toUpperCase()
  const s = useGameSession({ initialCode, preview })
  if (s.phase === 'name') return <Join s={s} />
  if (!s.game) return null
  return <GameRoom s={s} />
}
