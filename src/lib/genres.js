// Packs (the `genres` table), the Home guide's categories, and a tiny cached
// store so every screen shares one fetch.
//
// public.genres is world-readable and the source of truth (iOS GenreStore reads
// the same select). If it fails, the guide falls back to PACK_TOKENS, which has
// names, emoji and counts but no tropes; screens that need tropes should check
// `genre.tropes?.length` and say so honestly.

import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { PACK_TOKENS } from './packTokens'

/** DeckCategory, from iOS Resources/GenreSeed+Categories.swift. */
export const DECK_CATEGORIES = [
  { id: 'sports', title: 'Sports', emoji: '🏈' },
  { id: 'reality', title: 'Reality', emoji: '🌹' },
  { id: 'movies', title: 'Movies', emoji: '🍿' },
  { id: 'series', title: 'Series', emoji: '📺' },
]

/** Reality means UNSCRIPTED, which is why true crime, cable news and award shows live there. */
export const CATEGORY_BY_SLUG = {
  'live-football': 'sports', 'live-basketball': 'sports', 'live-baseball': 'sports', 'live-soccer': 'sports',
  'dating-show': 'reality', 'reality-royalty': 'reality', 'island-survival': 'reality',
  'cooking-competition': 'reality', 'home-makeover': 'reality', 'true-crime': 'reality',
  'cable-news': 'reality', 'award-shows': 'reality',
  'holiday-romance': 'movies', 'horror-movies': 'movies', 'rom-coms': 'movies',
  'sci-fi-fantasy': 'movies', 'action-spy': 'movies', 'animated-family': 'movies',
  'crime-procedural': 'series', 'medical-drama': 'series', 'sitcoms': 'series', 'soap-opera': 'series',
}

/** GenreSeed.decks(_:in:): null = All (custom decks included). */
export function decksIn(genres, category) {
  if (!category) return genres
  return genres.filter((g) => CATEGORY_BY_SLUG[g.slug] === category)
}

/**
 * Normalised pack shape used across the web app:
 * { id, slug, name, emoji, description, about, knownFor, theme, tropes, tropeCount, isPremium }
 * (`id` is the slug, as in iOS GenreRow.toGenre().)
 */
function fromRow(r) {
  const tropes = Array.isArray(r.tropes) ? r.tropes : []
  return {
    id: r.slug, slug: r.slug, name: r.name, emoji: r.emoji,
    description: r.description || '', about: r.about || null, knownFor: r.known_for || null,
    theme: r.theme || null, tropes, tropeCount: tropes.length, isPremium: !!r.is_premium,
  }
}

const FALLBACK = PACK_TOKENS.map((p) => ({
  id: p.slug, slug: p.slug, name: p.name, emoji: p.emoji, description: '', about: null, knownFor: null,
  theme: { accentPrimary: p.accentPrimary, markedSquareColor: p.markedSquareColor },
  tropes: [], tropeCount: p.tropeCount, isPremium: false,
}))

let cache = null // Promise<{ genres, live }>

/** Fetch once per page load. Resolves { genres, live } where live=false means the fallback. */
export function loadGenres() {
  if (!cache) {
    cache = (async () => {
      try {
        const { data, error } = await supabase.from('genres')
          .select('slug,name,emoji,description,about,known_for,theme,tropes,is_premium,sort_order')
          .order('sort_order', { ascending: true })
        if (error || !data?.length) throw error || new Error('empty')
        return { genres: data.map(fromRow), live: true }
      } catch {
        cache = null // let a later screen try again
        return { genres: FALLBACK, live: false }
      }
    })()
  }
  return cache
}

/** React hook: { genres, live, loading }. Renders the fallback list immediately. */
export function useGenres() {
  const [state, setState] = useState({ genres: FALLBACK, live: false, loading: true })
  useEffect(() => {
    let on = true
    loadGenres().then((r) => { if (on) setState({ ...r, loading: false }) })
    return () => { on = false }
  }, [])
  return state
}

/** One pack by slug (live data when available). */
export async function getGenre(slug) {
  const { genres } = await loadGenres()
  return genres.find((g) => g.slug === slug) || null
}
