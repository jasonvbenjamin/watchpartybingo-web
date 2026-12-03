// A trope's picture: its 3D art when the pack has it (TropeArt), else its emoji.
// `haloed` adds the soft white glow iOS puts behind art on a lit square, so red
// cocoa still reads on a red square.

import { useState } from 'react'
import { tropeArtUrl } from '../lib/art'

export default function TropeIcon({ trope, styleId, className = '', haloed = false }) {
  const url = tropeArtUrl(styleId, trope?.text)
  const [failed, setFailed] = useState(false)
  if (url && !failed) {
    return (
      <img className={`trope-icon trope-icon--art${haloed ? ' is-haloed' : ''} ${className}`} src={url} alt=""
        draggable="false" decoding="async" onError={() => setFailed(true)} />
    )
  }
  if (!trope?.emoji) return null
  return <span className={`trope-icon trope-icon--emoji ${className}`}>{trope.emoji}</span>
}
