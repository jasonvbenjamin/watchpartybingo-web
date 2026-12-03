// Starter screens for the routes the feature agents build next. Each one is
// wired into the router, sits in the right room, and says plainly that it's
// coming, so a link to it never looks broken. Replace a stub by giving it its
// own file in src/screens/ and pointing the route table (src/App.jsx) at it.

import { useParams, useSearchParams, Navigate } from '../router'
import { MAGIC_MAKER_ENABLED } from '../lib/config'
import { paths } from '../routes'
import { themeForGenre } from '../lib/theme'
import { readLastGame } from '../game/useGameSession'
import StubScreen from '../components/StubScreen'

/** /host: search a show, movie or pack (iOS ShowPickerSheet). */
export function HostSearch() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  return <StubScreen title="Host a game" note={`Search for tonight's show and pick a pack.${q ? ` You searched for "${q}".` : ''} Hosting on the web is almost ready.`} />
}

/** /host/setup?pack=&show=: pattern, draft and invite (iOS game setup). */
export function HostSetup() {
  const [params] = useSearchParams()
  const pack = params.get('pack')
  return <StubScreen title="Set up your game" theme={pack ? themeForGenre(pack) : undefined}
    note="Choose a win pattern, then invite your friends. Hosting on the web is almost ready." />
}

/** /solo/:slug: play a pack on your own. */
export function Solo() {
  const { slug } = useParams()
  return <StubScreen title="Play solo" theme={themeForGenre(slug)} note="Solo play on the web is almost ready." />
}

/** /create: make your own card (iOS CustomBingo + Magic Maker). */
export function CustomCard() {
  return <StubScreen title="Make your own" note={MAGIC_MAKER_ENABLED
    ? 'Build a card square by square, or let Magic Maker draft one for your show. Coming to the web soon.'
    : 'Build a card square by square. Coming to the web soon.'} />
}

/** /templates: packs and saved cards (iOS TemplateGallery). */
export function Templates() {
  return <StubScreen title="Templates" note="Packs and the cards you've saved. Coming to the web soon." />
}

/** /profile (iOS Profile). */
export function Profile() {
  return <StubScreen title="Profile" note="Your name, your games and your settings. Coming to the web soon." />
}

/** /game/:id. Guests play on their invite link; send tonight's game back there. */
export function GameById() {
  const { id } = useParams()
  const last = readLastGame()
  if (last?.gameId && last.gameId === id) return <Navigate to={paths.join(last.code)} />
  return <StubScreen title="Find your game" note="Open the invite link your host sent, or type the game code on the home screen." />
}
