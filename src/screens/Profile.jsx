// /profile, ported from iOS Features/Profile/ProfileView.swift. One calm page,
// top to bottom: who you are, your record, your shows, a tap-to-recap game
// timeline, Magic Maker, and settings.
//
// The web has no accounts, so you're always "Playing as guest" and the record
// is this browser's (lib/profile.js): multiplayer games are counted as they
// wrap, solo rounds come from lib/history.js. Nothing here talks to the server.

import { useState } from 'react'
import { Link, useNavigate } from '../router'
import { paths, staticPages } from '../routes'
import ThemedRoom from '../components/ThemedRoom'
import SiteFooter from '../components/SiteFooter'
import AppStoreMention, { APP_STORE_URL } from '../components/AppStoreMention'
import { MAGIC_MAKER_ENABLED } from '../lib/config'
import BlockedPlayersSheet from '../components/safety/BlockedPlayersSheet'
import PlayItAgainSheet, { ShowThumb, replayPath } from '../components/profile/PlayItAgainSheet'
import GameRecapSheet, { StatTile } from '../components/profile/GameRecapSheet'
import { NAME_KEY } from '../game/useGameSession'
import { useBlockList } from '../lib/safety'
import { prettyPattern, ptsLabel, pointsWord } from '../lib/game'
import { readSoloHistory, clearSoloHistory } from '../lib/history'
import {
  readGames, readRecentShows, profileStats, nightsCaption, useProfileVersion,
  soundEnabled, hapticsEnabled, setSound, setHaptics,
} from '../lib/profile'
import '../styles/profile.css'

const shortDate = (ms) => (ms ? new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '')

