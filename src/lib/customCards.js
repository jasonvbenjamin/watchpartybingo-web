// Custom cards (iOS CustomBingo + SavedCustomCard + CustomCardKit), saved in
// this browser only.
//
// localStorage key `wpb-custom-cards`: an array, newest first, of
//   { id, title, emoji, tropes: [{ emoji, text }], palette: { id, name, accentPrimary, markedSquareColor },
//     seed: "<uint64 decimal>", createdAt: ms, lastPlayedAt: ms|null }
//
// A card plays through the same engine, theme and board as a built-in pack:
// cardToGenre() turns it into a pack-shaped object with slug `custom-<id>`, and
// lib/theme resolveStyle() paints custom decks on the house room in their dab.
//
// For the Hosting agent: getCustomCard(id) / cardToGenre(card) give you the
// tropes and theme for /host/setup?custom=<id> (see hostCustomPath).

import { useEffect, useState } from 'react'
import { PACK_TOKENS } from './packTokens'
import { randomSeed, newGameId } from './engine'
import { CONTENT_SQUARES } from './bingo'

const KEY = 'wpb-custom-cards'
const EVENT = 'wpb-custom-cards-changed'

export const MINIMUM_PROMPTS = CONTENT_SQUARES // 24
export const PROMPT_MAX = 60
const FALLBACK_EMOJIS = ['🎬', '🍿', '📺', '✨', '🎯', '⭐', '🎉', '🔥', '💡', '🎭', '🎪', '🃏']

/** CardPalette.neutral, then one per built-in pack (CardPalette(genre:)). */
export const NEUTRAL_PALETTE = { id: 'neutral', name: 'Neutral', accentPrimary: '#C44DFF', markedSquareColor: '#C44DFF' }
export const PALETTES = [
  NEUTRAL_PALETTE,
  ...PACK_TOKENS.map((p) => ({ id: p.slug, name: p.name, accentPrimary: p.accentPrimary, markedSquareColor: p.markedSquareColor })),
]

// ---- storage ----

export function readCustomCards() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list.filter((c) => c && c.id && Array.isArray(c.tropes)) : []
  } catch { return [] }
}

function writeCards(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    window.dispatchEvent(new Event(EVENT))
    return true
  } catch { return false }
}

export const getCustomCard = (id) => readCustomCards().find((c) => c.id === id) || null

/** Insert or replace by id; newest first. Returns false if storage is full or blocked. */
export function saveCustomCard(card) {
  const list = readCustomCards().filter((c) => c.id !== card.id)
  return writeCards([card, ...list])
}

export function deleteCustomCard(id) {
  return writeCards(readCustomCards().filter((c) => c.id !== id))
}

/** iOS duplicate: same prompts and palette, "<title> Copy", a fresh id and seed. */
export function duplicateCustomCard(id) {
  const card = getCustomCard(id)
  if (!card) return null
  const copy = { ...card, id: newGameId(), title: `${card.title} Copy`, seed: randomSeed(), createdAt: Date.now(), lastPlayedAt: null }
  return saveCustomCard(copy) ? copy : null
}

export function touchPlayed(id) {
  const list = readCustomCards()
  const c = list.find((x) => x.id === id)
  if (!c) return
  c.lastPlayedAt = Date.now()
  writeCards(list)
}

/** React hook: the saved cards, kept fresh across tabs and screens. */
export function useCustomCards() {
  const [cards, setCards] = useState(readCustomCards)
  useEffect(() => {
    const sync = () => setCards(readCustomCards())
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync) }
  }, [])
  return cards
}

// ---- shape ----

export const CUSTOM_PREFIX = 'custom-'
export const isCustomSlug = (slug) => String(slug || '').startsWith(CUSTOM_PREFIX)
export const customIdFromSlug = (slug) => (isCustomSlug(slug) ? slug.slice(CUSTOM_PREFIX.length) : null)

/** CustomCard.makeGenre: a pack-shaped object the whole stack understands. */
export function cardToGenre(card) {
  const palette = card.palette || NEUTRAL_PALETTE
  const tropes = (card.tropes || []).map((t) => ({ emoji: t.emoji, text: t.text, description: null }))
  return {
    id: `${CUSTOM_PREFIX}${card.id}`, slug: `${CUSTOM_PREFIX}${card.id}`,
    name: card.title?.trim() || 'My Card', emoji: card.emoji || '🎬',
    description: 'Your custom bingo card', about: null, knownFor: null,
    theme: { accentPrimary: palette.accentPrimary, markedSquareColor: palette.markedSquareColor },
    markedSquareColor: palette.markedSquareColor,
    tropes, tropeCount: tropes.length, isPremium: false, isCustom: true,
    customCardId: card.id, seed: card.seed,
  }
}

/** Where a saved card is hosted once the web host flow takes custom cards. */
export const hostCustomPath = (id) => `/host/setup?custom=${encodeURIComponent(id)}`

// ---- parsing (CustomBingoViewModel.parseLine) ----

const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null

function firstGrapheme(s) {
  if (segmenter) { for (const { segment } of segmenter.segment(s)) return segment }
  return [...s][0] || ''
}

function isEmojiGrapheme(g) {
  for (const ch of g) {
    const cp = ch.codePointAt(0)
    if (cp > 0x238C && /\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Regional_Indicator}/u.test(ch)) return true
  }
  return false
}

/** Splits an optional leading emoji off a line. An emoji-only line keeps it as text. */
export function parseLine(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return { emoji: null, text: '' }
  const first = firstGrapheme(trimmed)
  if (isEmojiGrapheme(first)) {
    const rest = trimmed.slice(first.length).trim()
    if (rest) return { emoji: first, text: rest }
  }
  return { emoji: null, text: trimmed }
}

/** Every non-empty line resolved to { id, emoji, text } with the fallback emoji cycle. */
export function resolvePrompts(rawText, overrides = {}) {
  const out = []
  for (const line of String(rawText || '').split('\n')) {
    const p = parseLine(line)
    if (!p.text) continue
    const index = out.length
    const text = [...p.text].slice(0, PROMPT_MAX).join('')
    out.push({ id: index, emoji: overrides[p.text] || p.emoji || FALLBACK_EMOJIS[index % FALLBACK_EMOJIS.length], text, key: p.text })
  }
  return out
}

/** Is this string a single emoji? (The emoji picker's free-type field.) */
export const isSingleEmoji = (s) => {
  const t = String(s || '').trim()
  return !!t && firstGrapheme(t) === t && isEmojiGrapheme(t)
}
