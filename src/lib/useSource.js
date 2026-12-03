// Resolve a pack slug or a saved custom card (`custom-<id>`) to a playable
// pack-shaped object (iOS CreateFromTemplateViewModel.resolve / GameConfig.genre).
import { useEffect, useState } from 'react'
import { loadGenres } from './genres'
import { getCustomCard, cardToGenre, customIdFromSlug } from './customCards'

/** { genre, status } where status is 'loading' | 'ready' | 'missing' | 'offline'. */
export function useSource(slug) {
  const [state, setState] = useState(() => initial(slug))
  useEffect(() => {
    const first = initial(slug)
    setState(first)
    if (first.status !== 'loading') return undefined
    let on = true
    loadGenres().then(({ genres, live }) => {
      if (!on) return
      const g = genres.find((x) => x.slug === slug) || null
      if (!g) setState({ genre: null, status: live ? 'missing' : 'offline' })
      else if (!g.tropes?.length) setState({ genre: g, status: 'offline' })
      else setState({ genre: g, status: 'ready' })
    })
    return () => { on = false }
  }, [slug])
  return state
}

function initial(slug) {
  const customId = customIdFromSlug(slug)
  if (customId) {
    const card = getCustomCard(customId)
    return card ? { genre: cardToGenre(card), status: 'ready' } : { genre: null, status: 'missing' }
  }
  return { genre: null, status: 'loading' }
}
