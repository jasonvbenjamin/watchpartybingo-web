// Pack themes, ported 1:1 from iOS DesignSystem/GameTheme.swift.
//
// Every pack has a PaperStyle (its printed identity). The live "Broadcast
// night" look derives the stage from it: a deep room in the pack's hue, raised
// tiles a brighter cut of the same hue, and lit squares in the pack's own dab
// colour. Same table, same arithmetic as the app, so the web board matches the
// phone to the hex.
//
// Usage:
//   const t = themeForGenre(slug)                 // a pack from the guide
//   const t = themeForPayload(game.theme, name)   // a live game row's theme blob
//   <div style={themeStyle(t)}> ... </div>        // CSS custom properties
// `t.styleId` is the pack id used for trope art lookups.

import { atBrightness, contrastingText, isHex, mix, withAlpha as hexA } from './color'
import { PACK_TOKENS } from './packTokens'

const NIGHT = '#0E0C0A'
const LEGACY_PURPLE = '#C44DFF' // old Magic Maker placeholder, never a real choice

function style(id, paper, ink, dab, ornaments, extra = {}) {
  return { id, paper, card: '#FBF6EC', ink, dab, gold: '#F0B429', ornaments, forcesDark: false, stageInk: null, ...extra }
}

/** The house room: indigo, lit gold. Also the base for custom packs. */
export const NEWSPRINT = style('newsprint', '#F1E9DA', '#1F4D3A', '#FFC83D', ['star.fill', 'sparkle'], { stageInk: '#4A3BD6' })

/** PaperStyle.table, verbatim. */
export const PAPER_STYLES = Object.fromEntries([
  style('live-football', '#EFE6D1', '#1F4D3A', '#E2482D', ['football.fill', 'flag.fill'], { stageInk: '#1B3A8C' }),
  style('live-basketball', '#F2E4D0', '#1E2A44', '#E8742A', ['basketball.fill', 'trophy.fill']),
  style('live-baseball', '#F1E8D6', '#1D3557', '#C8341C', ['baseball.fill', 'star.fill']),
  style('live-soccer', '#E8EBDB', '#1E4A35', '#E2482D', ['soccerball', 'flag.checkered']),
  style('dating-show', '#F6E3DF', '#7A1F33', '#E0466A', ['heart.fill', 'sparkles'], { gold: '#E8B33A' }),
  style('reality-royalty', '#F3E5D9', '#4A1D52', '#C9349A', ['crown.fill', 'sparkles'], { gold: '#E8B33A' }),
  style('island-survival', '#EAE6D0', '#1F5E55', '#E8742A', ['sun.max.fill', 'leaf.fill']),
  style('cooking-competition', '#F3E6D2', '#6E2B1A', '#E2482D', ['fork.knife', 'flame.fill']),
  style('home-makeover', '#ECE5D7', '#2F4858', '#E08A2E', ['house.fill', 'hammer.fill']),
  style('holiday-romance', '#F3E4D5', '#1F4D3A', '#C8341C', ['snowflake', 'heart.fill'], { gold: '#D4A23A' }),
  style('horror-movies', '#E9E1D6', '#5E1414', '#B3261E', ['eye.fill', 'moon.fill'], { gold: '#C9A13B', forcesDark: true }),
  style('rom-coms', '#F7E6E3', '#A12C45', '#F06C8A', ['heart.fill', 'sparkle']),
  style('sci-fi-fantasy', '#E6E6EC', '#26305E', '#2E8C9A', ['sparkles', 'moon.stars.fill'], { gold: '#E8B33A' }),
  style('action-spy', '#E8E5DC', '#1C1C1C', '#D7262C', ['scope', 'bolt.fill']),
  style('animated-family', '#F6EBD2', '#1E5FA8', '#E8503A', ['star.fill', 'balloon.fill'], { gold: '#F6C543' }),
  style('crime-procedural', '#E6E4DE', '#2B3A4A', '#E0B23C', ['magnifyingglass', 'doc.text.fill'], { gold: '#E0B23C', forcesDark: true }),
  style('medical-drama', '#E6EDE8', '#1D5C63', '#D6455D', ['cross.case.fill', 'heart.text.square.fill']),
  style('sitcoms', '#F5ECD4', '#8A3B12', '#E8742A', ['sofa.fill', 'cup.and.saucer.fill']),
  style('soap-opera', '#F4E2E5', '#6B1F4A', '#C2307A', ['wineglass.fill', 'theatermasks.fill'], { gold: '#E8B33A' }),
  style('true-crime', '#E8E1D6', '#3A2A1E', '#C8341C', ['magnifyingglass', 'paperclip'], { gold: '#D9A93A', forcesDark: true }),
  style('cable-news', '#E9E8E3', '#1B2E5A', '#C8341C', ['tv.fill', 'mic.fill']),
  style('award-shows', '#F1E6CF', '#1B1714', '#C99A2E', ['trophy.fill', 'star.fill'], { gold: '#E2B33F' }),
].map((s) => [s.id, s]))

