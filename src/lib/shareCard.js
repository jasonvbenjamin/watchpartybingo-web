// The shareable winning card (iOS WinShareCard): masthead, the board with its
// dabs and the winning line ringed in gold, and the recap underneath. Drawn to a
// canvas at 2x and handed to the share sheet, or downloaded where there is none.

import { tropeArtUrl } from './art'
import { patternOf } from './engine'
import { displayText } from '../components/Tile'

const W = 390
const PAD = 20
const DISPLAY = 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, sans-serif'
const BODY = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
const RED = '#F0412F'

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null)
    const img = new Image()
    const t = setTimeout(() => resolve(null), 2500)
    img.onload = () => { clearTimeout(t); resolve(img) }
    img.onerror = () => { clearTimeout(t); resolve(null) }
    img.src = url
  })
}

/** Greedy word wrap into at most `max` lines, shrinking the font until it fits. */
function fitLines(ctx, text, width, startSize, minSize, maxLines) {
  for (let size = startSize; size >= minSize; size -= 0.5) {
    ctx.font = `800 ${size}px ${DISPLAY}`
    const words = text.split(/\s+/)
    if (words.some((w) => ctx.measureText(w).width > width)) continue
    const lines = []
    let line = ''
    for (const w of words) {
      const next = line ? `${line} ${w}` : w
      if (ctx.measureText(next).width <= width) line = next
      else { lines.push(line); line = w }
    }
    if (line) lines.push(line)
    if (lines.length <= maxLines) return { lines, size }
  }
  ctx.font = `800 ${minSize}px ${DISPLAY}`
  return { lines: [text], size: minSize }
}

/**
 * @param {object} o
 * @param {number[]} o.card  @param {object[]} o.tropes  @param {Set<number>} o.marked
 * @param {Object<number,number>} o.taps  @param {Set<number>} o.winning
 * @param {string} o.genreName  @param {string} o.pattern  @param {object} o.stats
 * @param {object} o.theme  a lib/theme gameTheme
 * @returns {Promise<Blob|null>}
 */
