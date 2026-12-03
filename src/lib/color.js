// Colour math, ported 1:1 from iOS DesignSystem/ColorHex.swift (struct RGBA).
// Every pack colour on the web is derived with the same arithmetic as the app,
// so a pack's room, tiles and lit squares match the phone to the hex.

export const isHex = (s) => typeof s === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s.trim())

/** Parse "#RGB", "#RRGGBB" or "#RRGGBBAA" into { r, g, b, a } in 0..1. */
export function rgba(hex) {
  let s = String(hex || '').trim()
  if (s.startsWith('#')) s = s.slice(1)
  if (s.length === 3) s = s.split('').map((c) => c + c).join('')
  const v = parseInt(s, 16) || 0
  if (s.length === 8) {
    return { r: ((v >>> 24) & 255) / 255, g: ((v >>> 16) & 255) / 255, b: ((v >>> 8) & 255) / 255, a: (v & 255) / 255 }
  }
  return { r: ((v >> 16) & 255) / 255, g: ((v >> 8) & 255) / 255, b: (v & 255) / 255, a: 1 }
}

/** RGBA.hexString: "#RRGGBB", uppercase, rounded. */
export function toHex({ r, g, b }) {
  const c = (x) => Math.round(Math.min(Math.max(x, 0), 1) * 255).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase()
}

/** RGBA.luminance (the app's perceived-brightness formula, not WCAG). */
export const luminance = (hex) => { const { r, g, b } = rgba(hex); return 0.299 * r + 0.587 * g + 0.114 * b }

/** RGBA.mixed(with:_:): linear blend toward `other` (t = 0 keeps `a`). */
export function mix(a, b, t) {
  const x = rgba(a), y = rgba(b)
  return toHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t })
}

/** RGBA.atBrightness(_:maxSaturation:): same hue, fixed HSV value, capped saturation.
 *  This is what puts every pack on the same stage depth. */
export function atBrightness(hex, v, maxSaturation = 1) {
  const { r, g, b } = rgba(hex)
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0
  if (d > 0) {
    if (mx === r) h = ((g - b) / d) % 6
    else if (mx === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
    if (h < 0) h += 1
  }
  const s = Math.min(mx === 0 ? 0 : d / mx, maxSaturation)
  const i = Math.floor(h * 6) % 6, f = h * 6 - Math.floor(h * 6)
  const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s)
  const [rr, gg, bb] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i]
  return toHex({ r: rr, g: gg, b: bb })
}

/** Color.contrastingText(onHex:): ink on light fills, bone-white on dark ones. */
export function contrastingText(hexes) {
  const list = Array.isArray(hexes) ? hexes : [hexes]
  const lum = list.map(luminance).reduce((s, x) => s + x, 0) / Math.max(1, list.length)
  return lum > 0.6 ? '#1B1714' : '#FBF6EC'
}

/** "#RRGGBB" + alpha (0..1) → "rgba(...)" for CSS. */
export function withAlpha(hex, a) {
  const { r, g, b } = rgba(hex)
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`
}
