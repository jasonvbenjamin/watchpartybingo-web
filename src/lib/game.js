// Small game helpers shared by every screen (standings, copy, feel).
import { hapticsEnabled, soundEnabled } from './profile'

export const ordinal = (n) => ['1st', '2nd', '3rd'][n] || `${n + 1}th`

export function prettyPattern(p) {
  return { line: 'Line', four_corners: 'Four Corners', x_pattern: 'X', blackout: 'Blackout' }[p] || 'Line'
}

/// THE RANKING RULE, shared by the live leaderboard and the wrap-up standings so
/// they can't drift. Get bingo and you win: winners rank first by claim order
/// (first to bingo = 1st), and a bingo beats ANY point total. Points rank everyone
/// who didn't bingo, and decide the whole game on a no-bingo night. Mirrors iOS
/// LeaderboardEntry.ranks. Rows are { win, score, away }: win is the 0-based
/// claim order or -1 for no bingo.
export function compareStandings(a, b) {
  const aWon = a.win >= 0
  const bWon = b.win >= 0
  if (aWon !== bWon) return aWon ? -1 : 1
  if (aWon && bWon) return a.win - b.win
  if (b.score !== a.score) return b.score - a.score
  return a.away - b.away
}

/** Your place in the bingo order, or -1. */
export function winIndex(winners, uid) {
  return (winners || []).findIndex((w) => (w.user_id || '').toLowerCase() === (uid || '').toLowerCase())
}

/** Join errors in plain words. */
export function humanize(e) {
  const m = (e?.message || '').toLowerCase()
  if (m.includes('recursion')) return 'Server hiccup. Try again in a sec.'
  if (m.includes('not_authenticated')) return 'Could not start your session. Refresh and try again.'
  if (m.includes('not_joinable')) return 'This game is no longer taking new players.'
  if (m.includes('not_found') || m.includes('invalid') || m.includes('no rows')) return "That code didn't match a game."
  if (m.includes('full')) return 'That room is full.'
  if (m.includes('name')) return 'Someone already has that name. Try another.'
  return "Couldn't join. Double-check the code and try again."
}

/** A haptic buzz on phones that support it. */
export function buzz(pattern) { if (!hapticsEnabled()) return; try { navigator.vibrate?.(pattern) } catch { /* unsupported */ } }

/** A short C-E-G chime on bingo. */
export function chime() {
  if (!soundEnabled()) return
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    ;[523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'triangle'; o.frequency.value = f
      o.connect(g); g.connect(ctx.destination)
      const t = ctx.currentTime + i * 0.12
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
      o.start(t); o.stop(t + 0.42)
    })
  } catch { /* ignore */ }
}

/** prefers-reduced-motion, read live. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** "1 pt", "2 pts": the short form, wherever a score sits in a row. */
export const ptsLabel = (n) => `${n ?? 0} ${(n ?? 0) === 1 ? 'pt' : 'pts'}`
/** "1 point", "2 points": the long form, for sentences and labels. */
export const pointsWord = (n) => ((n ?? 0) === 1 ? 'point' : 'points')

/** The room's prize: the games row for everyone; before the column exists (or
 *  if set_game_prize failed) the host still sees the one they typed, kept on
 *  this device as wpb-prize-<id>. Null when there's no prize. */
export function roomPrize(game, isHost = false) {
  const fromRow = typeof game?.prize === 'string' ? game.prize.trim() : ''
  if (fromRow) return fromRow
  if (!isHost || !game?.id) return null
  try { return (localStorage.getItem(`wpb-prize-${game.id}`) || '').trim() || null } catch { return null }
}
