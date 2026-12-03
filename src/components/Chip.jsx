// A filter chip (Home category chips). Selected = white with ink text.
export default function Chip({ selected = false, emoji, children, ...rest }) {
  return (
    <button type="button" className={`chip${selected ? ' is-on' : ''}`} aria-pressed={selected} {...rest}>
      {emoji && <span className="chip__emoji" aria-hidden="true">{emoji}</span>}
      <span>{children}</span>
    </button>
  )
}
