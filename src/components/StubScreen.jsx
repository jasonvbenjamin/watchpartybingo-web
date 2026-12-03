// Placeholder for screens a feature agent is building next. Honest copy, a way
// home, and the house room so it never looks broken.

import ThemedRoom from './ThemedRoom'
import Button from './Button'
import SiteFooter from './SiteFooter'
import { paths } from '../routes'
import { Link } from '../router'

export default function StubScreen({ title, note = 'This part of the web app is still being built.', theme, children }) {
  return (
    <ThemedRoom theme={theme} className="screen">
      <div className="wrap stub">
        <Link className="back-link" to={paths.home()}>‹ Home</Link>
        <h1 className="stub__title">{title}</h1>
        <p className="dim">{note}</p>
        {children}
        <div className="spacer" />
        <Button to={paths.home()} kind="secondary" block>Back to Home</Button>
      </div>
      <SiteFooter />
    </ThemedRoom>
  )
}
