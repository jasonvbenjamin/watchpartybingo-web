// The room a screen sits in (iOS ThemedBackground + StageCanvas): dark, lit
// from above by the TV, painted in the pack's hue. Pass a theme from
// lib/theme (themeForGenre / themeForPayload); omit it for the house room.
//
//   <ThemedRoom theme={themeForGenre('rom-coms')}> <Board …/> </ThemedRoom>
//
// `phone` constrains to a phone-shaped column on desktop (the game shell).

import { WATCH_PARTY, themeStyle } from '../lib/theme'

export default function ThemedRoom({ theme = WATCH_PARTY, phone = false, as: Tag = 'div', className = '', style, children }) {
  return (
    <Tag className={`room${phone ? ' room--phone' : ''} ${className}`} style={{ ...themeStyle(theme), ...style }}
      data-pack={theme.styleId}>
      {children}
    </Tag>
  )
}
