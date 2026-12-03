// Turn a game's GenreThemePayload into CSS the web board can wear, so a web
// player sits in the same lit room the host picked on iOS.
//
// Broadcast night: the board room takes the pack's hue, pulled down to the
// same depth for every pack (iOS PaperStyle.stageRoom: brightness 0.17,
// saturation capped), so no deck is muddier than another. Squares are a
// brighter cut of the same hue with white text; a lit square wears the pack's
// own dab colour with whichever text reads on it.

const HOUSE_HUE = '#4A3BD6'      // the house room: indigo, lit gold
const HOUSE_LIT = '#FFC83D'
const LEGACY_PURPLE = '#C44DFF'  // old Magic Maker placeholder, not a real choice

const isHex = (s) => typeof s === 'string' && /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.test(s.trim())

function hexToRgb(hex) {
  let h = hex.trim().slice(1)
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255)
}
function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')
}
function rgbToHsv([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  let h = 0
  if (d) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60; if (h < 0) h += 360
  }
  return [h, max ? d / max : 0, max]
}
function hsvToRgb([h, s, v]) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [r + m, g + m, b + m]
}
/** Same idea as iOS RGBA.atBrightness: keep the hue, set the depth. */
function atBrightness(hex, v, maxSat) {
  const [h, s] = rgbToHsv(hexToRgb(hex))
  return rgbToHex(hsvToRgb([h, Math.min(s, maxSat), v]))
}
function luminance(hex) {
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const [r, g, b] = hexToRgb(hex).map(lin)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** Dark ink on light fills, white on dark ones (WCAG contrast pick). */
function contrastText(hex) {
  const L = luminance(hex)
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#1A1405' : '#FFFFFF'
}

/** The pack's hue: the lead colour of its backdrop (packs list their main
 *  hue first, e.g. basketball's navy before its orange glow). Near-grey
 *  colours have no hue to give, so skip them; all grey means the house room. */
function packHue(theme) {
  const colors = (theme?.backgroundGradient?.colors || []).filter(isHex)
  const chromatic = colors.find((c) => { const [, s, v] = rgbToHsv(hexToRgb(c)); return s * v >= 0.04 })
  return chromatic || HOUSE_HUE
}

/** CSS custom properties for the game surface. */
export function themeVars(theme) {
  const hue = theme ? packHue(theme) : HOUSE_HUE
  const room = atBrightness(hue, 0.17, 0.75)
  const tile = atBrightness(hue, 0.34, 0.62)
  const roomLift = atBrightness(hue, 0.26, 0.66)

  let lit = theme?.markedSquareColor
  if (!lit || (isHex(lit) && lit.toUpperCase() === LEGACY_PURPLE)) lit = isHex(theme?.accentPrimary) ? theme.accentPrimary : HOUSE_LIT
  if (!theme) lit = HOUSE_LIT
  const litText = isHex(lit) ? contrastText(lit) : '#FFFFFF'

  return {
    '--room': room,
    '--bg-game': `radial-gradient(120% 60% at 50% 0%, ${roomLift} 0%, ${room} 62%)`,
    '--tile': tile,
    '--marked': lit,
    '--lit-text': litText,
  }
}
