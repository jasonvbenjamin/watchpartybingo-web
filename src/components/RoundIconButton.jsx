// The 44px round icon button from the Home top bar.
import { Link } from '../router'

export default function RoundIconButton({ label, to, children, className = '', ...rest }) {
  const cls = `round-btn ${className}`
  if (to) return <Link to={to} className={cls} aria-label={label} {...rest}>{children}</Link>
  return <button type="button" className={cls} aria-label={label} {...rest}>{children}</button>
}
