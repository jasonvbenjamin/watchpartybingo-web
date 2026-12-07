// One tile of Tonight's guide: the pack's 3D art lit on its own room colour,
// the name and size underneath, and a small on-air play badge. The whole tile
// is the tap target (it opens the pack, where Host and Play solo live).

import { Link } from '../router'
import { PackIcon } from './PackIcon'
import { resolveStyle, stageOf } from '../lib/theme'
import { paths } from '../routes'

export default function PackTile({ genre, to = paths.pack(genre.slug) }) {
  const st = stageOf(resolveStyle(genre || {}))
  const stage = {
    '--tile-glow': st.thumbGlow,
    '--tile-room': st.stageRoom,
    '--tile-card': st.stageCard,
  }
  return (
    <Link to={to} className="pack-tile" style={stage} aria-label={`${genre.name}, ${genre.tropeCount} tropes`}>
      <span className="pack-tile__stage" aria-hidden="true">
        <PackIcon genre={genre} size={96} className="pack-tile__art" />
      </span>
      <span className="pack-tile__text">
        <span className="pack-tile__name">{genre.name}</span>
        <span className="pack-tile__meta">{genre.tropeCount} tropes</span>
      </span>
      <span className="pack-tile__play" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="12" height="12"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
      </span>
    </Link>
  )
}

export function MakeTile({ to, sub }) {
  return (
    <Link to={to} className="pack-tile pack-tile--make" aria-label="Make your own pack">
      <span className="pack-tile__stage" aria-hidden="true">
        <span className="pack-tile__plus">
          <svg viewBox="0 0 24 24" width="30" height="30">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </svg>
        </span>
      </span>
      <span className="pack-tile__text">
        <span className="pack-tile__name">Make your own</span>
        <span className="pack-tile__meta">{sub}</span>
      </span>
    </Link>
  )
}
