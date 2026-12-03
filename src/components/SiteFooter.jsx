// Terms, Privacy, Support on every page. Static pages live in public/ and
// Cloudflare serves them before the SPA fallback, so these are plain links.
import { staticPages } from '../routes'

export default function SiteFooter() {
  const base = import.meta.env.BASE_URL
  return (
    <footer className="site-foot">
      <a href={`${base}${staticPages.terms}`}>Terms</a>
      <a href={`${base}${staticPages.privacy}`}>Privacy</a>
      <a href={`${base}${staticPages.support}`}>Support</a>
    </footer>
  )
}
