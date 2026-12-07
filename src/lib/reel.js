// The recap reel: the room's night as a vertical story, drawn on a canvas so
// what plays on screen is exactly what gets saved and shared (9:16, 1080x1920).
//
// buildReel() turns the wrap-up data into slides; drawReel() paints one frame;
// recordReel() plays the slides into a video file (MediaRecorder) for sharing.

import { compareStandings } from './game'
import { squaresAway } from './bingo'

export const REEL_W = 1080
export const REEL_H = 1920
export const SLIDE_MS = 2600
const MAX_PHOTOS = 8

const key = (x) => String(x || '').toLowerCase()

/**
 * @param {object} o
 * @param {object[]} o.snaps    snaps rows with .url (signed), newest first
 * @param {object[]} o.players  player_states rows
 * @param {object[]} o.winners  games.winners
 * @param {Map} o.awards        computeAwards() result
 * @param {string} o.pattern
 * @param {string} o.showName
 * @param {(id:string, name:string)=>string} o.nameOf
 * @param {object[]} o.tropes
 */
export function buildReel({ snaps = [], players = [], winners = [], awards, pattern, showName, nameOf, tropes = [] }) {
  const slides = []
  const nameFor = (id, n) => nameOf(id, n) || 'Someone'
  slides.push({ type: 'title', title: showName, sub: `${players.length} on the couch · ${snaps.length} ${snaps.length === 1 ? 'snap' : 'snaps'}` })

  // Photos: oldest first so the reel runs in movie order, one per square, spread
  // across people, finale squares favoured.
  const finaleText = new Set(tropes.filter((t) => t?.finale).map((t) => t.text))
  const ordered = [...snaps].reverse()
  const picked = []
  const seenSquare = new Set()
  const perPerson = new Map()
  for (const pass of [0, 1]) {
    for (const s of ordered) {
      if (picked.length >= MAX_PHOTOS) break
      if (picked.includes(s)) continue
      const sq = key(s.trope_text)
      const who = key(s.user_id)
      if (pass === 0 && (seenSquare.has(sq) || (perPerson.get(who) || 0) >= 2)) continue
      picked.push(s); seenSquare.add(sq); perPerson.set(who, (perPerson.get(who) || 0) + 1)
    }
  }
  picked.sort((a, b) => ordered.indexOf(a) - ordered.indexOf(b))
  const photoOf = (uid) => ordered.find((s) => key(s.user_id) === key(uid))

  // First bingo, early: it's the night's headline.
  const first = winners[0]
  if (first) {
    slides.push({ type: 'award', emoji: '⚡', title: 'First to Bingo', who: nameFor(first.user_id, first.name),
      line: 'Called it before anyone.', photo: photoOf(first.user_id)?.url || null })
  }

  // Interleave photos and awards: two photos, one award.
  const awardRows = []
  for (const p of players) {
    const a = awards?.get(key(p.user_id))
    if (!a || a.id === 'first' || a.id === 'company') continue
    awardRows.push({ type: 'award', emoji: a.emoji, title: a.title, who: nameFor(p.user_id, p.name), line: a.line,
      photo: photoOf(p.user_id)?.url || null })
  }
  let ai = 0
  picked.forEach((s, i) => {
    slides.push({ type: 'photo', photo: s.url, caption: s.trope_text || '', who: nameFor(s.user_id, s.name),
      finale: finaleText.has(s.trope_text) })
    if (i % 2 === 1 && ai < awardRows.length) slides.push(awardRows[ai++])
  })
  while (ai < awardRows.length && ai < 4) slides.push(awardRows[ai++])

  const winIdx = (uid) => winners.findIndex((w) => key(w.user_id) === key(uid))
  const top = players
    .map((p) => ({ p, win: winIdx(p.user_id), score: p.score ?? 0, away: squaresAway(p.marked || [], pattern) }))
    .sort(compareStandings).slice(0, 3)
    .map((r, i) => ({ medal: r.win === 0 ? '🏆' : ['🥇', '🥈', '🥉'][i], name: nameFor(r.p.user_id, r.p.name), score: r.score, bingo: r.win >= 0 }))
  if (top.length) slides.push({ type: 'standings', rows: top })
  slides.push({ type: 'end' })
  return slides
}

