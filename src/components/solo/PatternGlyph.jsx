// A tiny 5x5 picture of a win pattern (iOS PatternGlyph), and the four-card
// picker built from it (iOS PatternPickerSection).
import { PATTERNS, patternOf } from '../../lib/engine'

export function PatternGlyph({ pattern, dot = 7 }) {
  const on = new Set(patternOf(pattern).preview)
  return (
    <span className="pattern-glyph" style={{ '--dot': `${dot}px` }} aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => <i key={i} className={on.has(i) ? 'on' : ''} />)}
    </span>
  )
}

export function PatternPicker({ value, onChange }) {
  return (
    <section className="setup-section">
      <h2 className="setup-head"><span aria-hidden="true">✓</span> Win pattern</h2>
      <div className="pattern-rail" role="radiogroup" aria-label="Win pattern">
        {PATTERNS.map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={value === p.id}
            aria-label={`${p.name}. ${p.detail}`}
            className={`pattern-card${value === p.id ? ' is-on' : ''}`} onClick={() => onChange(p.id)}>
            <PatternGlyph pattern={p.id} dot={8} />
            <span className="pattern-card__name">{p.name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
