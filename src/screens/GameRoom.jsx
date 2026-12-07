// The game shell: the pack's lit room, the top bar, the win banners, and every
// sheet. The body is the Lobby, the Game board, or the Results, by status.

import ThemedRoom from '../components/ThemedRoom'
import SiteFooter from '../components/SiteFooter'
import TileSheet from '../components/game/TileSheet'
import DraftSheet from '../components/game/DraftSheet'
import StatsSheet from '../components/game/StatsSheet'
import PlayersSheet from '../components/game/PlayersSheet'
import WinnerCardSheet from '../components/game/WinnerCardSheet'
import Celebration from '../components/game/Celebration'
import { themeForPayload } from '../lib/theme'
import { ordinal, winIndex } from '../lib/game'
import { SafetyProvider } from '../components/safety/Safety'
import ShareWinButton from '../components/game/ShareWinButton'
import { displayNameFor, useBlockList } from '../lib/safety'
import { FREE_INDEX } from '../lib/bingo'
import { WaveSplash } from '../components/game/SecondWave'
import { WAVE_LINE_BONUS } from '../lib/blowout'
import '../styles/blowout.css'
import Lobby from './Lobby'
import Game from './Game'
import Results from './Results'

export default function GameRoom({ s }) {
  const { game, players, uid, winners, playing, finished, iWon, iPending, myScore, tropes, card, marked } = s
  const theme = themeForPayload(game?.theme, game?.watching)
  const myRank = winIndex(winners, uid)
  useBlockList() // re-render the banners when someone is blocked
  const nameOf = (id, n) => displayNameFor(id, n, uid)

  return (
    <SafetyProvider uid={uid} code={game?.code} selfName={s.name} people={[...players, ...winners]}>
    <ThemedRoom theme={theme} phone className="game">
      <div className="topbar">
        {/* Leaving tells the server, after asking: mid-game this is one tap from losing your card. */}
        <button className="icon-btn" onClick={s.handleHome} aria-label="Leave game">⌂</button>
        <div className="title">
          <div className="name">{game?.watching || 'Watch Party Bingo'}</div>
          <div className="sub">
            {playing && <span className="live-tag">LIVE</span>}
            {playing && <span className="score-chip">⭐ {myScore}</span>}
            <button className="code-pill" onClick={s.share} aria-label={`Share game code ${game?.code}`}>#{game?.code} ⤴</button>
          </div>
          {playing && s.prize && (
            <div className="prize-chip" title={`Playing for: ${s.prize}`}>
              <span aria-hidden="true">🏆</span><span className="prize-chip__text">Playing for: {s.prize}</span>
            </div>
          )}
        </div>
        <button className="people" onClick={() => s.setPlayersOpen((o) => !o)} aria-label="Show players">👥 {players.length || 1}</button>
      </div>

      {iWon && !finished && (
        <div className="win-banner">
          🎉 BINGO{myRank >= 0 ? `, ${ordinal(myRank)} to bingo` : ''}. That spot is locked 🔒.{' '}
          {s.wave ? `Second wave is on: every new line is +${WAVE_LINE_BONUS}.` : <>Kick back, the show&apos;s not over.</>}
          <div style={{ marginTop: 8 }}>
            <ShareWinButton compact kind="primary" card={card} tropes={tropes} marked={marked} pattern={s.pattern} theme={theme}
              playerName={s.name || s.me?.name} showName={game?.watching || game?.show_ref?.name || 'Watch Party Bingo'}
              stats={{ marked: [...marked].filter((x) => x !== FREE_INDEX).length,
                extraTaps: s.me?.extra_taps ?? s.localPts.repeats, points: myScore }} />
          </div>
        </div>
      )}
      {!iWon && winners.length > 0 && !finished && (
        <div className="win-banner quiet" style={{ cursor: 'pointer' }} role="button" tabIndex={0}
          onClick={() => { const w = winners.find((x) => Array.isArray(x.card)); if (w) s.setViewWinner({ ...w, name: nameOf(w.user_id, w.name) }) }}>
          🏆 {nameOf(winners[0]?.user_id, winners[0]?.name)} got bingo{winners.length > 1 ? ` (+${winners.length - 1} more)` : ''}.{' '}
          {s.wave ? `Second wave: your bingo still places, and every line after it is +${WAVE_LINE_BONUS}.` : 'Second place is still up for grabs.'}
        </div>
      )}
      {iPending && (
        <div className="win-banner quiet">🕐 Bingo claim sent. Waiting for the host to confirm.</div>
      )}

      {finished ? <Results s={s} /> : !playing ? <Lobby s={s} /> : <Game s={s} styleId={theme.styleId} />}

      <div className="footer-cta">
        <button className="btn-ghost" style={{ width: 'auto', padding: '12px 22px' }} onClick={() => s.setStatsOpen(true)}>
          Stats &amp; Snaps
        </button>
      </div>
      <div className="wordmark-foot">Watch Party Bingo</div>
      <SiteFooter />

      <input ref={s.fileRef} type="file" accept="image/*" capture="environment"
        style={{ display: 'none' }} onChange={s.onSnapFile} />

      {s.sheet != null && (
        <TileSheet trope={tropes[card[s.sheet]]} styleId={theme.styleId} marked={marked.has(s.sheet)}
          tapCount={s.taps[s.sheet] || 0} finale={s.finaleCells?.has(s.sheet)} onClose={() => s.setSheet(null)}
          onDab={() => s.interact(s.sheet, 'dab')} onSnap={() => s.startSnap(s.sheet)} />
      )}
      {s.draftOpen && (
        <DraftSheet tropes={tropes} styleId={theme.styleId} card={card} want={s.draftWant} avoid={s.draftAvoid} canDraft={s.canDraft}
          wantCap={s.wantCap} avoidCap={s.avoidCap} onToggle={s.toggleDraft} onClose={() => s.setDraftOpen(false)} />
      )}
      {s.statsOpen && (
        <StatsSheet pts={s.localPts} away={s.myAway} marked={marked} me={s.me} snaps={s.snaps} liveOn={s.liveOn}
          onToggleLive={() => s.setLiveOn((v) => !v)} onClose={() => s.setStatsOpen(false)} />
      )}
      {s.playersOpen && (
        <PlayersSheet players={players} pattern={s.pattern} uid={uid} myMarked={marked}
          hostId={game?.host_id} winners={winners} onClose={() => s.setPlayersOpen(false)}
          onViewPlayer={(p) => { s.setPlayersOpen(false); s.openPlayerCard(p) }} />
      )}
      {s.viewWinner && (
        <WinnerCardSheet winner={s.viewWinner} tropes={tropes} styleId={theme.styleId} onClose={() => s.setViewWinner(null)} />
      )}
      {s.won && <Celebration />}
      {s.waveSplash && !s.viewWinner && !finished && (
        <WaveSplash iWon={iWon} winnerName={nameOf(winners[0]?.user_id, winners[0]?.name)} onClose={() => s.setWaveSplash(false)} />
      )}
    </ThemedRoom>
    </SafetyProvider>
  )
}
