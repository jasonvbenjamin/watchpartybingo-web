// Per-pack examples for "what are you watching" and the prize, so the hint
// fits the pack (a Holiday Rom-Com is a movie, not a season finale). The
// prize is always about the winner: bingo has a winner, not a loser.
// Mirrors iOS Features/Shared/PackHints.swift. Keep the two in step.

const EP = "Tonight's episode"
const MOVIE = "Tonight's movie"
const GAME = "Tonight's game"
const NEXT_SHOW = "Winner picks next week's show"
const NEXT_MOVIE = 'Winner picks the next movie'

const HINTS = {
  'live-football': { watch: 'Sunday night game', ideas: ['Sunday night game', 'Thanksgiving game', 'Playoffs', 'The Super Bowl'], prize: 'Winner picks the wings' },
  'live-basketball': { watch: GAME, ideas: [GAME, 'Rivalry night', 'Playoffs', 'The Finals'], prize: 'Winner picks the snacks' },
  'live-baseball': { watch: GAME, ideas: [GAME, 'Opening Day', 'Playoffs', 'The World Series'], prize: 'Winner picks the snacks' },
  'live-soccer': { watch: 'The derby', ideas: ['The derby', 'Champions League night', 'Cup final', 'The World Cup'], prize: 'Winner gets the comfy seat' },
  'dating-show': { watch: EP, ideas: [EP, 'The reunion', 'Finale night', 'The premiere'], prize: NEXT_SHOW },
  'reality-royalty': { watch: 'The reunion', ideas: ['The reunion', EP, 'Season premiere', 'Finale night'], prize: 'Winner gets the comfy seat' },
  'island-survival': { watch: EP, ideas: [EP, 'The merge', 'Finale night', 'The premiere'], prize: NEXT_SHOW },
  'cooking-competition': { watch: EP, ideas: [EP, 'The finale', 'Holiday special', 'Season premiere'], prize: 'Winner picks the takeout' },
  'home-makeover': { watch: EP, ideas: [EP, 'Binge night', 'Season premiere', 'Holiday special'], prize: 'Winner picks the takeout' },
  'holiday-romance': { watch: MOVIE, ideas: [MOVIE, 'Double feature', 'Movie marathon', 'Christmas Eve movie'], prize: NEXT_MOVIE },
  'horror-movies': { watch: MOVIE, ideas: [MOVIE, 'Double feature', 'Halloween marathon', 'The sequel'], prize: NEXT_MOVIE },
  'rom-coms': { watch: MOVIE, ideas: [MOVIE, 'Double feature', 'Movie night', 'An old favorite'], prize: NEXT_MOVIE },
  'sci-fi-fantasy': { watch: MOVIE, ideas: [MOVIE, 'Season finale', 'Trilogy marathon', 'Premiere night'], prize: NEXT_MOVIE },
  'action-spy': { watch: MOVIE, ideas: [MOVIE, 'Double feature', 'The whole franchise', 'Opening night'], prize: NEXT_MOVIE },
  'animated-family': { watch: 'Family movie night', ideas: ['Family movie night', MOVIE, 'Holiday special', 'Double feature'], prize: 'Winner picks the popcorn' },
  'crime-procedural': { watch: EP, ideas: [EP, 'Season finale', 'Binge night', 'Two-part episode'], prize: NEXT_SHOW },
  'medical-drama': { watch: EP, ideas: [EP, 'Season finale', 'Binge night', 'Crossover episode'], prize: NEXT_SHOW },
  'sitcoms': { watch: EP, ideas: [EP, 'Binge night', 'Holiday episode', 'Series finale'], prize: NEXT_SHOW },
  'soap-opera': { watch: "Today's episode", ideas: ["Today's episode", 'Friday cliffhanger', 'Wedding week', 'Binge night'], prize: NEXT_SHOW },
  'true-crime': { watch: 'The new docuseries', ideas: ['The new docuseries', EP, 'Binge night', 'The finale'], prize: NEXT_SHOW },
  'cable-news': { watch: 'Election night', ideas: ['Election night', 'The debate', 'State of the Union', "Tonight's coverage"], prize: 'Winner picks the takeout' },
  'award-shows': { watch: 'Awards night', ideas: ['Awards night', 'The red carpet', 'Movie awards', 'Music awards'], prize: 'Winner gets the comfy seat' },
}

const FALLBACK = { watch: "Tonight's watch", ideas: [EP, 'Movie night', 'Season finale', 'The big game'], prize: NEXT_MOVIE }

export function packHints(slug) {
  return HINTS[slug] || FALLBACK
}
