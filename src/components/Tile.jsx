// A single bingo square, ported from iOS DesignSystem/Components/TileView.swift.
//
// A raised game tile with a visible lip, so it looks pressable. Dabbing presses
// it down (the lip shrinks 4px → 2.5px) and lights it in the PACK's dab colour.
// FREE is lit gold. Never colour alone: the pressed depth, the ×N badge and
// aria-pressed all carry the state.
//
// The dab's one beat of celebration (DAB POP): the square's emoji or 3D art
// springs up out of the tile, swells to ~1.7x, tilts ~14°, floats up ~58px and
// fades over ~0.8s. A repeat dab gets a smaller pop plus a "+1". Sparks fly on
// the first dab. All of it is skipped under prefers-reduced-motion.
//
// Colours come from the themed subtree's CSS vars (see ThemedRoom / themeStyle):
// --tile, --tile-edge, --tile-text, --lit, --lit-edge, --lit-text, --pack-gold.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import TropeIcon from './TropeIcon'
import { prefersReducedMotion } from '../lib/game'

/** Stable per-trope seed (TileView.seed: djb2 over unicode scalars). */
export function tileSeed(text) {
  let h = 5381n
  for (const ch of String(text || '')) h = (h * 33n + BigInt(ch.codePointAt(0))) & 0xFFFFFFFFFFFFFFFFn
  return h
}

/** Trope.displayText: long titles cut at 30 characters. */
export const displayText = (text = '') => (text.length <= 30 ? text : `${text.slice(0, 29)}…`)

/**
 * minimumScaleFactor(0.55): shrink the label until it fits the face without
 * breaking a word mid-way ("Misunderstanding"). Re-runs when the tile resizes.
 */
function useFitLabel(faceRef, labelRef, text, remount) {
  useLayoutEffect(() => {
    const face = faceRef.current, label = labelRef.current
    if (!face || !label) return
    const fit = () => {
      label.style.fontSize = ''
      const base = parseFloat(getComputedStyle(label).fontSize) || 11
      const icon = face.querySelector('.tile__icon')
      const avail = face.clientHeight - 8 - (icon ? icon.offsetHeight + 2 : 0)
      let size = base
      while (size > base * 0.55 && (label.scrollWidth > label.clientWidth + 0.5 || label.offsetHeight > avail)) {
        size -= 0.5
        label.style.fontSize = `${size}px`
      }
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    let w = face.clientWidth
    const ro = new ResizeObserver(() => { if (face.clientWidth !== w) { w = face.clientWidth; fit() } })
    ro.observe(face)
    return () => ro.disconnect()
  }, [faceRef, labelRef, text, remount])
}

/** SplitMix64, as in iOS ThemedBackground.swift, for deterministic sparks. */
function splitMix(seed) {
  let state = BigInt.asUintN(64, seed)
  return () => {
    state = BigInt.asUintN(64, state + 0x9E3779B97F4A7C15n)
    let z = state
    z = BigInt.asUintN(64, (z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n)
    z = BigInt.asUintN(64, (z ^ (z >> 27n)) * 0x94D049BB133111EBn)
    return z ^ (z >> 31n)
  }
}

function sparks(seed) {
  const next = splitMix(BigInt.asUintN(64, seed + 7n))
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (i / 6) * 2 * Math.PI + Number(next() % 60n) / 100
    const dist = 20 + Number(next() % 12n)
    return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, r: 2.5 + Number(next() % 3n) }
  })
}

/**
 * @param {object} props
 * @param {{text:string, emoji?:string, description?:string}|null} props.trope
 * @param {boolean} props.free        the FREE centre square
 * @param {boolean} props.marked      dabbed (FREE is always lit)
 * @param {number}  [props.tapCount]  dabs on this square; ×N badge above 1, pop on each increase
 * @param {boolean} [props.winning]   part of the winning line: gold ring
 * @param {boolean} [props.target]    the square that would finish your bingo: dashed breathing outline
 * @param {string}  [props.styleId]   pack id for trope art (tropeArtUrl)
 * @param {string}  [props.wink]      a friend's name who just dabbed the same square
 * @param {Function}[props.onClick]   omit for a non-interactive tile
 * @param {boolean} [props.animate]   default true; false suppresses pop/splash (e.g. previews)
 */
