// Art lookups, mirroring iOS PackArt + TropeArt (GameTheme.swift, TileView.swift).
//
//   packArtUrl('live-football')                     → /art/pack_live_football.png
//   tropeArtUrl('holiday-romance', 'Snow Starts Falling')
//                                                   → /art/trope_holiday_romance_snow_starts_falling.png
//
// Both return null when there's no art, and callers fall back to the emoji.

import { PAPER_STYLES } from './theme'
import { TROPE_ART } from './artManifest'

const BASE = import.meta.env.BASE_URL

/** TropeArt.slug: lowercase ASCII letter/digit runs joined by `_`. */
export function artSlug(s) {
  let out = ''
  let lastUnderscore = false
  for (const ch of String(s || '').toLowerCase()) {
    if (/^[a-z0-9]$/.test(ch)) { out += ch; lastUnderscore = false }
    else if (!lastUnderscore && out) { out += '_'; lastUnderscore = true }
  }
  return out.replace(/_+$/, '')
}

/** PackArt.imageName(for:): only built-in packs have a 3D icon. */
export function packArtUrl(packId) {
  if (!packId || !PAPER_STYLES[packId]) return null
  return `${BASE}art/pack_${packId.replace(/-/g, '_')}.png`
}

/** TropeArt.imageName(styleID:title:): `trope_<slug(pack id)>_<slug(title)>`. */
export function tropeArtUrl(styleId, title) {
  if (!styleId || !title) return null
  const name = `trope_${artSlug(styleId)}_${artSlug(title)}`
  return TROPE_ART.has(name) ? `${BASE}art/${name}.png` : null
}
