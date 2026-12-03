// The on-device safety kit, ported 1:1 from iOS Features/Shared/Safety.swift
// (App Review 1.2): a block list, a profanity filter for anything other players
// will read, and a report composer that hands a prefilled email to the Mail app.
// All client-side: blocking hides a player's photos and name on THIS browser
// only, and nothing here talks to the server.
//
//   import { blockList, useBlockList, ContentFilter, ReportComposer } from '../lib/safety'
//   ContentFilter.isClean(name) || setError(ContentFilter.nameMessage)

import { useSyncExternalStore } from 'react'

// MARK: - Block list

/** localStorage key. Same shape as iOS "wpb.blocked": [{ id, name }], oldest first. */
export const BLOCKED_KEY = 'wpb-blocked'
/** Shown in place of a blocked player's display name in every list. */
export const BLOCKED_PLACEHOLDER = 'Blocked player'

function readEntries() {
  try {
    const parsed = JSON.parse(localStorage.getItem(BLOCKED_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.id === 'string') : []
  } catch { return [] }
}

let entries = readEntries()
const listeners = new Set()
const emit = () => listeners.forEach((fn) => fn())

function persist() {
  try { localStorage.setItem(BLOCKED_KEY, JSON.stringify(entries)) } catch { /* private mode: in-memory only */ }
  emit()
}

// Another tab blocked someone: pick it up here too.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === BLOCKED_KEY) { entries = readEntries(); emit() }
  })
}

