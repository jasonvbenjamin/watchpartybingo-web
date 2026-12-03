// Real shows and movies: search, the browse shelves, a show's dossier, and the
// pack matcher. Ported from iOS Services/Backend (ShowSearch, ShowBrowse,
// ShowBrowseFallback, ShowDetailFallback) and ShowPickerSheet's PackMatcher.
//
// The ladder is the iOS one: the edge function first (show-search /
// show-browse / show-detail), the keyless catalogs second (TVMaze for TV,
// iTunes for movies). In a browser the edge functions answer without CORS
// headers today, so the first call fails fast and we remember that for the
// session; the keyless path then does the work. Add CORS to those functions
// and the web picks them up with no change here.
//
// A ShowRef is { source, id, name, kind, artworkUrl?, year?, network? }, the
// exact jsonb iOS stores on games.show_ref (nil keys omitted, never null).

import { supabase } from './supabase'
import { recordRecentShow } from './profile'

let functionsBlocked = false

async function invoke(name, body, timeoutMs = 6000) {
  if (functionsBlocked) throw new Error('functions_blocked')
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs))
  try {
    const { data, error } = await Promise.race([supabase.functions.invoke(name, { body }), timeout])
    if (error) throw error
    return data
  } catch (e) {
    // A fetch-level failure (CORS, offline) is not a per-query problem.
    if (/fetch|cors|network|timeout|relay/i.test(`${e?.name} ${e?.message}`)) functionsBlocked = true
    throw e
  }
}

async function getJSON(url, timeoutMs = 8000) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const r = await fetch(url, { signal: ctl.signal })
    if (!r.ok) return null
    return await r.json()
  } catch { return null } finally { clearTimeout(t) }
}

/** The jsonb iOS writes: only the keys that have values. */
export function cleanShowRef(s) {
  if (!s || !s.source || !s.id || !s.name) return null
  const out = { source: String(s.source), id: String(s.id), name: String(s.name), kind: s.kind === 'movie' ? 'movie' : 'tvShow' }
  for (const k of ['artworkUrl', 'year', 'network']) if (s[k]) out[k] = String(s[k])
  return out
}

export const isMovie = (s) => s?.kind === 'movie'
/** "2022 · Apple TV": the picker row's disambiguation line, when known. */
export const showSubtitle = (s) => [s?.year, s?.network].filter(Boolean).join(' · ') || null
export const sameShow = (a, b) => !!a && !!b && a.source === b.source && String(a.id) === String(b.id)

// MARK: - Search

async function searchTV(term, limit) {
  const hits = await getJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(term)}`)
  if (!Array.isArray(hits)) return []
  return hits.slice(0, limit).map(({ show }) => cleanShowRef({
    source: 'tvmaze', id: show.id, name: show.name, kind: 'tvShow',
    artworkUrl: show.image?.medium || show.image?.original,
    year: show.premiered?.slice(0, 4), network: show.network?.name || show.webChannel?.name,
  })).filter(Boolean)
}

async function searchMovies(term, limit) {
  const q = new URLSearchParams({ term, media: 'movie', entity: 'movie', limit: String(limit) })
  const data = await getJSON(`https://itunes.apple.com/search?${q}`)
  return (data?.results || []).map((it) => it.trackId && it.trackName && cleanShowRef({
    source: 'itunes', id: it.trackId, name: it.trackName, kind: 'movie',
    artworkUrl: it.artworkUrl100?.replace('100x100', '400x400'),
    year: it.releaseDate?.slice(0, 4),
  })).filter(Boolean)
}

/** Keyless: TV and movies interleaved so neither buries the other. */
async function searchKeyless(term, limit = 8) {
  const [tv, movies] = await Promise.all([searchTV(term, limit), searchMovies(term, limit)])
  const merged = []
  for (let i = 0; i < Math.max(tv.length, movies.length); i++) {
    if (tv[i]) merged.push(tv[i])
    if (movies[i]) merged.push(movies[i])
  }
  return merged.slice(0, limit)
}

