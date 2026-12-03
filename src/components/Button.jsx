// Buttons, ported from iOS GradientButton.swift + the Home pills.
//
//   <Button>Host a game</Button>                 on-air red gradient capsule (primary)
//   <Button kind="secondary">Not now</Button>    white 9% lift
//   <Button kind="gold">Join</Button>            stage-bulb gold (Join, lit moments)
//   <Button kind="destructive">Leave</Button>
//   <Button size="sm">Host</Button>              the small pill on pack rows
//   <Button to="/host">…</Button>                renders an in-app <Link>
//
// Press = the button settles into the room: a small scale and a dim.

import { Link } from '../router'

export default function Button({
  kind = 'primary', size = 'md', block = false, icon, to, href, className = '', children, ...rest
}) {
  const cls = `btn2 btn2--${kind} btn2--${size}${block ? ' btn2--block' : ''} ${className}`
  const body = <>{icon && <span className="btn2__icon" aria-hidden="true">{icon}</span>}<span>{children}</span></>
  if (to) return <Link to={to} className={cls} {...rest}>{body}</Link>
  if (href) return <a href={href} className={cls} {...rest}>{body}</a>
  return <button type="button" className={cls} {...rest}>{body}</button>
}
