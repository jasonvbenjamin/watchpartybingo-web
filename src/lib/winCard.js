// The shareable winning card (iOS WinShareCard): masthead, the board with its
// dabs and the winning line ringed in gold, the recap underneath. Drawn on a
// canvas at 3x so it's crisp in a group chat, then shared as a PNG with the
// system share sheet, or downloaded where there isn't one.
//
//   const blob = await renderWinCard({ card, tropes, marked, pattern, theme, playerName, showName, stats })
//   await shareWinCard(blob, showName)   // 'shared' | 'downloaded' | 'cancelled'

import { FREE_INDEX } from './bingo'
import { prettyPattern, pointsWord } from './game'

const W = 390
const PAD = 20
const GAP = 5
const DISPLAY = 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, sans-serif'
const BODY = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif'

const LINES = [
  [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24],
  [0, 5, 10, 15, 20], [1, 6, 11, 16, 21], [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24],
  [0, 6, 12, 18, 24], [4, 8, 12, 16, 20],
]

/** The cells that make the bingo, for the gold ring. Empty when there's no bingo. */
export function winningCells(marked, pattern) {
  const m = new Set(marked); m.add(FREE_INDEX)
  const all = (cells) => cells.every((c) => m.has(c))
  switch (pattern) {
    case 'four_corners': return all([0, 4, 20, 24]) ? new Set([0, 4, 20, 24]) : new Set()
    case 'x_pattern': { const x = [0, 6, 12, 18, 24, 4, 8, 16, 20]; return all(x) ? new Set(x) : new Set() }
    case 'blackout': return m.size >= 25 ? new Set(Array.from({ length: 25 }, (_, i) => i)) : new Set()
    default: { const hit = LINES.find(all); return hit ? new Set(hit) : new Set() }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Wrap text into at most `max` lines that fit `width`; the last line gets an ellipsis. */
function wrap(ctx, text, width, max) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width || !line) line = next
    else { lines.push(line); line = word }
  }
  if (line) lines.push(line)
  if (lines.length > max) {
    const kept = lines.slice(0, max)
    let last = kept[max - 1]
    while (last.length > 1 && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1)
    kept[max - 1] = `${last}…`
    return kept
  }
  return lines.map((l) => {
    let s = l
    while (s.length > 1 && ctx.measureText(s).width > width) s = s.slice(0, -1)
    return s === l ? l : `${s.slice(0, -1)}…`
  })
}

/**
 * @param {object} o
 * @param {number[]} o.card       25 trope indices
 * @param {object[]} o.tropes
 * @param {Iterable<number>} o.marked
 * @param {string} o.pattern
 * @param {object} o.theme        lib/theme gameTheme() tokens
 * @param {string} [o.playerName]
 * @param {string} o.showName
 * @param {{marked:number, extraTaps:number, points:number}} o.stats
 * @param {{emoji:string, title:string}} [o.award]  your wrap-screen award, drawn under the recap
 * @returns {Promise<Blob>}
 */
