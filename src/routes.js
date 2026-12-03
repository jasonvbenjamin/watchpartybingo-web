// Every app path in one place. Build links with these, never by hand, so a
// route can move without a hunt.
//
//   /                  Home (the front door, iOS HomeView)
//   /join/:code        Join by code → lobby → board → results (the live guest flow)
//   /game/:id          A game by id (host flow lands here once it exists)
//   /pack/:slug        Pack preview (iOS GenrePreview)
//   /host              Search a show / pick a pack (iOS ShowPickerSheet)
//   /host/setup        Host setup: pattern, draft, invite (iOS GameSetup)
//   /solo/:slug        Solo play on a pack slug or custom-<id> (query: lib/soloSession soloPath)
//   /create            Make your own card (iOS CustomBingo)
//   /templates         Packs and saved cards (iOS TemplateGallery)
//   /templates/:ref    Set up a solo game from a pack slug or custom-<id> (iOS CreateFromTemplate)
//   /tropes            Every square in every deck, searchable (iOS TropeLibrary)
//   /profile           Profile (iOS Profile)
//   /preview           Sample board with mock data (also ?preview=1 on any path)

const enc = encodeURIComponent

export const paths = {
  home: () => '/',
  join: (code = '') => (code ? `/join/${enc(String(code).trim().toUpperCase())}` : '/join'),
  game: (id) => `/game/${enc(id)}`,
  pack: (slug) => `/pack/${enc(slug)}`,
  host: (q) => (q ? `/host?q=${enc(q)}` : '/host'),
  hostSetup: ({ pack, show } = {}) => {
    const p = new URLSearchParams()
    if (pack) p.set('pack', pack)
    if (show) p.set('show', show)
    const s = p.toString()
    return s ? `/host/setup?${s}` : '/host/setup'
  },
  solo: (slug) => `/solo/${enc(slug)}`,
  create: () => '/create',
  templates: () => '/templates',
  template: (ref) => `/templates/${enc(ref)}`,
  tropes: () => '/tropes',
  profile: () => '/profile',
  preview: () => '/preview',
}

/** Static pages served by Cloudflare from public/. Use <a href>, not <Link>. */
export const staticPages = {
  terms: 'terms/',
  privacy: 'privacy/',
  support: 'support/',
}
