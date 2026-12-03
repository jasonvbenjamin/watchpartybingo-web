// Pick an emoji for a card or a prompt (iOS EmojiPickerSheet): a grid of
// party favourites, plus a field to type or paste any emoji.
import { useState } from 'react'
import { Sheet } from '../Sheet'
import { isSingleEmoji } from '../../lib/customCards'

const EMOJIS = [
  '🎬', '🍿', '📺', '✨', '🎯', '⭐', '🎉', '🔥', '💡', '🎭', '🎪', '🃏',
  '😂', '😭', '😱', '🙄', '😍', '🥹', '🤯', '😬', '🫢', '👀', '💋', '💔',
  '❤️', '💕', '🌹', '💍', '👑', '🥂', '🍷', '🍕', '🎂', '🍪', '☕', '🍺',
  '🏈', '🏀', '⚾', '⚽', '🏆', '🥇', '🚨', '📣', '🎤', '🎵', '🎸', '💃',
  '🐶', '🐱', '🦄', '🐉', '👻', '🎃', '🎄', '🎅', '❄️', '☃️', '🌴', '☀️',
  '🚗', '✈️', '🏠', '🏰', '📱', '💸', '🔪', '🔍', '🕵️', '🚔', '🏥', '🧪',
]

export default function EmojiPickerSheet({ title = 'Pick an emoji', onPick, onClose }) {
  const [typed, setTyped] = useState('')
  const ok = isSingleEmoji(typed)
  const pick = (e) => { onPick(e); onClose() }
  return (
    <Sheet onClose={onClose} title={title} className="emoji-sheet">
      <div className="emoji-grid">
        {EMOJIS.map((e) => (
          <button key={e} type="button" className="emoji-grid__btn" onClick={() => pick(e)} aria-label={e}>{e}</button>
        ))}
      </div>
      <form className="emoji-type" onSubmit={(ev) => { ev.preventDefault(); if (ok) pick(typed.trim()) }}>
        <input className="field emoji-type__field" value={typed} onChange={(e) => setTyped(e.target.value)}
          placeholder="Or type any emoji" aria-label="Type any emoji" maxLength={16} />
        <button type="submit" className="btn2 btn2--secondary btn2--md" disabled={!ok}>Use it</button>
      </form>
    </Sheet>
  )
}