export default function Tile({
  trope, free = false, marked = false, tapCount = 0, winning = false, target = false,
  finale = false, styleId, wink, onClick, animate = true,
}) {
  const [pop, setPop] = useState(null)       // { id, big }
  const [splash, setSplash] = useState(null) // id
  const [plus, setPlus] = useState(null)     // id
  const [squash, setSquash] = useState(0)    // id; replays the squash keyframes
  const prev = useRef({ marked, tapCount })
  const seq = useRef(0)
  const faceRef = useRef(null)
  const labelRef = useRef(null)

  useEffect(() => {
    const was = prev.current
    prev.current = { marked, tapCount }
    if (free || !animate || prefersReducedMotion()) return
    if (marked && !was.marked) {
      // The square gives under your thumb, sparks fly, it springs back lit.
      const id = ++seq.current
      setPop({ id, big: true }); setSplash(id); setSquash(id)
      if (finale) setPlus(id)
    } else if (tapCount > was.tapCount && tapCount > 1) {
      const id = ++seq.current
      setPop({ id, big: false }); setPlus(id)
    }
  }, [marked, tapCount, free, animate, finale])

  const seed = tileSeed(trope?.text || '')
  const tilt = seed % 2n === 0n ? 14 : -14
  const text = trope?.text || ''
  const shown = displayText(text)
  useFitLabel(faceRef, labelRef, shown, squash)
  const longest = Math.max(0, ...shown.split(/\s+/).map((w) => w.length))
  const sizeClass = longest >= 14 ? ' tile--xs' : longest >= 12 ? ' tile--sm' : ''

  const Tag = onClick ? 'button' : 'div'
  const label = free ? 'Free space, marked' : `${marked ? 'Marked' : 'Unmarked'}: ${text}${finale ? ', finale square, 3 bonus points' : ''}${tapCount > 1 ? `, ${tapCount} taps` : ''}`

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`tile${marked || free ? ' is-lit' : ''}${free ? ' is-free' : ''}${winning ? ' is-winning' : ''}${finale ? ' is-finale' : ''}`
        + `${target && !marked ? ' is-target' : ''}${pop ? ' is-popping' : ''}${sizeClass}`}
      onClick={onClick}
      aria-label={label}
      aria-pressed={onClick && !free ? marked : undefined}
    >
      <span className="tile__lip" aria-hidden="true" />
      <span className={`tile__face${squash ? ' is-squash' : ''}`} key={`f${squash}`} ref={faceRef} aria-hidden="true">
        {free ? (
          <span className="tile__free"><span className="tile__star">★</span><span className="tile__free-label">FREE</span></span>
        ) : (
          <>
            <TropeIcon trope={trope} styleId={styleId} className="tile__icon" haloed={marked} />
            <span className="tile__label" ref={labelRef}>{shown}</span>
          </>
        )}
      </span>

      {finale && <span className="tile__finale" aria-hidden="true">FINALE</span>}
      {!free && tapCount > 1 && <span className="tile__badge" aria-hidden="true">{tapCount}×</span>}
      {wink && <span className="tile__wink" aria-hidden="true" title={`${wink} has this one too`}>{wink[0]?.toUpperCase()}</span>}

      {splash && (
        <span className="tile__splash" key={`s${splash}`} aria-hidden="true"
          onAnimationEnd={(e) => { if (e.target === e.currentTarget.lastChild) setSplash(null) }}>
          {sparks(seed).map((s, i) => (
            <i key={i} style={{ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, width: s.r * 2, height: s.r * 2 }} />
          ))}
        </span>
      )}
      {plus && (
        <span className={`tile__plus${finale && tapCount <= 1 ? ' tile__plus--finale' : ''}`} key={`p${plus}`} aria-hidden="true"
          onAnimationEnd={() => setPlus(null)}>{finale && tapCount <= 1 ? '+3' : '+1'}</span>
      )}
      {pop && (
        <span className={`dab-pop${pop.big ? '' : ' dab-pop--small'}`} key={`d${pop.id}`} aria-hidden="true"
          style={{ '--tilt': `${tilt}deg` }} onAnimationEnd={() => setPop(null)}>
          <TropeIcon trope={trope} styleId={styleId} className="dab-pop__icon" />
        </span>
      )}
    </Tag>
  )
}
