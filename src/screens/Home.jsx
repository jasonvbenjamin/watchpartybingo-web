// The front door, ported from iOS Features/Home/HomeView.swift.
//
// LIVE tag and profile; the wordmark and its promise; a Rejoin banner when a
// game is live tonight; the TV asking guests for their code (most people on
// this page are joining); then hosting, which starts by picking a pack: a
// search for a specific show, category chips, and a grid of pack tiles ending
// in Make your own; a Templates link; the sponsor line. The primary
// message: you can play all of this right here in the browser.

import { useState } from 'react'
import { Link, useNavigate } from '../router'
import { MAGIC_MAKER_ENABLED } from '../lib/config'
import { paths } from '../routes'
import { useGenres, decksIn, DECK_CATEGORIES } from '../lib/genres'
import { readLastGame } from '../game/useGameSession'
import ThemedRoom from '../components/ThemedRoom'
import OnAirTag from '../components/OnAirTag'
import TVSet from '../components/TVSet'
import PackTile, { MakeTile, SpotlightTile, seasonalPick } from '../components/PackTile'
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
  const pick = category === null ? seasonalPick(genres) : null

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
          <form className="join-hero" onSubmit={submitJoin}>
            <span className="tv-hero__kicker">AT A PARTY?</span>
            <h2 className="join-hero__title">Join your friends</h2>
            <label htmlFor="home-code" className="join-hero__body">Type the code your host shared.</label>
            <div className="join-hero__row">
              <input id="home-code" className="join-hero__input" placeholder="WATCH42" value={code} maxLength={12}
                autoCapitalize="characters" autoCorrect="off" spellCheck="false" enterKeyHint="go"
                onChange={(e) => setCode(e.target.value.toUpperCase())} aria-label="Game code" />
              <Button type="submit" kind="gold" disabled={!code.trim()} aria-label="Join game">Join</Button>
            </div>
          </form>
        </TVSet>

        <section className="guide" aria-labelledby="guide-h">
          <div className="guide__head">
            <span className="tv-hero__kicker">HOSTING?</span>
            <RuledHeader><span id="guide-h">Pick a pack</span></RuledHeader>
            <p className="guide__sub">Tap one to start a game for your friends.</p>
          </div>
          <Link to={paths.host()} className="guide__search" aria-label="Search a show or movie to host">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2.6" fill="none" />
              <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            <span>Hosting a specific show? Search it</span>
          </Link>
          <div className="chip-rail" role="toolbar" aria-label="Filter packs">
            <Chip selected={category === null} onClick={() => setCategory(null)}>All</Chip>
            {DECK_CATEGORIES.map((c) => (
              <Chip key={c.id} emoji={c.emoji} selected={category === c.id} onClick={() => setCategory(c.id)}>{c.title}</Chip>
            ))}
          </div>
          <div className="guide__grid">
            {pick && <SpotlightTile genre={pick} />}
            {decksIn(genres, category).filter((g) => g !== pick).map((g) => <PackTile key={g.slug} genre={g} />)}
            {category === null && (
              <MakeTile to={paths.create()} sub={MAGIC_MAKER_ENABLED ? 'Square by square, or Magic Maker' : 'Square by square'} />
            )}
          </div>
        </section>

        <Link to={paths.templates()} className="more-link">
          <span>Templates and saved cards</span>
          <span className="more-link__chev" aria-hidden="true">›</span>
        </Link>

        <AppStoreMention />
        <p className="sponsor">Free to play thanks to your friends at MatchMyLogic.com</p>
      </main>
      <SiteFooter />
      {replayOpen && <PlayItAgainSheet onClose={() => setReplayOpen(false)} />}
    </ThemedRoom>
  )
}

