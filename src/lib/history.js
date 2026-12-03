// Solo history on this browser (iOS SoloGameRecord). The Solo screen owns
// writing it; Profile only reads it into the Recent games timeline.
//
// Created by the Profile lane as a placeholder so /profile builds today. If the
// Solo lane ships its own history.js, keep readSoloHistory() returning an array
// of { id, title, emoji, pattern, playedAt (ms), won, score, marked, extraTaps,
// packSlug } (newest first, [] when empty) and drop this file in the merge.

export const SOLO_HISTORY_KEY = 'wpb-solo-history'

/** Every solo round played here, newest first. [] when there are none. */
export function readSoloHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(SOLO_HISTORY_KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch { return [] }
}

/** Remove every solo record (Profile's "Clear solo history"). */
export function clearSoloHistory() {
  try { localStorage.removeItem(SOLO_HISTORY_KEY) } catch { /* ignore */ }
}