/** Load every photo the reel uses as a bitmap (fetched as a blob so the canvas
 *  stays exportable). Photos that fail are dropped from the slides. */
export async function loadReelImages(slides) {
  const urls = [...new Set(slides.map((s) => s.photo).filter(Boolean))]
  const out = new Map()
  await Promise.all(urls.map(async (u) => {
    try {
      const r = await fetch(u, { mode: 'cors' })
      if (!r.ok) return
      const blob = await r.blob()
      out.set(u, await createImageBitmap(blob))
    } catch { /* skip */ }
  }))
  return out
}

const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)

function cover(ctx, img, x, y, w, h, zoom = 1) {
  const s = Math.max(w / img.width, h / img.height) * zoom
  const dw = img.width * s, dh = img.height * s
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}

function wrap(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = w } else line = next
  }
  if (line) lines.push(line)
  return lines
}

function pill(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}

/**
 * Paint slide `i` at progress `t` (0..1).
 * @param {object} look  { room, lit, gold, font, show }
 */
export function drawReel(ctx, slides, i, t, images, look) {
  const W = REEL_W, H = REEL_H
  const s = slides[i]
  const font = look.font
  ctx.save()
  ctx.clearRect(0, 0, W, H)
  // Stage
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, look.lit); g.addColorStop(0.55, look.room); g.addColorStop(1, '#0b0918')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)

  const img = s.photo ? images.get(s.photo) : null
  const inT = ease(t * 4)
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'

  if (s.type === 'title') {
    ctx.globalAlpha = inT
    ctx.fillStyle = look.gold; ctx.font = `900 64px ${font}`
    ctx.fillText('THE REEL', W / 2, 720)
    ctx.fillStyle = '#fff'; ctx.font = `900 120px ${font}`
    wrap(ctx, s.title, W - 160).slice(0, 3).forEach((l, n) => ctx.fillText(l, W / 2, 880 + n * 132 - (1 - inT) * 40))
    ctx.font = `700 46px ${font}`; ctx.fillStyle = 'rgba(255,255,255,0.8)'
    ctx.fillText(s.sub, W / 2, 1300)
    ctx.font = '160px serif'; ctx.fillText('🍿', W / 2, 520 + Math.sin(t * Math.PI * 2) * 10)
  } else if (s.type === 'photo' && img) {
    cover(ctx, img, 0, 0, W, H, 1.04 + t * 0.08) // slow push-in
    const shade = ctx.createLinearGradient(0, H * 0.55, 0, H)
    shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.85)')
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H)
    ctx.globalAlpha = inT
    if (s.finale) {
      ctx.font = `900 40px ${font}`
      const label = '🎬 FINALE'
      const w = ctx.measureText(label).width + 56
      ctx.fillStyle = look.gold; pill(ctx, (W - w) / 2, 1440, w, 70, 35); ctx.fill()
      ctx.fillStyle = '#1b1300'; ctx.fillText(label, W / 2, 1490)
    }
    ctx.fillStyle = '#fff'; ctx.font = `900 96px ${font}`
    wrap(ctx, s.caption, W - 140).slice(0, 2).forEach((l, n) => ctx.fillText(l, W / 2, 1620 + n * 104 - (1 - inT) * 30))
    ctx.font = `700 44px ${font}`; ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.fillText(`📸 ${s.who}`, W / 2, 1830)
  } else if (s.type === 'award' || s.type === 'photo') {
    if (img) {
      ctx.globalAlpha = 0.35; cover(ctx, img, 0, 0, W, H, 1.1 + t * 0.05); ctx.globalAlpha = 1
      ctx.fillStyle = 'rgba(10,8,24,0.45)'; ctx.fillRect(0, 0, W, H)
    }
    const pop = ease(t * 3)
    ctx.globalAlpha = Math.min(1, t * 5)
    ctx.save(); ctx.translate(W / 2, 640); ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop)
    ctx.font = '260px serif'; ctx.fillText(s.emoji || '⭐', 0, 90); ctx.restore()
    ctx.fillStyle = look.gold; ctx.font = `900 54px ${font}`
    ctx.fillText((s.title || '').toUpperCase(), W / 2, 920)
    ctx.fillStyle = '#fff'; ctx.font = `900 130px ${font}`
    wrap(ctx, s.who || s.caption, W - 140).slice(0, 2).forEach((l, n) => ctx.fillText(l, W / 2, 1080 + n * 140))
    ctx.font = `600 50px ${font}`; ctx.fillStyle = 'rgba(255,255,255,0.85)'
    wrap(ctx, s.line || '', W - 200).slice(0, 2).forEach((l, n) => ctx.fillText(l, W / 2, 1300 + n * 62))
  } else if (s.type === 'standings') {
    ctx.fillStyle = look.gold; ctx.font = `900 64px ${font}`
    ctx.fillText('FINAL STANDINGS', W / 2, 520)
    s.rows.forEach((r, n) => {
      const a = ease(t * 3 - n * 0.35)
      ctx.globalAlpha = a
      const y = 700 + n * 300 + (1 - a) * 60
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; pill(ctx, 90, y, W - 180, 240, 48); ctx.fill()
      ctx.textAlign = 'left'; ctx.font = '120px serif'; ctx.fillStyle = '#fff'
      ctx.fillText(r.medal, 140, y + 165)
      ctx.font = `900 76px ${font}`
      const nm = r.name.length > 14 ? `${r.name.slice(0, 13)}…` : r.name
      ctx.fillText(nm, 310, y + 120)
      ctx.font = `700 42px ${font}`; ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ctx.fillText(r.bingo ? 'BINGO' : 'points', 310, y + 185)
      ctx.textAlign = 'right'; ctx.fillStyle = look.gold; ctx.font = `900 88px ${font}`
      ctx.fillText(String(r.score), W - 140, y + 150)
      ctx.textAlign = 'center'
    })
  } else {
    ctx.globalAlpha = inT
    ctx.font = '200px serif'; ctx.fillText('📺', W / 2, 760)
    ctx.fillStyle = '#fff'; ctx.font = `900 104px ${font}`
    ctx.fillText('Same couch,', W / 2, 980); ctx.fillText('next week?', W / 2, 1100)
    ctx.fillStyle = look.gold; ctx.font = `900 56px ${font}`
    ctx.fillText('WATCH PARTY BINGO', W / 2, 1380)
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = `700 44px ${font}`
    ctx.fillText('watchpartybingo.com', W / 2, 1450)
  }
  ctx.restore()

  // Story progress bars
  ctx.save()
  const n = slides.length, gap = 10, bw = (W - 80 - gap * (n - 1)) / n
  for (let k = 0; k < n; k++) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; pill(ctx, 40 + k * (bw + gap), 40, bw, 8, 4); ctx.fill()
    const f = k < i ? 1 : k === i ? t : 0
    if (f > 0) { ctx.fillStyle = '#fff'; pill(ctx, 40 + k * (bw + gap), 40, Math.max(8, bw * f), 8, 4); ctx.fill() }
  }
  ctx.restore()
}