/** Shows and movies for a typed term. Empty on any failure. */
export async function searchShows(term) {
  const q = String(term || '').trim()
  if (q.length < 2) return []
  try {
    const data = await invoke('show-search', { term: q })
    const found = (data?.results || []).map(cleanShowRef).filter(Boolean)
    if (found.length) return found
  } catch { /* fall through to keyless */ }
  return searchKeyless(q)
}

// MARK: - Browse shelves

const franchiseKey = (name) => {
  const base = String(name).split(':')[0]
  const cleaned = base.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ')
  return cleaned || String(name).toLowerCase()
}

/** BrowseDedupe.rails: never the same show (or franchise, or poster) twice across shelves. */
function dedupeRails(rails) {
  const ids = new Set(), fr = new Set(), art = new Set()
  const out = []
  for (const rail of rails) {
    const shows = []
    for (const s of rail.shows || []) {
      const f = franchiseKey(s.name)
      if (ids.has(s.id) || fr.has(f) || (s.artworkUrl && art.has(s.artworkUrl))) continue
      ids.add(s.id); fr.add(f); if (s.artworkUrl) art.add(s.artworkUrl)
      shows.push(s)
    }
    if (shows.length) out.push({ ...rail, shows })
  }
  return out
}

const localDay = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Pack fit (mirrors show-browse): core-pack genre fit first, capped at 2. */
function packFit(show) {
  const type = (show.type || '').toLowerCase()
  const g = new Set((show.genres || []).map((x) => x.toLowerCase()))
  let fit = 0
  if (type === 'award show') fit += 2
  if (type === 'reality' || type === 'game show') fit += 1
  if (g.has('romance')) fit += 1
  if (g.has('food')) fit += 1
  if (g.has('crime') || g.has('mystery')) fit += 1
  if (g.has('horror')) fit += 1
  if (type === 'sports' || g.has('sports')) fit += 1
  return Math.min(fit, 2)
}

/** ShowBrowseFallback.tonight: tonight's US broadcast + streaming schedule, one ranked shelf. */
async function browseKeyless() {
  const day = localDay()
  const [bc, web] = await Promise.all([
    getJSON(`https://api.tvmaze.com/schedule?country=US&date=${day}`, 10000),
    getJSON(`https://api.tvmaze.com/schedule/web?country=US&date=${day}`, 10000),
  ])
  const broadcast = (bc || []).map((e) => e.show).filter(Boolean)
  const streaming = (web || []).map((e) => e._embedded?.show).filter(Boolean)
  const live = new Set(broadcast.map((s) => s.id).filter((id) => streaming.some((x) => x.id === id)))
  const byId = new Map()
  for (const s of [...broadcast, ...streaming]) {
    const ex = byId.get(s.id)
    if (!ex) { byId.set(s.id, { ...s }); continue }
    const [win, lose] = (s.weight || 0) > (ex.weight || 0) ? [{ ...s }, ex] : [ex, s]
    win.network = win.network || lose.network
    win.webChannel = win.webChannel || lose.webChannel
    win.genres = win.genres || lose.genres
    byId.set(s.id, win)
  }
  const score = (s) => packFit(s) * 2 + (live.has(s.id) ? 1 : 0)
  const ranked = [...byId.values()]
    .filter((s) => (s.image?.medium || s.image?.original) && s.type !== 'News' && s.name)
    .sort((a, b) => (score(b) - score(a)) || ((b.weight || 0) - (a.weight || 0)))
    .map((s) => {
      const tv = s.network?.name, streamer = s.webChannel?.name
      return cleanShowRef({
        source: 'tvmaze', id: s.id, name: s.name, kind: 'tvShow',
        artworkUrl: s.image?.medium || s.image?.original, year: s.premiered?.slice(0, 4),
        network: live.has(s.id) && tv && streamer ? `${tv} · ${streamer}` : (tv || streamer),
      })
    }).filter(Boolean)
  const [rail] = dedupeRails([{ id: 'tonight', title: 'Fun to play tonight', shows: ranked }])
  return rail ? [{ ...rail, shows: rail.shows.slice(0, 24) }] : []
}