export async function renderWinCard({ card, tropes, marked, pattern, theme, playerName, showName, stats, award = null }) {
  const scale = 3
  const boardW = W - PAD * 2
  const cell = (boardW - GAP * 4) / 5
  const headerH = 98
  const mastH = 26
  const boardH = mastH + cell * 5 + GAP * 4
  const awardH = award?.title ? 40 : 0
  const H = PAD + headerH + 12 + boardH + 18 + 44 + awardH + 14 + 18 + PAD

  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = Math.round(H * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  try { await document.fonts?.ready } catch { /* draw with what we have */ }

  // The room, lit from above in the pack's colour (StageCanvas).
  ctx.fillStyle = theme.room
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, -40, 10, W / 2, -40, H * 0.75)
  glow.addColorStop(0, `${theme.tile}ee`)
  glow.addColorStop(1, `${theme.tile}00`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Masthead
  let y = PAD
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(255, 246, 224, 0.7)'
  ctx.font = `800 15px ${DISPLAY}`
  ctx.fillText('Watch Party Bingo', PAD, y)
  ctx.fillStyle = '#F0412F'
  ctx.font = `900 36px ${DISPLAY}`
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3
  ctx.fillText('BINGO', PAD, y + 20)
  ctx.restore()
  ctx.fillStyle = '#FFF6E0'
  ctx.font = `700 15px ${BODY}`
  const who = playerName ? `${playerName} won ${showName}` : showName
  wrap(ctx, who, boardW, 2).forEach((l, i) => ctx.fillText(l, PAD, y + 62 + i * 18))
  y += headerH + 12

  // B-I-N-G-O over the columns
  ctx.textAlign = 'center'
  ctx.font = `900 18px ${DISPLAY}`
  ctx.fillStyle = theme.lit
  ;['B', 'I', 'N', 'G', 'O'].forEach((l, c) => ctx.fillText(l, PAD + c * (cell + GAP) + cell / 2, y + 2))
  y += mastH

  const m = new Set(marked); m.add(FREE_INDEX)
  const win = winningCells(m, pattern)
  for (let i = 0; i < 25; i++) {
    const r = Math.floor(i / 5), c = i % 5
    const x = PAD + c * (cell + GAP), ty = y + r * (cell + GAP)
    const free = i === FREE_INDEX || card[i] === -1
    const on = free || m.has(i)
    const fill = free ? theme.gold : on ? theme.lit : theme.tile
    const ink = free ? theme.goldText : on ? theme.litText : theme.tileText
    // Lip, then face
    roundRect(ctx, x, ty + 2, cell, cell - 2, 10)
    ctx.fillStyle = on ? (theme.litEdge || 'rgba(0,0,0,0.35)') : (theme.tileEdge || 'rgba(0,0,0,0.35)')
    ctx.fill()
    roundRect(ctx, x, ty, cell, cell - (on ? 2.5 : 4), 10)
    ctx.fillStyle = fill
    ctx.fill()
    const faceH = cell - (on ? 2.5 : 4)
    ctx.fillStyle = ink
    if (free) {
      ctx.font = `900 13px ${DISPLAY}`
      ctx.fillText('★', x + cell / 2, ty + faceH / 2 - 15)
      ctx.fillText('FREE', x + cell / 2, ty + faceH / 2 + 1)
    } else {
      const t = tropes[card[i]] || {}
      ctx.font = `20px ${BODY}`
      ctx.fillText(t.emoji || '·', x + cell / 2, ty + 7)
      ctx.font = `700 8.5px ${BODY}`
      wrap(ctx, t.text || '', cell - 8, 3).forEach((l, k) => ctx.fillText(l, x + cell / 2, ty + 33 + k * 10))
    }
    if (win.has(i)) {
      roundRect(ctx, x + 1, ty + 1, cell - 2, faceH - 2, 9)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#FFC83D'
      ctx.stroke()
    }
  }
  y += cell * 5 + GAP * 4 + 18

  // Recap
  const cols = [[String(stats.marked), 'marked'], [String(stats.extraTaps), 'extra dabs'],
    [String(stats.points), pointsWord(stats.points)], [prettyPattern(pattern), 'pattern']]
  const colW = boardW / cols.length
  cols.forEach(([v, l], k) => {
    const cx = PAD + colW * k + colW / 2
    ctx.fillStyle = '#FFF6E0'
    ctx.font = `800 18px ${DISPLAY}`
    ctx.fillText(v, cx, y)
    ctx.fillStyle = 'rgba(255, 246, 224, 0.7)'
    ctx.font = `600 11px ${BODY}`
    ctx.fillText(l, cx, y + 24)
  })
  y += 44

  // Your award, as a pill (one line; a long square title gets an ellipsis).
  if (awardH) {
    ctx.font = `800 14px ${DISPLAY}`
    const label = wrap(ctx, `${award.emoji ? `${award.emoji} ` : ''}${award.title}`, boardW - 40, 1)[0]
    const pillW = Math.min(boardW, ctx.measureText(label).width + 32)
    roundRect(ctx, (W - pillW) / 2, y + 4, pillW, 30, 15)
    ctx.fillStyle = 'rgba(255, 246, 224, 0.12)'
    ctx.fill()
    ctx.fillStyle = '#FFF6E0'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, W / 2, y + 19)
    ctx.textBaseline = 'top'
    y += awardH
  }
  y += 14

  ctx.fillStyle = 'rgba(255, 246, 224, 0.7)'
  ctx.font = `600 12px ${BODY}`
  ctx.fillText('Play along at watchpartybingo.com', W / 2, y)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png'))
}

/** Share the PNG with the system sheet, or download it. */
export async function shareWinCard(blob, showName) {
  const file = new File([blob], 'watch-party-bingo-win.png', { type: 'image/png' })
  const text = `BINGO on ${showName} 🎉 Watch Party Bingo`
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text, title: `My winning ${showName} card` })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
      // Fall through to a download.
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}
