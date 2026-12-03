// The Show Card (iOS ShowCardView, trimmed for the web): the poster, the
// basics, the synopsis and the cast, so a host can peek before committing.
// "Play bingo" drops the card and stages the show.

import { useEffect, useState } from 'react'
import { Sheet } from '../Sheet'
import Button from '../Button'
import { ShowArtThumb } from './ShowArt'
import { isMovie, showDetail, showSubtitle } from '../../lib/shows'
import '../../styles/host.css'

export default function ShowCardSheet({ show, onClose, onPlay }) {
  const [detail, setDetail] = useState(undefined) // undefined = loading, null = none
  useEffect(() => {
    let on = true
    showDetail(show).then((d) => { if (on) setDetail(d || null) }).catch(() => on && setDetail(null))
    return () => { on = false }
  }, [show])

  const facts = [isMovie(show) ? 'Movie' : 'TV', detail?.year || show.year, detail?.network || show.network,
    detail?.runtime ? `${detail.runtime} min` : null, detail?.rating].filter(Boolean)

  return (
    <Sheet onClose={onClose} title={show.name} className="show-sheet">
      <div className="show-sheet__head">
        <ShowArtThumb show={show} w={96} h={136} radius={12} />
        <div className="show-sheet__facts">
          <span className="dim tiny">{facts.join(' · ') || showSubtitle(show)}</span>
          {detail?.genres?.length > 0 && (
            <span className="show-sheet__genres">
              {detail.genres.map((g) => <span key={g} className="known-chip">{g}</span>)}
            </span>
          )}
        </div>
      </div>
      {detail === undefined && <p className="dim tiny">Loading the details…</p>}
      {detail?.overview && <p className="show-sheet__overview">{detail.overview}</p>}
      {detail === null && <p className="dim tiny">No synopsis for this one yet. It still plays great.</p>}
      {detail?.cast?.length > 0 && (
        <>
          <h3 className="setup-label">Cast</h3>
          <div className="show-sheet__cast">
            {detail.cast.slice(0, 10).map((c) => (
              <span key={`${c.name}${c.character}`} className="show-sheet__person">
                <b>{c.name}</b>{c.character && <span className="dim tiny"> as {c.character}</span>}
              </span>
            ))}
          </div>
        </>
      )}
      {onPlay && <Button block onClick={onPlay} icon="▶">Play bingo</Button>}
    </Sheet>
  )
}
