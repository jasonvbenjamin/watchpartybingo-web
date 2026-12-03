// The front door, ported from iOS Features/Home/HomeView.swift.
//
// LIVE tag and profile; the wordmark and its promise; a Rejoin banner when a
// game is live tonight; the TV with tonight's game and "Host a game"; the code
// row; one search; Tonight's guide (category chips + a row per pack + Make your
// own); the utility row; the sponsor line. The primary message: you can play
// all of this right here in the browser.

import { useState } from 'react'
import { Link, useNavigate } from '../router'
import { MAGIC_MAKER_ENABLED } from '../lib/config'
import { paths } from '../routes'
import { useGenres, decksIn, DECK_CATEGORIES } from '../lib/genres'
import { readLastGame } from '../game/useGameSession'
import ThemedRoom from '../components/ThemedRoom'
import OnAirTag from '../components/OnAirTag'
import TVSet from '../components/TVSet'
import MiniBingoCard from '../components/MiniBingoCard'
import ChannelRow from '../components/ChannelRow'
import Chip from '../components/Chip'
import RuledHeader from '../components/RuledHeader'
import RoundIconButton from '../components/RoundIconButton'
import Button from '../components/Button'
import SiteFooter from '../components/SiteFooter'
import AppStoreMention from '../components/AppStoreMention'
import PlayItAgainSheet from '../components/profile/PlayItAgainSheet'

export default function Home() {
  const navigate = useNavigate()
  const { genres } = useGenres()
  const [category, setCategory] = useState(null)
  const [code, setCode] = useState('')
  const [last] = useState(readLastGame)
  const [replayOpen, setReplayOpen] = useState(false)

  const submitJoin = (e) => {
    e?.preventDefault()
    const c = code.trim().toUpperCase().replace(/\s+/g, '')
    if (c) navigate(paths.join(c))
  }

  return (
    <ThemedRoom className="screen home">
      <div className="home__fade" aria-hidden="true" />
      <main className="wrap home__wrap">
        <div className="home__top">
          <OnAirTag />
          <span className="home__top-actions">
          <RoundIconButton label="Play it again" onClick={() => setReplayOpen(true)}>
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
              <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4.5H8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            </svg>
          </RoundIconButton>
          <RoundIconButton label="Profile" to={paths.profile()}>
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
              <circle cx="12" cy="8" r="4.2" fill="currentColor" />
              <path d="M3.8 21c.6-4.4 4-7 8.2-7s7.6 2.6 8.2 7z" fill="currentColor" />
            </svg>
          </RoundIconButton>
          </span>
        </div>

        <header className="home__masthead">
          <h1 className="wordmark-xl">Watch Party Bingo</h1>
          <p className="home__promise">Your show. Your friends. One card.</p>
        </header>

        {last && (
          <Link to={paths.join(last.code)} className="rejoin panel-lift" aria-label="Rejoin your active game">
            <span className="rejoin__dot" aria-hidden="true" />
            <span className="rejoin__text">Rejoin your game</span>
            <span className="rejoin__code">{last.code}</span>
            <span className="rejoin__chev" aria-hidden="true">›</span>
          </Link>
        )}

        <TVSet>
          <div className="tv-hero">
            <MiniBingoCard size={124} />
            <div className="tv-hero__copy">
              <span className="tv-hero__kicker">ON TONIGHT</span>
              <h2 className="tv-hero__title">Host a game</h2>
              <p className="tv-hero__body">Pick a show, grab your friends, and play right here in your browser.</p>
              <Button to={paths.host()} size="md" className="tv-hero__cta" icon={<TvSparkle />}>Host a game</Button>
            </div>
          </div>
        </TVSet>

        <form className="code-row panel-lift" onSubmit={submitJoin}>
          <label htmlFor="home-code" className="code-row__label">Got a code?</label>
          <input id="home-code" className="code-row__input" placeholder="WATCH42" value={code} maxLength={12}
            autoCapitalize="characters" autoCorrect="off" spellCheck="false" enterKeyHint="go"
            onChange={(e) => setCode(e.target.value.toUpperCase())} aria-label="Game code" />
          <Button type="submit" kind="gold" disabled={!code.trim()} aria-label="Join game">Join</Button>
        </form>

        <Link to={paths.host()} className="search-bar panel-lift" aria-label="Find tonight's show">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2.6" fill="none" />
            <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span>Search a show, movie or pack</span>
        </Link>

        <section className="guide" aria-labelledby="guide-h">
          <RuledHeader><span id="guide-h">Tonight&apos;s guide</span></RuledHeader>
          <div className="chip-rail" role="toolbar" aria-label="Filter packs">
            <Chip selected={category === null} onClick={() => setCategory(null)}>All</Chip>
            {DECK_CATEGORIES.map((c) => (
              <Chip key={c.id} emoji={c.emoji} selected={category === c.id} onClick={() => setCategory(c.id)}>{c.title}</Chip>
            ))}
          </div>
          <div className="guide__rows">
            {decksIn(genres, category).map((g) => <ChannelRow key={g.slug} genre={g} />)}
            {category === null && (
              <Link to={paths.create()} className="make-row" aria-label="Make your own pack">
                <span className="make-row__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="24" height="24">
                    <path d="M4 20 15 9m-2-2 4 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                    <path d="M18 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9zM8 3l.6 1.4L10 5l-1.4.6L8 7l-.6-1.4L6 5l1.4-.6z" fill="currentColor" />
                  </svg>
                </span>
                <span className="make-row__text">
                  <span className="make-row__title">Make your own</span>
                  <span className="make-row__sub">{MAGIC_MAKER_ENABLED ? 'Square by square, or Magic Maker' : 'Square by square'}</span>
                </span>
              </Link>
            )}
          </div>
        </section>

        <nav className="utility-row" aria-label="More">
          <Link to={paths.create()} className="utility-tile">
            <span aria-hidden="true">✎</span> Create
          </Link>
          <Link to={paths.templates()} className="utility-tile">
            <span aria-hidden="true">❏</span> Templates
          </Link>
        </nav>

        <AppStoreMention />
        <p className="sponsor">Free to play thanks to your friends at MatchMyLogic.com</p>
      </main>
      <SiteFooter />
      {replayOpen && <PlayItAgainSheet onClose={() => setReplayOpen(false)} />}
    </ThemedRoom>
  )
}

function TvSparkle() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="13" rx="3" stroke="currentColor" strokeWidth="2.2" fill="none" />
      <path d="M8 3.2 12 6l4-2.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M12 9.3l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="currentColor" />
    </svg>
  )
}
