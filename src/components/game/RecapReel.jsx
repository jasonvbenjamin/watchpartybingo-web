// The recap reel player: the night as a story, full screen, then one tap to
// save or share it as a video. The canvas you watch is the canvas that records.
import { useEffect, useMemo, useRef, useState } from 'react'
import { buildReel, drawReel, loadReelImages, recordReel, reelMime, REEL_W, REEL_H, SLIDE_MS } from '../../lib/reel'

function lookFrom(theme) {
  const root = typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null
  const font = (root?.getPropertyValue('--display') || '').trim() || 'system-ui, sans-serif'
  return { room: theme?.room || '#15122B', lit: theme?.lit || '#4A3BD6', gold: theme?.gold || '#FFC83D', font }
}

export default function RecapReel({ data, theme, onClose }) {
  const canvasRef = useRef(null)
  const [images, setImages] = useState(null)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [saving, setSaving] = useState(null) // null | 0..1
  const [note, setNote] = useState('')
  const look = useMemo(() => lookFrom(theme), [theme])
  const raw = useMemo(() => buildReel(data), [data])

  useEffect(() => {
    let live = true
    loadReelImages(raw).then((m) => { if (live) setImages(m) })
    return () => { live = false }
  }, [raw])
  // Drop photo slides whose picture didn't load; award slides just go plain.
  const slides = useMemo(() => (images ? raw.filter((s) => s.type !== 'photo' || images.has(s.photo)) : []), [raw, images])

  // The player: rAF draws the current slide; time runs unless paused.
  const clock = useRef({ start: 0, at: 0 })
  useEffect(() => {
    if (!slides.length) return undefined
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return undefined
    let raf = 0
    clock.current.start = performance.now() - clock.current.at
    const tick = (now) => {
      if (!paused) clock.current.at = now - clock.current.start
      const t = Math.min(1, clock.current.at / SLIDE_MS)
      drawReel(ctx, slides, i, t, images, look)
      if (!paused && clock.current.at >= SLIDE_MS) {
        if (i < slides.length - 1) { clock.current.at = 0; setI(i + 1); return }
        setPaused(true)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [slides, i, paused, images, look])

  const go = (d) => { clock.current.at = 0; setPaused(false); setI((n) => Math.max(0, Math.min(slides.length - 1, n + d))) }
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Two taps by design: phones only let a page open the share sheet right after
  // a tap, and recording takes the length of the reel.
  const [file, setFile] = useState(null)
  async function makeVideo() {
    if (saving != null) return
    setNote(''); setPaused(true)
    try {
      setSaving(0)
      setFile(await recordReel(slides, images, look, (p) => setSaving(p)))
    } catch {
      setNote("This browser can't record video. Share a slide, or screen record the reel.")
    } finally { setSaving(null) }
  }
  async function shareFile(f) {
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f], title: 'Our watch party' }) } catch { /* dismissed */ }
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(f); a.download = f.name
    document.body.appendChild(a); a.click(); a.remove()
    setNote('Saved to your downloads.')
  }
  async function shareSlide() {
    const blob = await new Promise((res) => canvasRef.current.toBlob(res, 'image/png'))
    if (blob) shareFile(new File([blob], 'watch-party-reel.png', { type: 'image/png' }))
  }

  return (
    <div className="reel" role="dialog" aria-modal="true" aria-label="Recap reel">
      <div className="reel__stage">
        <canvas ref={canvasRef} width={REEL_W} height={REEL_H} className="reel__canvas"
          aria-label={slides[i] ? `Slide ${i + 1} of ${slides.length}` : 'Loading the reel'} />
        {!images && <div className="reel__loading">Cutting the reel…</div>}
        <button type="button" className="reel__tap reel__tap--back" aria-label="Previous" onClick={() => go(-1)} />
        <button type="button" className="reel__tap reel__tap--next" aria-label="Next" onClick={() => go(1)}
          onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} />
        <button type="button" className="reel__close" onClick={onClose} aria-label="Close the reel">✕</button>
      </div>
      <div className="reel__bar">
        {saving != null ? (
          <div className="reel__saving" role="status">
            <span>Making your video… {Math.round(saving * 100)}%</span>
            <span className="reel__meter"><i style={{ width: `${Math.round(saving * 100)}%` }} /></span>
          </div>
        ) : (
          <>
            {file ? (
              <button type="button" className="reel__share" onClick={() => shareFile(file)}>⤴ Share the video</button>
            ) : reelMime() ? (
              <button type="button" className="reel__share" onClick={makeVideo} disabled={!slides.length}>🎬 Make it a video</button>
            ) : (
              <button type="button" className="reel__share" onClick={shareSlide} disabled={!slides.length}>⤴ Share this slide</button>
            )}
            <button type="button" className="reel__replay" onClick={() => { clock.current.at = 0; setI(0); setPaused(false) }}>↺ Replay</button>
          </>
        )}
        {note && <p className="reel__note" role="status">{note}</p>}
      </div>
    </div>
  )
}