/** Derived stage colours (PaperStyle computed vars). */
export function stageOf(s) {
  const hue = s.stageInk || s.ink
  return {
    darkPaper: mix(s.ink, NIGHT, 0.80),
    darkCard: mix(s.ink, NIGHT, 0.64),
    darkInk: mix(s.paper, s.ink, 0.12),
    stageRoom: atBrightness(hue, 0.17, 0.75),
    stageCard: atBrightness(hue, 0.26, 0.66),
    stageTile: atBrightness(hue, 0.34, 0.62),
    stageEdge: atBrightness(hue, 0.10, 0.75),
    thumbGlow: atBrightness(hue, 0.62, 0.7),
    litEdge: mix(s.dab, '#000000', 0.45),
  }
}

/** PaperStyle.closest(toName:): keyword match for free-text names (shows, custom packs). */
const NAME_RULES = [
  ['live-football', ['football', 'nfl', 'super bowl', 'gridiron']],
  ['live-basketball', ['basketball', 'nba', 'hoops', 'march madness']],
  ['live-baseball', ['baseball', 'mlb', 'world series']],
  ['live-soccer', ['soccer', 'premier league', 'world cup', 'mls', 'fútbol']],
  ['dating-show', ['bachelor', 'love island', 'dating', 'love is blind', 'rose']],
  ['reality-royalty', ['housewives', 'kardashian', 'reunion', 'real housewives', 'vanderpump']],
  ['island-survival', ['survivor', 'island', 'naked and afraid', 'alone']],
  ['cooking-competition', ['chef', 'bake', 'baking', 'kitchen', 'cook', 'food']],
  ['home-makeover', ['house', 'home', 'flip', 'fixer', 'renovat']],
  ['holiday-romance', ['christmas', 'holiday', 'hallmark', 'noel']],
  ['horror-movies', ['horror', 'scream', 'halloween', 'haunt', 'conjuring', 'zombie', 'walking dead']],
  ['rom-coms', ['rom-com', 'romcom', 'romance', 'love']],
  ['sci-fi-fantasy', ['star wars', 'star trek', 'dragon', 'throne', 'lord of the rings', 'sci-fi', 'fantasy', 'doctor who', 'stranger things']],
  ['action-spy', ['bond', 'mission', 'spy', 'fast', 'action', 'john wick', 'reacher']],
  ['animated-family', ['pixar', 'disney', 'animated', 'simpsons', 'bluey', 'cartoon']],
  ['crime-procedural', ['law & order', 'law and order', 'csi', 'ncis', 'criminal minds', 'detective', 'police']],
  ['medical-drama', ["grey's", 'greys', 'hospital', 'er ', 'house m.d', 'the pitt', 'medical']],
  ['sitcoms', ['office', 'friends', 'seinfeld', 'sitcom', 'brooklyn', 'parks and rec', 'abbott']],
  ['soap-opera', ['days of our lives', 'general hospital', 'bold and the beautiful', 'soap', 'young and the restless']],
  ['true-crime', ['dateline', 'true crime', 'murder', 'making a murderer', '48 hours']],
  ['cable-news', ['news', 'debate', 'election', 'cnn', 'fox', 'msnbc']],
  ['award-shows', ['oscar', 'emmy', 'grammy', 'golden globe', 'awards', 'tony']],
]
export function closestStyle(name) {
  const n = String(name || '').toLowerCase()
  if (!n) return null
  for (const [id, words] of NAME_RULES) if (words.some((w) => n.includes(w))) return PAPER_STYLES[id]
  return null
}

