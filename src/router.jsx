// A tiny History-API router. No dependency, and the API is a small subset of
// react-router's so it reads familiar:
//
//   <Link to="/pack/rom-coms">…</Link>
//   const navigate = useNavigate(); navigate('/host/setup?pack=rom-coms', { state: { show } })
//   const { slug } = useParams()
//   const { pathname, search, state } = useLocation()
//   const [params] = useSearchParams()
//
// Paths are app-relative ("/join/ABC"); the Vite BASE_URL is prepended on the
// way out and stripped on the way in, so the GitHub Pages backup (served under
// /watchpartybingo-web/) and the root-domain Cloudflare deploy both work.
// Cloudflare serves /terms/, /support/ and /privacy/ as static files before the
// `/* /index.html 200` SPA fallback, so those never reach this router. Link to
// them with a plain <a href>, not <Link>.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')

/** Absolute URL path for an app path ("/join/ABC" → "/watchpartybingo-web/join/ABC"). */
export const href = (to) => `${BASE}${to.startsWith('/') ? to : `/${to}`}`

function currentLocation() {
  let pathname = window.location.pathname
  if (BASE && pathname.startsWith(BASE)) pathname = pathname.slice(BASE.length)
  if (!pathname.startsWith('/')) pathname = `/${pathname}`
  return { pathname, search: window.location.search, hash: window.location.hash, state: window.history.state?.usr ?? null }
}

const RouterContext = createContext(null)
const ParamsContext = createContext({})

export function Router({ children }) {
  const [location, setLocation] = useState(currentLocation)

  useEffect(() => {
    const onPop = () => setLocation(currentLocation())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((to, { replace = false, state = null } = {}) => {
    if (typeof to === 'number') { window.history.go(to); return }
    const url = href(to)
    const entry = { usr: state }
    if (replace) window.history.replaceState(entry, '', url)
    else window.history.pushState(entry, '', url)
    setLocation(currentLocation())
    if (!replace) window.scrollTo(0, 0)
  }, [])

  const value = useMemo(() => ({ location, navigate }), [location, navigate])
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
}

export const useLocation = () => useContext(RouterContext).location
export const useNavigate = () => useContext(RouterContext).navigate
export const useParams = () => useContext(ParamsContext)
export function useSearchParams() {
  const { search } = useLocation()
  return [useMemo(() => new URLSearchParams(search), [search])]
}

/**
 * Match "/pack/:slug" style patterns. A trailing "/*" accepts extra segments
 * ("/join/:code/*" matches "/join/ABC/anything"). Trailing slashes are ignored.
 * Returns params or null.
 */
export function matchPath(pattern, pathname) {
  const split = (p) => p.replace(/\/+$/, '').split('/').filter(Boolean)
  const pat = split(pattern)
  const seg = split(pathname)
  const splat = pat[pat.length - 1] === '*'
  if (splat) pat.pop()
  if (splat ? seg.length < pat.length : seg.length !== pat.length) return null
  const params = {}
  for (let i = 0; i < pat.length; i++) {
    if (pat[i].startsWith(':')) {
      try { params[pat[i].slice(1)] = decodeURIComponent(seg[i]) } catch { params[pat[i].slice(1)] = seg[i] }
    } else if (pat[i] !== seg[i]) return null
  }
  return params
}

/** Render the first route whose path matches. routes: [{ path, element }]; path "*" matches anything. */
export function Routes({ routes }) {
  const { pathname } = useLocation()
  for (const r of routes) {
    const params = r.path === '*' ? {} : matchPath(r.path, pathname)
    if (params) {
      return <ParamsContext.Provider value={params} key={r.key || r.path}>{r.element}</ParamsContext.Provider>
    }
  }
  return null
}

/** An in-app link. Modified clicks (new tab etc.) fall through to the browser. */
export function Link({ to, replace, state, onClick, children, ...rest }) {
  const navigate = useNavigate()
  return (
    <a href={href(to)} {...rest}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        if (rest.target && rest.target !== '_self') return
        e.preventDefault()
        navigate(to, { replace, state })
      }}>
      {children}
    </a>
  )
}

/** Declarative redirect. */
export function Navigate({ to, replace = true }) {
  const navigate = useNavigate()
  useEffect(() => { navigate(to, { replace }) }, [to, replace, navigate])
  return null
}
