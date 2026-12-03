// The route table. Paths live in routes.js; screens in screens/.
//
// Kept from the old single-page app, on purpose:
//   /join/CODE (and /join/CODE/anything, ?code=CODE) → the join gate, code filled in
//   ?preview=1 on any path, or /preview → the sample board, no backend
//   any unknown path → Home

import { Router, Routes, useLocation, Navigate } from './router'
import { paths } from './routes'
import Home from './screens/Home'
import JoinRoute from './screens/JoinRoute'
import PackPreview from './screens/PackPreview'
import HostSearch from './screens/HostSearch'
import HostSetup from './screens/HostSetup'
import { GameById } from './screens/stubs'
import Solo from './screens/Solo'
import CustomCard from './screens/CustomCard'
import Templates from './screens/Templates'
import CreateFromTemplate from './screens/CreateFromTemplate'
import TropeLibrary from './screens/TropeLibrary'
import Profile from './screens/Profile'

const ROUTES = [
  { path: '/', element: <HomeOrJoin /> },
  { path: '/join', element: <JoinRoute /> },
  { path: '/join/:code/*', element: <JoinRoute /> },
  { path: '/preview/*', element: <JoinRoute preview /> },
  { path: '/game/:id', element: <GameById /> },
  { path: '/pack/:slug', element: <PackPreview /> },
  { path: '/host', element: <HostSearch /> },
  { path: '/host/setup', element: <HostSetup /> },
  { path: '/solo/:slug', element: <Solo /> },
  { path: '/create', element: <CustomCard /> },
  { path: '/templates', element: <Templates /> },
  { path: '/templates/:ref', element: <CreateFromTemplate /> },
  { path: '/tropes', element: <TropeLibrary /> },
  { path: '/profile', element: <Profile /> },
  { path: '*', element: <HomeOrJoin /> },
]

/** `/?code=ABC` was a join link before /join/ABC existed; keep it working. */
function HomeOrJoin() {
  const { search } = useLocation()
  const code = new URLSearchParams(search).get('code')
  if (code?.trim()) return <Navigate to={paths.join(code)} />
  return <Home />
}

function Shell() {
  const { search } = useLocation()
  if (new URLSearchParams(search).get('preview') === '1') return <JoinRoute preview />
  return <Routes routes={ROUTES} />
}

export default function App() {
  return (
    <Router>
      <Shell />
    </Router>
  )
}
