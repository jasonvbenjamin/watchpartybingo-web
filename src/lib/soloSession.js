// Solo launch config in the URL, and the in-progress board kept across reloads.
//
//   /solo/:slug?pattern=x_pattern&want=1,4&avoid=9&watching=Love%20Actually
//
// `slug` is a pack slug or `custom-<id>`. The live board is kept in localStorage
// `wpb-solo-current` (one slot) so a reload or a locked phone never costs you
// your card. It's cleared when the game ends.

import { paths } from '../routes'

const KEY = 'wpb-solo-current'

export function soloPath(slug, { pattern, want = [], avoid = [], watching, prize } = {}) {
  const p = new URLSearchParams()
  if (pattern && pattern !== 'line') p.set('pattern', pattern)
  if (want.length) p.set('want', [...want].sort((a, b) => a - b).join(','))
  if (avoid.length) p.set('avoid', [...avoid].sort((a, b) => a - b).join(','))
  if (watching?.trim()) p.set('watching', watching.trim())
  if (prize?.trim()) p.set('prize', prize.trim())
  const s = p.toString()
  return s ? `${paths.solo(slug)}?${s}` : paths.solo(slug)
}

const ints = (s) => (s ? s.split(',').map((x) => parseInt(x, 10)).filter((n) => Number.isInteger(n) && n >= 0) : [])

export function readSoloConfig(params) {
  const pattern = params.get('pattern')
  return {
    pattern: ['line', 'four_corners', 'x_pattern', 'blackout'].includes(pattern) ? pattern : 'line',
    want: ints(params.get('want')),
    avoid: ints(params.get('avoid')),
    watching: (params.get('watching') || '').slice(0, 60) || null,
    prize: (params.get('prize') || '').slice(0, 60) || null,
  }
}

export function readCurrent(sig) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    return s && s.sig === sig ? s : null
  } catch { return null }
}

export function writeCurrent(session) {
  try { localStorage.setItem(KEY, JSON.stringify(session)); return }
  catch { /* full: try again without the photos */ }
  try { localStorage.setItem(KEY, JSON.stringify({ ...session, snaps: [] })) } catch { /* ignore */ }
}

export function clearCurrent() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}
