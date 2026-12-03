// The content filter for anything other players will read (host name, game
// title, prize), ported from iOS Features/Shared/Safety.swift ContentFilter.
//
// MERGE NOTE: the Profile/safety lane is porting the same filter as
// `ContentFilter` in src/lib/safety.js with this exact API (isClean, limit,
// nameLimit, titleLimit, nameMessage). When both land, point imports of this
// file at safety.js and delete this one.

const SUBSTITUTIONS = {
  '@': 'a', 4: 'a', 0: 'o', 1: 'i', '!': 'i', '|': 'i', 3: 'e', $: 's', 5: 's', 7: 't', 8: 'b',
}

/** Any word STARTING with one of these is blocked. Only stems no innocent word begins with. */
const BLOCKED_STEMS = ['fuck', 'cunt', 'motherf', 'bitch', 'whore', 'shithead', 'asshole', 'dickhead']

/** Whole words. Mild TV words ("hell", "damn") and real names are left out on purpose. */
const BLOCKED_WORDS = new Set([
  'fck', 'fcuk', 'phuck', 'fukc', 'fuk', 'fuker', 'fuking', 'fukin',
  'shit', 'shits', 'shitty', 'shitter', 'bullshit', 'horseshit', 'sht',
  'bitches', 'biatch', 'bastard', 'bastards',
  'cunts', 'twat', 'twats', 'wanker', 'wankers', 'prick', 'pricks',
  'dumbass', 'jackass', 'asshat', 'arsehole', 'asswipe',
  'cock', 'cocks', 'cocksucker', 'dildo', 'dildos', 'jizz', 'cumshot',
  'pussy', 'tits', 'titties', 'blowjob', 'handjob', 'porn', 'porno',
  'slut', 'sluts', 'slutty', 'skank', 'hoe', 'hoes', 'thot',
  'rape', 'rapist', 'raped', 'molest', 'pedo', 'pedophile',
  'nigger', 'niggers', 'nigga', 'niggas', 'nigguh',
  'fag', 'fags', 'faggot', 'faggots', 'tranny', 'trannies',
  'shemale', 'retard', 'retards', 'retarded', 'spaz',
  'spic', 'spics', 'wetback', 'beaner', 'chink', 'chinks', 'gook', 'gooks',
  'kike', 'kikes', 'coon', 'coons', 'jigaboo', 'porchmonkey', 'towelhead',
  'raghead', 'paki', 'pakis', 'wop', 'dago', 'kkk',
])

const isBlockedWord = (w) => BLOCKED_WORDS.has(w) || BLOCKED_STEMS.some((s) => w.startsWith(s))
const collapseRepeats = (w) => w.replace(/(.)\1+/gu, '$1')

export const ContentFilter = {
  nameLimit: 24,
  titleLimit: 40,
  nameMessage: "Let's keep it friendly. Try a different name.",

  tokens(text) {
    const lowered = String(text || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    let mapped = ''
    for (const ch of lowered) mapped += SUBSTITUTIONS[ch] ?? ch
    return mapped.split(/[^\p{L}]+/u).filter(Boolean)
  },

  isClean(text) {
    for (const token of ContentFilter.tokens(text)) {
      if (isBlockedWord(token)) return false
      const collapsed = collapseRepeats(token)
      if (collapsed !== token && isBlockedWord(collapsed)) return false
    }
    return true
  },

  /** Keep text to `limit` characters (by character, not UTF-16 unit). */
  limit(text, limit) {
    const chars = Array.from(String(text ?? ''))
    return chars.length > limit ? chars.slice(0, limit).join('') : String(text ?? '')
  },
}

export default ContentFilter