export async function renderShareCard({ card, tropes, marked, taps = {}, winning = new Set(), genreName, pattern, stats, theme }) {
  const scale = Math.max(2, Math.min(3, window.devicePixelRatio || 2))
  const boardW = W - PAD * 2
  const inner = boardW - 16
  const gap = 5
  const cell = (inner - gap * 4) / 5
  const boardH = 8 + 30 + 8 + cell * 5 + gap * 4 + 8
  const headerH = 15 + 6 + 36 + 6 + 20
  const recapH = 42
  const H = PAD + headerH + 14 + boardH + 16 + recapH + 14 + 16 + PAD

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * scale)
  canvas.height = Math.round(H * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.scale(scale, scale)

  // Stage canvas: the room, lit from above by the tile hue.
  ctx.fillStyle = theme.room
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, -40, 10, W / 2, -40, H * 0.75)
  glow.addColorStop(0, `${theme.tile}EE`)
  glow.addColorStop(1, `${theme.tile}00`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Masthead.
  let y = PAD
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(255,246,224,0.7)'
  ctx.font = `800 15px ${DISPLAY}`
  ctx.fillText('Watch Party Bingo', PAD, y)
  y += 21
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.font = `900 36px ${DISPLAY}`
  ctx.fillText('BINGO', PAD + 3, y + 3)
  ctx.fillStyle = RED
  ctx.fillText('BINGO', PAD, y)
  y += 42
  ctx.fillStyle = '#FFF6E0'
  ctx.font = `700 15px ${BODY}`
  let name = genreName || 'Watch Party'
  while (ctx.measureText(name).width > W - PAD * 2 && name.length > 4) name = `${name.slice(0, -2)}…`
  ctx.fillText(name, PAD, y)
  y += 20 + 14

  // Board plate.
  const bx = PAD
  const by = y
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.35)'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 8
  rr(ctx, bx, by, boardW, boardH, 18)
  ctx.fillStyle = theme.room
  ctx.fill()
  ctx.restore()
  rr(ctx, bx + 0.5, by + 0.5, boardW - 1, boardH - 1, 18)
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'
  ctx.lineWidth = 1
  ctx.stroke()

  // B I N G O.
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `900 24px ${DISPLAY}`
  'BINGO'.split('').forEach((l, c) => {
    const cx = bx + 8 + c * (cell + gap) + cell / 2
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillText(l, cx + 1, by + 8 + 16 + 1.5)
    ctx.fillStyle = theme.lit
    ctx.fillText(l, cx, by + 8 + 16)
  })

  // Trope art for the squares that have it.
  const arts = await Promise.all(card.map((tIdx) => (tIdx >= 0 ? loadImage(tropeArtUrl(theme.styleId, tropes[tIdx]?.text)) : null)))

  const gy = by + 8 + 30 + 8
  card.forEach((tIdx, i) => {
    const r = Math.floor(i / 5)
    const c = i % 5
    const x = bx + 8 + c * (cell + gap)
    const ty = gy + r * (cell + gap)
    const free = tIdx === -1
    const lit = free || marked.has(i)
    const lip = free ? 'rgba(0,0,0,0.35)' : lit ? theme.litEdge : theme.tileEdge
    const face = free ? theme.gold : lit ? theme.lit : theme.tile
    const ink = free ? theme.goldText : lit ? theme.litText : theme.tileText
    rr(ctx, x, ty, cell, cell, 10)
    ctx.fillStyle = lip
    ctx.fill()
    const faceH = cell - (lit ? 2.5 : 4)
    rr(ctx, x, ty, cell, faceH, 10)
    ctx.fillStyle = face
    ctx.fill()
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    if (free) {
      ctx.font = `800 15px ${DISPLAY}`
      ctx.fillText('★', x + cell / 2, ty + faceH / 2 - 8)
      ctx.font = `800 14px ${DISPLAY}`
      ctx.fillText('FREE', x + cell / 2, ty + faceH / 2 + 8)
    } else {
      const trope = tropes[tIdx]
      const art = arts[i]
      const iconH = 20
      if (art) {
        if (lit) { ctx.save(); ctx.shadowColor = 'rgba(255,255,255,0.75)'; ctx.shadowBlur = 4 }
        ctx.drawImage(art, x + cell / 2 - iconH / 2, ty + 5, iconH, iconH)
        if (lit) ctx.restore()
      } else if (trope?.emoji) {
        ctx.font = `17px ${BODY}`
        ctx.fillText(trope.emoji, x + cell / 2, ty + 5 + iconH / 2)
      }
      const { lines, size } = fitLines(ctx, displayText(trope?.text || ''), cell - 6, 9.5, 6.5, 3)
      ctx.font = `800 ${size}px ${DISPLAY}`
      const lh = size * 1.12
      const top = ty + 5 + iconH + 2 + (faceH - 5 - iconH - 2 - lines.length * lh) / 2 + lh / 2
      lines.forEach((ln, k) => ctx.fillText(ln, x + cell / 2, top + k * lh))
      const n = taps[i] || 0
      if (n > 1) {
        ctx.font = `800 9px ${DISPLAY}`
        const label = `${n}×`
        const bw = ctx.measureText(label).width + 8
        rr(ctx, x + cell - bw + 3, ty - 3, bw, 13, 6.5)
        ctx.fillStyle = theme.gold
        ctx.fill()
        ctx.fillStyle = theme.goldText
        ctx.fillText(label, x + cell - bw / 2 + 3, ty + 3.5)
      }
    }
    if (winning.has(i)) {
      rr(ctx, x - 1, ty - 1, cell + 2, cell + 2, 11)
      ctx.strokeStyle = '#FFC83D'
      ctx.lineWidth = 2.5
      ctx.stroke()
    }
  })

  // Recap.
  y = by + boardH + 16
  const cols = [[`${stats.totalMarked}`, 'marked'], [`${stats.extraTaps}`, 'extra dabs'], [`${stats.points}`, stats.points === 1 ? 'point' : 'points'], [patternOf(pattern).name, 'pattern']]
  const colW = (W - PAD * 2) / cols.length
  cols.forEach(([v, l], k) => {
    const cx = PAD + colW * k + colW / 2
    ctx.fillStyle = '#FFF6E0'
    let s = 18
    ctx.font = `800 ${s}px ${DISPLAY}`
    while (ctx.measureText(v).width > colW - 6 && s > 11) { s -= 1; ctx.font = `800 ${s}px ${DISPLAY}` }
    ctx.fillText(v, cx, y + 10)
    ctx.fillStyle = 'rgba(255,246,224,0.7)'
    ctx.font = `600 11px ${BODY}`
    ctx.fillText(l, cx, y + 30)
  })
  y += recapH + 14
  ctx.fillStyle = 'rgba(255,246,224,0.7)'
  ctx.font = `600 12px ${BODY}`
  ctx.fillText('Play along at watchpartybingo.com', W / 2, y + 6)

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'))
}

/** Share a file with the system sheet when the browser can; download it otherwise. */
export async function shareOrDownload(blob, filename, { title, text } = {}) {
  if (!blob) return 'failed'
  const file = typeof File !== 'undefined' ? new File([blob], filename, { type: blob.type || 'image/png' }) : null
  try {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title, text })
      return 'shared'
    }
  } catch (e) {
    if (e?.name === 'AbortError') return 'cancelled'
  }
  downloadBlob(blob, filename)
  return 'downloaded'
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** A data: URL to a Blob (for saving a snap). */
export async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl)
  return res.blob()
}

/** Downscale a picked photo to a light JPEG data URL (UIImage.snapJPEG: 1280px, 0.7). */
export function snapToDataUrl(file, maxDimension = 1280, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const longest = Math.max(img.naturalWidth, img.naturalHeight) || 1
      const s = longest > maxDimension ? maxDimension / longest : 1
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(img.naturalWidth * s))
      c.height = Math.max(1, Math.round(img.naturalHeight * s))
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable image')) }
    img.src = url
  })
}
