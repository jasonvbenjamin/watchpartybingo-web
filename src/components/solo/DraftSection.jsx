// "Fine-tune your card" (iOS TropeDraftSection): Include up to 6, Avoid up to 4
// (fewer when the pool barely covers a card). Touch and hold a chip, or right
// click it, to read what the trope means.

import { useRef } from 'react'
import TropeIcon from '../TropeIcon'

export default function DraftSection({ tropes, styleId, want, avoid, wantCap, avoidCap, onToggleWant, onToggleAvoid, onInfo }) {
  return (
    <section className="setup-section">
      <div>
        <h2 className="setup-head"><span aria-hidden="true">⚙︎</span> Fine-tune your card</h2>
        <p className="setup-note">
          Just for this game. Pick a few tropes to guarantee, and a few to leave off.
          {onInfo ? ' Touch and hold any trope to see what it means.' : ''}
        </p>
      </div>
      <ChipGroup title="Include" sub="Always on your card" kind="want" tropes={tropes} styleId={styleId} selection={want} cap={wantCap}
        onToggle={onToggleWant} onInfo={onInfo} />
      {avoidCap > 0 && (
        <ChipGroup title="Avoid" sub="Kept off your card" kind="avoid" tropes={tropes} styleId={styleId} selection={avoid} cap={avoidCap}
          onToggle={onToggleAvoid} onInfo={onInfo} />
      )}
    </section>
  )
}

function ChipGroup({ title, sub, kind, tropes, styleId, selection, cap, onToggle, onInfo }) {
  const count = selection.size
  return (
    <div className="draft2">
      <div className="draft2__head">
        <div><strong>{title}</strong><span>{sub}</span></div>
        <span className={`draft2__cap${count >= cap ? ` is-full is-${kind}` : ''}`}>{count}/{cap}</span>
      </div>
      <div className="draft2__chips">
        {tropes.map((t, i) => (
          <DraftChip key={i} trope={t} styleId={styleId} on={selection.has(i)} kind={kind} disabled={!selection.has(i) && count >= cap}
            onToggle={() => onToggle(i)} onInfo={onInfo ? () => onInfo(i) : null} />
        ))}
      </div>
    </div>
  )
}

function DraftChip({ trope, styleId, on, kind, disabled, onToggle, onInfo }) {
  const timer = useRef(null)
  const held = useRef(false)
  const start = () => {
    if (!onInfo) return
    held.current = false
    timer.current = setTimeout(() => { held.current = true; onInfo() }, 350)
  }
  const stop = () => clearTimeout(timer.current)
  return (
    <button type="button" className={`draft2__chip${on ? ` is-on is-${kind}` : ''}${disabled ? ' is-capped' : ''}`}
      aria-pressed={on} title={trope.description || trope.text}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onContextMenu={(e) => { if (onInfo) { e.preventDefault(); stop(); if (!held.current) onInfo() } }}
      onClick={() => {
        if (held.current) { held.current = false; return }
        // Capped chips stay readable by touch and hold; the tap just does nothing.
        if (!disabled) onToggle()
      }}>
      <span className="draft-icon" aria-hidden="true"><TropeIcon trope={trope} styleId={styleId} /></span>{trope.text.length > 30 ? `${trope.text.slice(0, 29)}…` : trope.text}
    </button>
  )
}
