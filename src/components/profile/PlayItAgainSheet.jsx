// "Play it again" (iOS HistorySheet): the shows you've played here, one tap to
// run a show back with the pack you paired it with last time. Remove one with
// its ✕, or Clear the lot. History only lives on this device.

import { useState } from 'react'
import { Sheet } from '../Sheet'
import { useNavigate } from '../../router'
import { paths } from '../../routes'
import { PACK_TOKENS } from '../../lib/packTokens'
import { readRecentShows, removeRecentShow, clearRecentShows, nightsCaption, useProfileVersion } from '../../lib/profile'
import '../../styles/profile.css'

/** Where a replay goes: setup with the last pack, else the pack picker. */
export function replayPath(show) {
  return show.packSlug ? paths.hostSetup({ pack: show.packSlug, show: show.name }) : paths.host(show.name)
}

export function packLabel(slug) {
  const p = PACK_TOKENS.find((x) => x.slug === slug)
  return p ? `${p.emoji} ${p.name}` : null
}

export function ShowThumb({ show, size = 48 }) {
  const [failed, setFailed] = useState(false)
  const pack = PACK_TOKENS.find((x) => x.slug === show.packSlug)
  return (
    <span className="show-thumb" style={{ width: size, height: size * 1.4 }} aria-hidden="true">
      {show.artworkUrl && !failed
        ? <img src={show.artworkUrl} alt="" loading="lazy" onError={() => setFailed(true)} />
        : <span className="show-thumb__emoji" style={{ fontSize: size * 0.5 }}>{pack?.emoji || '📺'}</span>}
    </span>
  )
}

export default function PlayItAgainSheet({ onClose }) {
  useProfileVersion()
  const navigate = useNavigate()
  const shows = readRecentShows()
  const [confirmClear, setConfirmClear] = useState(false)

  return (
    <Sheet onClose={onClose} title="Play it again" className="replay-sheet">
      {shows.length === 0 ? (
        <div className="profile-empty">
          <div className="profile-empty__emoji" aria-hidden="true">🍿</div>
          <strong>Shows you play land here</strong>
          <p>Start a game with a real show attached and it&apos;ll be one tap to run back.</p>
        </div>
      ) : (
        <>
          <ul className="replay-list">
            {shows.map((show) => {
              const pack = packLabel(show.packSlug)
              return (
                <li key={show.id} className="replay-row">
                  <button type="button" className="replay-row__main"
                    aria-label={`Play ${show.name} bingo again`}
                    onClick={() => { onClose(); navigate(replayPath(show)) }}>
                    <ShowThumb show={show} />
                    <span className="replay-row__text">
                      <strong>{show.name}</strong>
                      <span>{nightsCaption(show.playCount)}{pack ? ` · ${pack}` : ''}</span>
                    </span>
                    <span className="replay-row__play" aria-hidden="true">▶</span>
                  </button>
                  <button type="button" className="replay-row__remove" aria-label={`Remove ${show.name}`}
                    onClick={() => removeRecentShow(show.id)}>✕</button>
                </li>
              )
            })}
          </ul>
          {confirmClear ? (
            <div className="replay-clear">
              <p>Removes every show from Play it again. History only lives on this device.</p>
              <button type="button" className="btn2 btn2--destructive btn2--block" onClick={() => { clearRecentShows(); setConfirmClear(false) }}>Clear all</button>
              <button type="button" className="btn2 btn2--secondary btn2--block" onClick={() => setConfirmClear(false)}>Cancel</button>
            </div>
          ) : (
            <button type="button" className="replay-clear__link" onClick={() => setConfirmClear(true)}>Clear history</button>
          )}
        </>
      )}
    </Sheet>
  )
}
