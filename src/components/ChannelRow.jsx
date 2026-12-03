// One row of Tonight's guide (iOS BroadcastParts ChannelRow): the pack's art on
// its own room colour, the name and size, and a red Host pill.

import { Link } from '../router'
import { PackThumb } from './PackIcon'
import { paths } from '../routes'

export default function ChannelRow({ genre, to = paths.pack(genre.slug), action = 'Host' }) {
  return (
    <Link to={to} className="channel-row panel-lift" aria-label={`${genre.name}, ${genre.tropeCount} tropes`}>
      <PackThumb genre={genre} size={60} />
      <span className="channel-row__text">
        <span className="channel-row__name">{genre.name}</span>
        <span className="channel-row__meta">{genre.tropeCount} tropes</span>
      </span>
      <span className="btn2 btn2--primary btn2--sm" aria-hidden="true">{action}</span>
    </Link>
  )
}