/** What other hosts have been playing (trending_shows RPC; works from the browser). */
export async function trendingShows() {
  try {
    const { data, error } = await supabase.rpc('trending_shows', { p_days: 30, p_limit: 12 })
    if (error) return []
    return (data || []).map((r) => r.name && cleanShowRef({
      source: r.source, id: r.show_id, name: r.name, kind: r.kind || 'tvShow', artworkUrl: r.artwork_url,
    })).filter(Boolean)
  } catch { return [] }
}

let railsCache = null // { day, promise }

/** The empty-search shelves, day-cached so one load serves the whole session. */
export function browseRails() {
  const day = localDay()
  if (railsCache?.day === day) return railsCache.promise
  const promise = (async () => {
    let rails = []
    try {
      const data = await invoke('show-browse', { country: 'US' })
      rails = (data?.rails || []).map((r) => ({ ...r, shows: (r.shows || []).map(cleanShowRef).filter(Boolean) }))
    } catch { /* keyless below */ }
    if (!rails.length) rails = await browseKeyless()
    const trending = await trendingShows()
    if (trending.length >= 3) rails = [...rails, { id: 'trending', title: 'Hosts are playing', shows: trending }]
    rails = dedupeRails(rails)
    if (!rails.length) railsCache = null
    return rails
  })()
  railsCache = { day, promise }
  return promise
}

// MARK: - Dossier (synopsis, cast, genres)

const stripHTML = (v) => (v ? v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || null : null)

async function detailKeyless(ref) {
  if (ref.source === 'tvmaze') {
    const s = await getJSON(`https://api.tvmaze.com/shows/${encodeURIComponent(ref.id)}?embed=cast`)
    if (!s) return null
    return {
      overview: stripHTML(s.summary), year: s.premiered?.slice(0, 4), network: s.network?.name || s.webChannel?.name,
      status: s.status, rating: s.rating?.average ? `${s.rating.average.toFixed(1)}/10` : null,
      runtime: s.averageRuntime || null, genres: (s.genres || []).slice(0, 5),
      cast: (s._embedded?.cast || []).slice(0, 14).filter((c) => c.person?.name)
        .map((c) => ({ name: c.person.name, character: c.character?.name || null, headshotUrl: c.person.image?.medium || null })),
    }
  }
  if (ref.source === 'itunes') {
    const d = await getJSON(`https://itunes.apple.com/lookup?id=${encodeURIComponent(ref.id)}`)
    const it = d?.results?.[0]
    if (!it) return null
    return {
      overview: it.longDescription || it.shortDescription || null, year: it.releaseDate?.slice(0, 4),
      network: it.artistName || null, rating: it.contentAdvisoryRating || null,
      runtime: it.trackTimeMillis ? Math.round(it.trackTimeMillis / 60000) : null,
      genres: it.primaryGenreName ? [it.primaryGenreName] : [], cast: [],
    }
  }
  return null // TVDB refs need the server key
}

const detailCache = new Map()

/** A show's dossier, or null. Cached per ref for the session. */
export function showDetail(ref) {
  if (!ref) return Promise.resolve(null)
  const key = `${ref.source}:${ref.id}`
  if (!detailCache.has(key)) {
    detailCache.set(key, (async () => {
      try {
        const data = await invoke('show-detail', { ref: cleanShowRef(ref), mode: 'detail' })
        if (data?.detail) return data.detail
      } catch { /* keyless below */ }
      return detailKeyless(ref)
    })())
  }
  return detailCache.get(key)
}

// MARK: - Pack matcher (ShowPickerSheet.PackMatcher, verbatim rules)