/** PaperStyle.resolve(for:): built-in by slug, custom decks on newsprint in their dab, else by name. */
export function resolveStyle({ slug, name, markedSquareColor } = {}) {
  if (slug && PAPER_STYLES[slug]) return PAPER_STYLES[slug]
  if (slug && slug.startsWith('custom-')) {
    return isHex(markedSquareColor) ? { ...NEWSPRINT, dab: markedSquareColor } : NEWSPRINT
  }
  return closestStyle(name) || NEWSPRINT
}

/**
 * The theme blob on a game row has no genre id. iOS matches it back to a
 * built-in pack by its tokens (accentPrimary + markedSquareColor); `PACK_TOKENS`
 * carries those for every built-in (see genres.js). No match: closest by the
 * game's name, else newsprint in the blob's dab colour.
 */
export function styleForPayload(payload, name) {
  if (payload) {
    const ap = String(payload.accentPrimary || '').toLowerCase()
    const ms = String(payload.markedSquareColor || '').toLowerCase()
    const hit = PACK_TOKENS.find((p) => p.accentPrimary.toLowerCase() === ap && p.markedSquareColor.toLowerCase() === ms)
    if (hit && PAPER_STYLES[hit.slug]) return PAPER_STYLES[hit.slug]
  }
  let s = closestStyle(name) || NEWSPRINT
  if (s.id === 'newsprint' && payload && isHex(payload.markedSquareColor)
    && payload.markedSquareColor.toUpperCase() !== LEGACY_PURPLE) {
    s = { ...s, dab: payload.markedSquareColor }
  }
  return s
}

/** GameTheme(style:): the runtime token set every screen reads. */
export function gameTheme(s = NEWSPRINT, { name = 'Watch Party', emoji = '🎬' } = {}) {
  const st = stageOf(s)
  return {
    name, emoji,
    styleId: s.id,
    forcesDark: true,
    ornaments: s.ornaments,
    // Paper names kept for parity with iOS call sites.
    paper: st.stageRoom,
    card: st.stageCard,
    cardInk: '#F6F2FF',
    ink: '#FFF6E0',
    bar: st.stageTile,
    barText: '#FFF6E0',
    dab: s.dab,
    gold: s.gold,
    goldText: contrastingText(s.gold),
    // Stage (the live board).
    room: st.stageRoom,
    tile: st.stageTile,
    tileEdge: st.stageEdge,
    tileText: '#FFFFFF',
    lit: s.dab,
    litEdge: st.litEdge,
    litText: contrastingText(s.dab),
    thumbGlow: st.thumbGlow,
  }
}

export const WATCH_PARTY = gameTheme(NEWSPRINT)

export const themeForGenre = (genre) => {
  const g = typeof genre === 'string' ? { slug: genre } : (genre || {})
  return gameTheme(resolveStyle(g), { name: g.name, emoji: g.emoji })
}
export const themeForPayload = (payload, name) => gameTheme(styleForPayload(payload, name), { name })

/**
 * CSS custom properties for a themed subtree. StageCanvas: the room, a soft
 * spotlight of the tile hue falling from above, and a faint wash of lit colour.
 */
export function themeStyle(t = WATCH_PARTY) {
  return {
    '--room': t.room,
    '--tile': t.tile,
    '--tile-edge': t.tileEdge,
    '--tile-text': t.tileText,
    '--lit': t.lit,
    '--lit-edge': t.litEdge,
    '--lit-text': t.litText,
    '--pack-gold': t.gold,
    '--pack-gold-text': t.goldText,
    '--stage-card': t.card,
    '--thumb-glow': t.thumbGlow,
    '--bg-game': `radial-gradient(75% 60% at 50% -5%, ${hexA(t.lit, 0.16)} 0%, ${hexA(t.lit, 0)} 100%),`
      + ` radial-gradient(110% 75% at 50% 0%, ${hexA(t.tile, 0.9)} 0%, ${hexA(t.tile, 0)} 100%), ${t.room}`,
    // Legacy alias: older CSS reads --marked for the lit colour.
    '--marked': t.lit,
  }
}

/** Back-compat for the old call shape: themeVars(game.theme, game.watching). */
export const themeVars = (payload, name) => themeStyle(themeForPayload(payload, name))

