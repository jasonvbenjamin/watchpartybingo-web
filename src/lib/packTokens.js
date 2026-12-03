// Built-in packs as of 2026-12-03, from the live public.genres table.
// Two jobs: (1) the offline fallback for the Home guide when the genres select
// fails, and (2) matching a game row's theme blob back to its pack by tokens,
// exactly as iOS GameTheme(payload:) does against GenreSeed.
// The live table stays the source of truth; refresh this if packs change.
export const PACK_TOKENS = [
  { slug: "live-football", name: "Live Football", emoji: "🏈", tropeCount: 51, accentPrimary: "#3DDC84", markedSquareColor: "#F25C54" },
  { slug: "live-basketball", name: "Live Basketball", emoji: "🏀", tropeCount: 50, accentPrimary: "#E8963A", markedSquareColor: "#F5B942" },
  { slug: "live-baseball", name: "Live Baseball", emoji: "⚾", tropeCount: 49, accentPrimary: "#4CC38A", markedSquareColor: "#F4B740" },
  { slug: "live-soccer", name: "Live Soccer", emoji: "⚽", tropeCount: 51, accentPrimary: "#FFD700", markedSquareColor: "#1E8449" },
  { slug: "dating-show", name: "Dating Show", emoji: "🌹", tropeCount: 41, accentPrimary: "#DAA520", markedSquareColor: "#8B0A50" },
  { slug: "reality-royalty", name: "Reality Royalty", emoji: "🥂", tropeCount: 41, accentPrimary: "#DAA520", markedSquareColor: "#DAA520" },
  { slug: "island-survival", name: "Island Survival", emoji: "🏝️", tropeCount: 50, accentPrimary: "#F5A623", markedSquareColor: "#F6A02E" },
  { slug: "cooking-competition", name: "Cooking Competition", emoji: "👨‍🍳", tropeCount: 43, accentPrimary: "#FF6347", markedSquareColor: "#FF6347" },
  { slug: "home-makeover", name: "Home Makeover", emoji: "🏠", tropeCount: 41, accentPrimary: "#e8a54b", markedSquareColor: "#d94f3d" },
  { slug: "holiday-romance", name: "Holiday Rom-Com", emoji: "🎄", tropeCount: 43, accentPrimary: "#FFD700", markedSquareColor: "#165B33" },
  { slug: "horror-movies", name: "Horror Movies", emoji: "👻", tropeCount: 42, accentPrimary: "#8B0000", markedSquareColor: "#8B0000" },
  { slug: "rom-coms", name: "Rom-Coms", emoji: "💕", tropeCount: 42, accentPrimary: "#FF69B4", markedSquareColor: "#FF69B4" },
  { slug: "sci-fi-fantasy", name: "Sci-Fi & Fantasy", emoji: "🐉", tropeCount: 40, accentPrimary: "#7b5cff", markedSquareColor: "#e0347a" },
  { slug: "action-spy", name: "Action & Spy", emoji: "🕵️", tropeCount: 42, accentPrimary: "#E8B23A", markedSquareColor: "#C0392B" },
  { slug: "animated-family", name: "Animated Family", emoji: "🏰", tropeCount: 51, accentPrimary: "#f4c430", markedSquareColor: "#e8567c" },
  { slug: "crime-procedural", name: "Crime Procedural", emoji: "🚔", tropeCount: 41, accentPrimary: "#F0B429", markedSquareColor: "#C62839" },
  { slug: "medical-drama", name: "Medical Drama", emoji: "🏥", tropeCount: 42, accentPrimary: "#2DD4BF", markedSquareColor: "#E11D48" },
  { slug: "sitcoms", name: "Sitcoms", emoji: "📺", tropeCount: 41, accentPrimary: "#F5A25D", markedSquareColor: "#E0574A" },
  { slug: "soap-opera", name: "Soap Opera", emoji: "💔", tropeCount: 40, accentPrimary: "#F0286A", markedSquareColor: "#C41E5A" },
  { slug: "true-crime", name: "True Crime", emoji: "🔍", tropeCount: 44, accentPrimary: "#FFFFFF", markedSquareColor: "#8B0000" },
  { slug: "cable-news", name: "Cable News", emoji: "📡", tropeCount: 41, accentPrimary: "#E63946", markedSquareColor: "#C81D25" },
  { slug: "award-shows", name: "Award Shows", emoji: "🏆", tropeCount: 41, accentPrimary: "#FFD700", markedSquareColor: "#FFD700" },
]
