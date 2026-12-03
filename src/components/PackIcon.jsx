// A pack's 3D icon, or its emoji when it has none (iOS PackIllustration), and
// the same icon sitting on a small square of the pack's own lit room (PackThumb).

import { useState } from 'react'
import { packArtUrl } from '../lib/art'
import { resolveStyle, stageOf } from '../lib/theme'

export function PackIcon({ genre, size = 56, className = '' }) {
  const url = packArtUrl(genre?.id || genre?.slug)
  const [failed, setFailed] = useState(false)
  return (
    <span className={`pack-icon ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      {url && !failed
        ? <img src={url} alt="" loading="lazy" decoding="async" draggable="false" onError={() => setFailed(true)} />
        : <span className="pack-icon__emoji" style={{ fontSize: size * 0.66 }}>{genre?.emoji}</span>}
    </span>
  )
}

export function PackThumb({ genre, size = 54, className = '' }) {
  const st = stageOf(resolveStyle(genre || {}))
  return (
    <span className={`pack-thumb ${className}`} aria-hidden="true"
      style={{ width: size, height: size, borderRadius: size * 0.24,
        background: `radial-gradient(circle at 50% 20%, ${st.thumbGlow} 0, ${st.stageRoom} ${size * 0.85}px)` }}>
      <PackIcon genre={genre} size={size * 0.82} />
    </span>
  )
}

export default PackIcon