export const blockList = {
  get entries() { return entries },
  isBlocked(id) {
    const key = String(id || '').toLowerCase()
    return !!key && entries.some((e) => e.id === key)
  },
  block(id, name) {
    const key = String(id || '').toLowerCase()
    if (!key) return
    const clean = String(name || '').trim()
    const i = entries.findIndex((e) => e.id === key)
    if (i >= 0) {
      if (clean) entries = entries.map((e, j) => (j === i ? { ...e, name: clean } : e))
    } else {
      entries = [...entries, { id: key, name: clean || 'Player' }]
    }
    persist()
  },
  unblock(id) {
    const key = String(id || '').toLowerCase()
    entries = entries.filter((e) => e.id !== key)
    persist()
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
}

/** The blocked entries, live. Re-renders the caller on every block/unblock. */
export function useBlockList() {
  return useSyncExternalStore(blockList.subscribe, () => entries, () => entries)
}

/** True when this browser blocked the player. Never true for yourself. */
export function isBlockedFor(userId, selfId) {
  const k = String(userId || '').toLowerCase()
  if (!k || k === String(selfId || '').toLowerCase()) return false
  return blockList.isBlocked(k)
}

/** The name to show for a player: "Blocked player" once blocked. */
export function displayNameFor(userId, name, selfId) {
  return isBlockedFor(userId, selfId) ? BLOCKED_PLACEHOLDER : name
}

// MARK: - Content filter

const SUBSTITUTIONS = {
  '@': 'a', 4: 'a',
  0: 'o',
  1: 'i', '!': 'i', '|': 'i',
  3: 'e',
  $: 's', 5: 's',
  7: 't',
  8: 'b',
}

/// Any word STARTING with one of these is blocked (fucking, cunts, niggas…).
/// Only stems that never begin an innocent English word.
/// ("fuk" would catch Fukushima, "nigg" niggle, "retard" fire retardant.)
const BLOCKED_STEMS = [
  'fuck', 'cunt', 'motherf', 'bitch', 'whore', 'shithead', 'asshole', 'dickhead',
]

/// Whole words, the same list as Safety.swift. Mild words people use about TV
/// ("hell", "damn", "crap") and words that are also names or real titles
/// ("dick", "ass", "Van Dyke", "Hitler" documentaries) are left out on purpose.
const BLOCKED_WORDS = new Set([
  // Profanity
  'fck', 'fcuk', 'phuck', 'fukc', 'fuk', 'fuker', 'fuking', 'fukin',
  'shit', 'shits', 'shitty', 'shitter', 'bullshit', 'horseshit', 'sht',
  'bitches', 'biatch', 'bastard', 'bastards',
  'cunts', 'twat', 'twats', 'wanker', 'wankers', 'prick', 'pricks',
  'dumbass', 'jackass', 'asshat', 'arsehole', 'asswipe',
  'cock', 'cocks', 'cocksucker', 'dildo', 'dildos', 'jizz', 'cumshot',
  'pussy', 'tits', 'titties', 'blowjob', 'handjob', 'porn', 'porno',
  'slut', 'sluts', 'slutty', 'skank', 'hoe', 'hoes', 'thot',
  'rape', 'rapist', 'raped', 'molest', 'pedo', 'pedophile',
  // Slurs
  'nigger', 'niggers', 'nigga', 'niggas', 'nigguh',
  'fag', 'fags', 'faggot', 'faggots', 'tranny', 'trannies',
  'shemale', 'retard', 'retards', 'retarded', 'spaz',
  'spic', 'spics', 'wetback', 'beaner', 'chink', 'chinks', 'gook', 'gooks',
  'kike', 'kikes', 'coon', 'coons', 'jigaboo', 'porchmonkey', 'towelhead',
  'raghead', 'paki', 'pakis', 'wop', 'dago', 'kkk',
])

const isBlockedWord = (w) => BLOCKED_WORDS.has(w) || BLOCKED_STEMS.some((s) => w.startsWith(s))

/** "fuuuck" → "fuck". */
const collapseRepeats = (w) => w.replace(/(.)\1+/gu, '$1')

/**
 * A compact English profanity + slur filter for text other players will see
 * (display names, game titles, "watching", prizes). Whole-word and
 * case-insensitive, and it sees through simple letter swaps (@ for a, 0 for o,
 * 1 for i, 3 for e, $ for s). A friendly guardrail, not a moderation system.
 */
export const ContentFilter = {
  /** Max characters for a player's display name. */
  nameLimit: 24,
  /** Max characters for a game title, "watching" line, or prize. */
  titleLimit: 40,
  nameMessage: "Let's keep it friendly. Try a different name.",

  /** Lowercased words with look-alike characters swapped back to letters. */
  tokens(text) {
    const lowered = String(text || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    let mapped = ''
    for (const ch of lowered) mapped += SUBSTITUTIONS[ch] ?? ch
    return mapped.split(/[^\p{L}]+/u).filter(Boolean)
  },

  /** True when the text has no blocked words. */
  isClean(text) {
    for (const token of ContentFilter.tokens(text)) {
      if (isBlockedWord(token)) return false
      const collapsed = collapseRepeats(token)
      if (collapsed !== token && isBlockedWord(collapsed)) return false
    }
    return true
  },

  /** Keep typed or pasted text to `limit` characters (counted by character, not UTF-16 unit). */
  limit(text, limit) {
    const chars = Array.from(String(text ?? ''))
    return chars.length > limit ? chars.slice(0, limit).join('') : String(text ?? '')
  },
}

// MARK: - Report composer

/** Builds the prefilled report email. Reports go to the team inbox; there is no
 *  server-side report queue in 1.0. */
export const ReportComposer = {
  address: 'team@lovefromlosfeliz.com',

  /** report: { gameCode, reporterName, playerName?, playerId?, snapId?, snapPath? } */
  subject(report) {
    return `Report: Watch Party Bingo game ${report.gameCode ? report.gameCode : '(no code)'}`
  },

  body(report) {
    const lines = []
    if (report.snapId != null || report.snapPath != null) {
      lines.push('Reporting a photo')
      if (report.snapId != null) lines.push(`Photo id: ${report.snapId}`)
      if (report.snapPath != null) lines.push(`Photo path: ${report.snapPath}`)
      if (report.playerName != null) lines.push(`Taken by: ${report.playerName}`)
    } else {
      lines.push('Reporting a player')
      lines.push(`Player name: ${report.playerName ?? 'Unknown'}`)
    }
    if (report.playerId != null) lines.push(`Player id: ${report.playerId}`)
    lines.push(`Game code: ${report.gameCode ? report.gameCode : 'Unknown'}`)
    lines.push(`Reported by: ${report.reporterName ? report.reporterName : 'Unknown'}`)
    lines.push('')
    lines.push('What happened:')
    lines.push('')
    return lines.join('\n')
  },

  /** A mailto: URL with the subject and body filled in. */
  mailURL(report) {
    const q = encodeURIComponent
    return `mailto:${ReportComposer.address}?subject=${q(ReportComposer.subject(report))}&body=${q(ReportComposer.body(report))}`
  },
}
