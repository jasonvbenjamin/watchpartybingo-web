// Show artwork, ported from iOS Features/Shared/ShowArt.swift + ShowPosterCard:
//   <ShowArtThumb ref={show} w={44} h={62} />   poster, or a TV/film glyph + name
//   <ShowPosterCard show={show} />               shelf tile: poster + title
//   <ShowHeroCard show={show} kicker="Tonight's show" />  the set: blurred poster as
//                                                light, the poster boxed bottom-left
import { useState } from 'react'
import { isMovie, showSubtitle } from '../../lib/shows'
import '../../styles/host.css'

export function ShowArtThumb({ show, w = 44, h = 62, radius = 8, className = '' }) {
  const [failed, setFailed] = useState(false)
  const url = !failed && show?.artworkUrl
  return (
    <span className={`show-thumb ${className}`} style={{ width: w, height: h, borderRadius: radius }} aria-hidden="true">
      {url
        ? <img src={url} alt="" loading="lazy" decoding="async" draggable="false" onError={() => setFailed(true)} />
        : (
          <span className="show-thumb__ph">
            <span className="show-thumb__glyph">{isMovie(show) ? '🎬' : '📺'}</span>
            {w >= 80 && <span className="show-thumb__name">{show?.name}</span>}
          </span>
        )}
    </span>
  )
}

export function ShowPosterCard({ show, width = 104, caption, onClick }) {
  return (
    <button type="button" className="poster-card" style={{ width }} onClick={onClick} aria-label={`Pick ${show.name}`}>
      <ShowArtThumb show={show} w={width} h={Math.round(width * 1.42)} radius={14} />
      <span className="poster-card__name">{show.name}</span>
      {caption && <span className="poster-card__cap">{caption}</span>}
    </button>
  )
}

export function ShowHeroCard({ show, kicker, title, subtitle, pill, height = 176, children }) {
  const [failed, setFailed] = useState(false)
  const meta = subtitle ?? showSubtitle(show)
  return (
    <div className="show-hero" style={{ height }}>
      <div className="show-hero__ambient" aria-hidden="true">
        {show.artworkUrl && !failed
          ? <img src={show.artworkUrl} alt="" onError={() => setFailed(true)} />
          : <span className="show-hero__wash" />}
      </div>
      <div className="show-hero__shade" aria-hidden="true" />
      <div className="show-hero__content">
        <ShowArtThumb show={show} w={Math.round(height * 0.5)} h={Math.round(height * 0.71)} radius={12} className="show-hero__poster" />
        <div className="show-hero__text">
          {kicker && <span className="show-hero__kicker">{kicker}</span>}
          <span className="show-hero__title">{title ?? show.name}</span>
          {meta && <span className="show-hero__meta">{meta}</span>}
        </div>
        {pill && <span className="show-hero__pill">{pill}</span>}
      </div>
      {children && <div className="show-hero__actions">{children}</div>}
    </div>
  )
}
