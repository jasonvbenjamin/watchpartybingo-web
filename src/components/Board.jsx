// The 5x5 board, ported from iOS DesignSystem/Components/BingoBoardView.swift.
// One layout for the live game, the pack preview and the winner's card.
//
// B-I-N-G-O is lit over the columns in the pack's colour, like a game-show
// sign; the board sits on the room colour with a soft top bevel. Wrap it in a
// <ThemedRoom> (or any element carrying themeStyle()) to paint it in a pack.

import Tile from './Tile'
import { FREE_INDEX } from '../lib/bingo'

const LETTERS = ['B', 'I', 'N', 'G', 'O']

/**
 * @param {object} props
 * @param {number[]} props.card            25 trope indices; FREE centre is -1
 * @param {object[]} props.tropes          the game's trope list
 * @param {Set<number>|number[]} props.marked   marked cell indices (FREE implied)
 * @param {Object<number,number>} [props.taps]  dab counts per cell index
 * @param {Set<number>} [props.winning]    cells in the winning line (gold ring)
 * @param {Set<number>} [props.targets]    cells that would finish your bingo (or, in the second wave, a bonus line)
 * @param {Set<number>} [props.finale]     finale squares (bonus points): a gold ribbon
 * @param {Object<number,string>} [props.winks] cell → friend's name
 * @param {string} [props.styleId]         pack id for trope art
 * @param {(i:number)=>void} [props.onTap] omit for a read-only board
 * @param {boolean} [props.masthead]       show B-I-N-G-O (default true)
 * @param {boolean} [props.animate]        dab pop + sparks (default true)
 * @param {boolean} [props.glow]           gold "one away" ring around the board
 * @param {'full'|'compact'} [props.size]
 */
export default function Board({
  card = [], tropes = [], marked, taps = {}, winning, targets, finale, winks = {}, styleId,
  onTap, masthead = true, animate = true, glow = false, size = 'full', className = '',
}) {
  const markedSet = marked instanceof Set ? marked : new Set(marked || [])
  return (
    <div className={`board${size === 'compact' ? ' board--compact' : ''}${glow ? ' board--glow' : ''} ${className}`}>
      {masthead && (
        <div className="board__masthead" aria-hidden="true">
          {LETTERS.map((l) => <span key={l}>{l}</span>)}
        </div>
      )}
      <div className="board__grid" role="group" aria-label="Bingo card">
        {card.map((tIdx, i) => {
          const free = i === FREE_INDEX || tIdx === -1
          const trope = !free && tIdx >= 0 && tIdx < tropes.length ? tropes[tIdx] : null
          return (
            <Tile key={i} trope={trope} free={free} marked={free || markedSet.has(i)}
              tapCount={free ? 0 : (taps[i] || 0)} winning={!!winning?.has?.(i)} target={!!targets?.has?.(i)}
              finale={!free && !!finale?.has?.(i)}
              wink={winks[i]} styleId={styleId} animate={animate}
              onClick={onTap && !free ? () => onTap(i) : undefined} />
          )
        })}
      </div>
    </div>
  )
}