export default function Profile() {
  useProfileVersion()
  const navigate = useNavigate()
  const blocked = useBlockList()
  const [recap, setRecap] = useState(null)
  const [showBlocked, setShowBlocked] = useState(false)
  const [showReplay, setShowReplay] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [soloVersion, setSoloVersion] = useState(0)

  let name = ''
  try { name = (localStorage.getItem(NAME_KEY) || '').trim() } catch { /* private mode */ }
  const games = readGames()
  const solo = readSoloHistory() // re-read on soloVersion bumps
  const stats = profileStats(games)
  const shows = readRecentShows()

  // One merged timeline: watch parties + solo rounds, newest first, top 10.
  const recent = [
    ...games.map((g) => ({ kind: 'mp', key: `mp-${g.gameId}`, date: g.playedAt || 0, game: g })),
    ...solo.map((r, i) => ({ kind: 'solo', key: `solo-${r.id ?? i}`, date: r.playedAt || 0, game: r })),
  ].sort((a, b) => b.date - a.date).slice(0, 10)

  return (
    <ThemedRoom className="screen profile">
      <main className="wrap profile__wrap">
        <div className="profile__nav">
          <Link className="back-link" to={paths.home()}>‹ Home</Link>
          <span className="profile__nav-title">Profile</span>
          <span />
        </div>

        {/* Who you are: a person, not admin. */}
        <header className="profile-head">
          <span className="profile-head__avatar" aria-hidden="true">{name ? name[0].toUpperCase() : '🍿'}</span>
          <span className="profile-head__text">
            <span className="profile-head__name">{name || 'Guest'}</span>
            <span className="profile-head__sub">
              <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor" /><path d="M3.8 21c.6-4.4 4-7 8.2-7s7.6 2.6 8.2 7z" fill="currentColor" /></svg>
              Playing as guest
            </span>
          </span>
          {stats.streak > 0 && (
            <span className="profile-head__streak" aria-label={`${stats.streak} game win streak`}>🔥 {stats.streak}</span>
          )}
        </header>

        <section className="profile-section" aria-labelledby="stats-h">
          <h2 id="stats-h" className="section-head"><span aria-hidden="true">📊</span> Your stats</h2>
          <div className="stat-tiles">
            <StatTile value={stats.played} label="Played" icon="🎮" />
            <StatTile value={stats.wins} label="Wins" icon="🏆" />
            <StatTile value={stats.streak} label="Streak" icon="🔥" />
            <StatTile value={stats.best} label="Best" icon="👑" />
          </div>
        </section>

        {shows.length > 0 && (
          <section className="profile-section" aria-labelledby="shows-h">
            <div className="section-head-row">
              <h2 id="shows-h" className="section-head"><span aria-hidden="true">📺</span> Your shows</h2>
              <button type="button" className="section-link" onClick={() => setShowReplay(true)}>Play it again</button>
            </div>
            <div className="poster-shelf">
              {shows.map((show) => (
                <button type="button" key={show.id} className="poster" onClick={() => navigate(replayPath(show))}
                  aria-label={`Play ${show.name} bingo again`}>
                  <ShowThumb show={show} size={76} />
                  <span className="poster__name">{show.name}</span>
                  <span className="poster__sub">{nightsCaption(show.playCount)}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="profile-section" aria-labelledby="recent-h">
          <h2 id="recent-h" className="section-head"><span aria-hidden="true">🕘</span> Recent games</h2>
          {recent.length === 0 ? (
            <div className="profile-empty profile-empty--card">
              <div className="profile-empty__emoji" aria-hidden="true">🎉</div>
              <strong>No games yet</strong>
              <p>Host, join, or play a solo round and it&apos;ll show up here.</p>
            </div>
          ) : (
            <div className="game-rows">
              {recent.map((r) => <GameRow key={r.key} row={r} onOpen={() => setRecap(r)} />)}
            </div>
          )}
        </section>

        {/* Premium lives in the iPhone app; say what it unlocks and where. */}
        {MAGIC_MAKER_ENABLED && (APP_STORE_URL ? (
          <a className="magic-banner" href={APP_STORE_URL} rel="noopener">
            <MagicBannerBody />
          </a>
        ) : (
          <div className="magic-banner">
            <MagicBannerBody />
          </div>
        ))}
        <AppStoreMention className="profile__appstore" />

        <section className="profile-section" aria-labelledby="settings-h">
          <h2 id="settings-h" className="section-head"><span aria-hidden="true">⚙️</span> Settings</h2>
          <div className="settings-card">
            <ToggleRow label="Sound" icon="🔊" on={soundEnabled()} onChange={setSound} />
            <ToggleRow label="Haptics" icon="📳" on={hapticsEnabled()} onChange={setHaptics} />
            <Link className="settings-row" to={paths.tropes()}>
              <span className="settings-row__icon" aria-hidden="true">📚</span>
              <span className="settings-row__label">Trope Library</span>
              <span className="settings-row__chev" aria-hidden="true">›</span>
            </Link>
            <button type="button" className="settings-row" onClick={() => setShowBlocked(true)}>
              <span className="settings-row__icon" aria-hidden="true">✋</span>
              <span className="settings-row__label">Blocked players</span>
              {blocked.length > 0 && <span className="settings-row__count">{blocked.length}</span>}
              <span className="settings-row__chev" aria-hidden="true">›</span>
            </button>
            <a className="settings-row" href={`${import.meta.env.BASE_URL}${staticPages.support}`} target="_blank" rel="noopener"
              aria-description="Opens help in a new tab">
              <span className="settings-row__icon" aria-hidden="true">❓</span>
              <span className="settings-row__label">Support</span>
              <span className="settings-row__chev" aria-hidden="true">↗</span>
            </a>
          </div>

          {solo.length > 0 && (confirmClear ? (
            <div className="replay-clear">
              <p>Clear solo history? This removes all of your solo game records on this device.</p>
              <button type="button" className="btn2 btn2--destructive btn2--block"
                onClick={() => { clearSoloHistory(); setConfirmClear(false); setSoloVersion((v) => v + 1) }}>Clear all</button>
              <button type="button" className="btn2 btn2--secondary btn2--block" onClick={() => setConfirmClear(false)}>Cancel</button>
            </div>
          ) : (
            <button type="button" className="clear-solo" onClick={() => setConfirmClear(true)}>🗑 Clear solo history</button>
          ))}

          <div className="profile__credits">
            <span>Free to play thanks to your friends at MatchMyLogic.com</span>
            <span>Show data from TheTVDB and TVMaze</span>
          </div>
        </section>
      </main>
      <SiteFooter />

      {recap && <GameRecapSheet recap={{ kind: recap.kind === 'solo' ? 'solo' : 'mp', game: recap.game }} onClose={() => setRecap(null)} />}
      {showBlocked && <BlockedPlayersSheet onClose={() => setShowBlocked(false)} />}
      {showReplay && <PlayItAgainSheet onClose={() => setShowReplay(false)} />}
    </ThemedRoom>
  )
}

function MagicBannerBody() {
  return (
    <>
      <span className="magic-banner__icon" aria-hidden="true">✨</span>
      <span className="magic-banner__text">
        <strong>Magic Maker is in the iPhone app</strong>
        <span>AI bingo cards for any show.</span>
      </span>
      {APP_STORE_URL && <span className="magic-banner__chev" aria-hidden="true">›</span>}
    </>
  )
}

function GameRow({ row, onOpen }) {
  const { kind, game } = row
  const solo = kind === 'solo'
  const title = solo ? (game.title || 'Solo round') : (game.title || `${prettyPattern(game.pattern)} Night`)
  const sub = [prettyPattern(game.pattern)]
  if (!solo && game.players > 1) sub.push(`${game.players} players`)
  if (game.playedAt) sub.push(shortDate(game.playedAt))
  return (
    <button type="button" className="game-row" onClick={onOpen}
      aria-label={`${title}, ${solo ? 'solo, ' : ''}${game.won ? 'won' : 'played'}, ${game.score ?? 0} ${pointsWord(game.score)}`}>
      {solo
        ? <span className="show-thumb" style={{ width: 44, height: 60 }} aria-hidden="true"><span className="show-thumb__emoji" style={{ fontSize: 24 }}>{game.emoji || '🎬'}</span></span>
        : <ShowThumb show={{ artworkUrl: game.showRef?.artworkUrl, packSlug: game.packSlug }} size={44} />}
      <span className="game-row__text">
        <span className="game-row__title">
          <span className="game-row__name">{title}</span>
          {solo && <span className="game-row__solo">Solo</span>}
        </span>
        <span className="game-row__sub">{sub.join(' · ')}</span>
      </span>
      <span className="game-row__score">
        <strong>{ptsLabel(game.score)}</strong>
        {game.won ? <span className="game-row__win">🏆 Win</span> : <span className="game-row__played">Played</span>}
      </span>
      <span className="game-row__chev" aria-hidden="true">›</span>
    </button>
  )
}

function ToggleRow({ label, icon, on, onChange }) {
  return (
    <button type="button" className="settings-row" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="settings-row__icon" aria-hidden="true">{icon}</span>
      <span className="settings-row__label">{label}</span>
      <span className={`switch${on ? ' on' : ''}`} aria-hidden="true"><span /></span>
    </button>
  )
}
