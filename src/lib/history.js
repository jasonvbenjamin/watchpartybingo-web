// Solo game history (iOS SoloGameRecord), saved in this browser only.
// Informational: it never feeds competitive stats or streaks.
//
// localStorage key `wpb-solo-history`: an array, newest first (capped at 200), of
//   { id, pack, packName, emoji, pattern, points, won, totalMarked, photosTaken,
//     extraTaps, customCardId, at }
// where `pack` is the pack slug (custom cards: `custom-<id>`), `pattern` is a
// backend pattern key ('line' | 'four_corners' | 'x_pattern' | 'blackout') and
// `at` is epoch ms.
//
// API for other screens (Profile):
//   recordSoloGame({ pack, pattern, points, won, at, ...extra }) → the stored record, or null
//   readSoloHistory() → records, newest first
//   clearSoloHistory()

const KEY = 'wpb-solo-history'
const CAP = 200

export function readSoloHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list.filter((r) => r && typeof r === 'object') : []
  } catch { return [] }
}

export function recordSoloGame({ pack, pattern = 'line', points = 0, won = false, at = Date.now(), ...extra } = {}) {
  const record = {
    id: extra.id || `${at}-${Math.random().toString(36).slice(2, 8)}`,
    pack: pack || null, pattern, points, won: !!won, at,
    packName: extra.packName ?? null, emoji: extra.emoji ?? null,
    totalMarked: extra.totalMarked ?? null, photosTaken: extra.photosTaken ?? null,
    extraTaps: extra.extraTaps ?? null, customCardId: extra.customCardId ?? null,
  }
  try {
    const list = [record, ...readSoloHistory()].slice(0, CAP)
    localStorage.setItem(KEY, JSON.stringify(list))
    return record
  } catch { return null }
}

export function clearSoloHistory() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}
