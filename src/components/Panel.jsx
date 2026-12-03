// A lifted panel (iOS printedCard): a soft lift of light on the room, a fine
// top-lit edge and a soft shadow. `as` picks the element; `well` is the quiet
// variant (iOS paperWell: fill + hairline, no shadow).
export default function Panel({ as: Tag = 'div', well = false, className = '', children, ...rest }) {
  return <Tag className={`${well ? 'panel-well' : 'panel-lift'} ${className}`} {...rest}>{children}</Tag>
}