/** Best video type this browser can record, or null. */
export function reelMime() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null
  for (const m of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']) {
    try { if (MediaRecorder.isTypeSupported(m)) return m } catch { /* keep looking */ }
  }
  return null
}

/** Play the whole reel into a video File. onProgress(0..1). */
export async function recordReel(slides, images, look, onProgress = () => {}) {
  const mime = reelMime()
  if (!mime) throw new Error('no_recorder')
  const canvas = document.createElement('canvas')
  canvas.width = REEL_W; canvas.height = REEL_H
  const ctx = canvas.getContext('2d')
  drawReel(ctx, slides, 0, 0, images, look)
  const stream = canvas.captureStream(30)
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 })
  const chunks = []
  rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data) }
  const done = new Promise((res) => { rec.onstop = res })
  rec.start(250)
  const total = slides.length * SLIDE_MS
  const t0 = performance.now()
  await new Promise((resolve) => {
    const id = setInterval(() => {
      const el = performance.now() - t0
      if (el >= total) { clearInterval(id); resolve(); return }
      const i = Math.floor(el / SLIDE_MS)
      drawReel(ctx, slides, i, (el % SLIDE_MS) / SLIDE_MS, images, look)
      onProgress(el / total)
    }, 1000 / 30)
  })
  rec.stop()
  await done
  stream.getTracks().forEach((tr) => tr.stop())
  const type = mime.split(';')[0]
  return new File([new Blob(chunks, { type })], `watch-party-reel.${type === 'video/mp4' ? 'mp4' : 'webm'}`, { type })
}
