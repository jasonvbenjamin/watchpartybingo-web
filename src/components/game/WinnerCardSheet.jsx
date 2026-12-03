// A player's full card, centre screen. Winners get the trophy treatment (their
// {card, marked} snapshot frozen at the win, gold ring); anyone else shows their
// live card and progress. Same Board as the live game, so it keeps its shape.

import { Modal } from '../Sheet'
import Board from '../Board'
import { useSafety } from '../safety/Safety'

export default function WinnerCardSheet({ winner, tropes, styleId, onClose }) {
  const isWin = !winner.emoji || winner.emoji === '🏆'
  const { displayName } = useSafety()
  const name = displayName(winner.user_id, winner.name)
  return (
    <Modal onClose={onClose} label={`${name}'s card`}>
      <div style={{ textAlign: 'center', fontSize: 40, lineHeight: '44px' }}>{winner.emoji || '🏆'}</div>
      <h2 style={{ textAlign: 'center', margin: '6px 0 0', fontSize: 26, fontWeight: 800 }}>{name}</h2>
      <div className="dim" style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, margin: '2px 0 14px' }}>
        {winner.subtitle || "got BINGO. Here's the winning card."}
      </div>
      <Board card={winner.card || []} tropes={tropes} marked={winner.marked || []} styleId={styleId}
        size="compact" animate={false} masthead={false} className={isWin ? 'board--win-ring' : ''} />
    </Modal>
  )
}