/** Catalog genres + title keywords → up to 3 confident pack slugs. */
export function matchPacks(detail, showName) {
  const genres = (detail?.genres || []).map((g) => String(g).toLowerCase())
  const name = String(showName || '').toLowerCase()
  const has = (...terms) => terms.some((t) => genres.some((g) => g.includes(t)))
  const slugs = []
  if (name.includes('basketball') || has('basketball')) slugs.push('live-basketball')
  if (name.includes('baseball') || has('baseball')) slugs.push('live-baseball')
  if (name.includes('soccer') || name.includes('futbol') || has('soccer')) slugs.push('live-soccer')
  if (name.includes('football') || has('football')) slugs.push('live-football')
  if (!slugs.length && has('sport', 'sports')) slugs.push('live-football')
  if (name.includes('christmas') || name.includes('holiday') || has('holiday', 'christmas')) slugs.push('holiday-romance')
  if (has('romance', 'romantic')) slugs.push('rom-coms')
  if (has('reality')) slugs.push('dating-show', 'reality-royalty', 'island-survival')
  if (has('home', 'renovation', 'design', 'makeover')) slugs.push('home-makeover')
  if (has('horror')) slugs.push('horror-movies')
  if (has('thriller', 'suspense', 'spy', 'espionage', 'action', 'adventure')) slugs.push('action-spy')
  if (has('science fiction', 'sci-fi', 'scifi', 'fantasy')) slugs.push('sci-fi-fantasy')
  if (has('documentary') && has('crime')) slugs.push('true-crime')
  else if (has('crime', 'mystery', 'legal', 'police')) slugs.push('crime-procedural')
  if (has('medical', 'hospital')) slugs.push('medical-drama')
  if (has('animation', 'animated', 'children', 'family', 'kids')) slugs.push('animated-family')
  if (has('soap', 'telenovela', 'teen', 'drama')) slugs.push('soap-opera')
  if (has('food', 'cooking', 'culinary')) slugs.push('cooking-competition')
  if (has('news', 'talk')) slugs.push('cable-news')
  if (has('comedy', 'sitcom')) slugs.push('sitcoms')
  if (has('award')) slugs.push('award-shows')
  return [...new Set(slugs)].slice(0, 3)
}

// MARK: - Your shows (iOS RecentShowsStore, on this device)

// Hosting's own memory of show → last pack (deck ordering). The Profile shelf
// ('wpb-recent-shows') is fed from recordShow below.
const RECENT_KEY = 'wpb-host-shows'

export function recentShows() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((e) => e?.ref?.id) } catch { return [] }
}

/** Remember a show and the pack it was played with, newest first. */
export function recordShow(ref, genreSlug) {
  const clean = cleanShowRef(ref)
  if (!clean) return
  const rest = recentShows().filter((e) => !sameShow(e.ref, clean))
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([{ ref: clean, genreSlug, ts: Date.now() }, ...rest].slice(0, 20))) } catch { /* full */ }
  recordRecentShow(clean, genreSlug)
}

/** The pack this show was last played with, if any. */
export const lastGenreSlug = (ref) => recentShows().find((e) => sameShow(e.ref, ref))?.genreSlug || null

// MARK: - Handing a picked show between screens

const STAGED_KEY = 'wpb-staged-show'

/** Carry the picked show to the pack page and setup (survives a reload). */
export function stageShow(ref) {
  try { localStorage.setItem(STAGED_KEY, JSON.stringify(cleanShowRef(ref))) } catch { /* ignore */ }
}

/** The staged show, but only when the URL still names it (`show=source:id`). */
export function readStagedShow(showParam, stateShow) {
  if (stateShow?.id) return cleanShowRef(stateShow)
  if (!showParam) return null
  try {
    const s = JSON.parse(localStorage.getItem(STAGED_KEY) || 'null')
    return s && `${s.source}:${s.id}` === showParam ? s : null
  } catch { return null }
}

export const showKey = (ref) => (ref ? `${ref.source}:${ref.id}` : undefined)
