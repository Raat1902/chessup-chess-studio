export const OPENING_LESSONS = [
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez',
    tagline: "A classic way to pressure Black's e5 pawn.",
    moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6'],
    videoUrl: 'https://www.youtube.com/results?search_query=Ruy+Lopez+opening+chess+lesson'
  },
  {
    id: 'italian',
    name: 'Italian Game',
    tagline: 'Quick development with pressure near f7.',
    moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6'],
    videoUrl: 'https://www.youtube.com/results?search_query=Italian+Game+opening+chess+lesson'
  },
  {
    id: 'scotch',
    name: 'Scotch Game',
    tagline: 'White opens the center early with d4.',
    moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4'],
    videoUrl: 'https://www.youtube.com/results?search_query=Scotch+Game+opening+chess+lesson'
  },
  {
    id: 'sicilian',
    name: 'Sicilian Defense',
    tagline: 'Black creates an unbalanced game after 1.e4.',
    moves: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6'],
    videoUrl: 'https://www.youtube.com/results?search_query=Sicilian+Defense+opening+chess+lesson'
  },
  {
    id: 'french',
    name: 'French Defense',
    tagline: 'Black builds a solid center, then challenges it later.',
    moves: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4e5', 'c7c5', 'c2c3', 'b8c6'],
    videoUrl: 'https://www.youtube.com/results?search_query=French+Defense+opening+chess+lesson'
  },
  {
    id: 'caro-kann',
    name: 'Caro-Kann Defense',
    tagline: 'A sturdy answer to 1.e4 with a clean pawn structure.',
    moves: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5', 'c8f5', 'g1f3', 'e7e6'],
    videoUrl: 'https://www.youtube.com/results?search_query=Caro-Kann+Defense+opening+chess+lesson'
  },
  {
    id: 'queens-gambit',
    name: "Queen's Gambit",
    tagline: 'White offers the c-pawn to fight for the center.',
    moves: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6'],
    videoUrl: 'https://www.youtube.com/results?search_query=Queen%27s+Gambit+opening+chess+lesson'
  },
  {
    id: 'kings-indian',
    name: "King's Indian Defense",
    tagline: 'Black lets White build the center, then strikes back.',
    moves: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6'],
    videoUrl: 'https://www.youtube.com/results?search_query=King%27s+Indian+Defense+opening+chess+lesson'
  },
  {
    id: 'nimzo-indian',
    name: 'Nimzo-Indian Defense',
    tagline: 'Black pins the knight and pressures the center.',
    moves: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4'],
    videoUrl: 'https://www.youtube.com/results?search_query=Nimzo-Indian+Defense+opening+chess+lesson'
  },
  {
    id: 'english',
    name: 'English Opening',
    tagline: 'White starts with queenside space and flexible development.',
    moves: ['c2c4', 'e7e5', 'b1c3', 'g8f6', 'g2g3', 'd7d5'],
    videoUrl: 'https://www.youtube.com/results?search_query=English+Opening+chess+lesson'
  },
  {
    id: 'london',
    name: 'London System',
    tagline: 'A simple setup built around Bf4 and e3.',
    moves: ['d2d4', 'd7d5', 'g1f3', 'g8f6', 'c1f4', 'e7e6', 'e2e3', 'f8d6'],
    videoUrl: 'https://www.youtube.com/results?search_query=London+System+opening+chess+lesson'
  }
];

export const PUZZLES = [
  {
    id: 'back-rank',
    title: 'Back Rank Mate',
    fen: '6k1/8/6pp/8/8/8/6PP/5RK1 w - - 0 1',
    solution: 'f1f8',
    hint: 'Use the open file.'
  },
  {
    id: 'queen-fork',
    title: 'Knight Fork',
    fen: 'r2qk2r/ppp2ppp/2n5/3np3/3NP3/2N5/PPP2PPP/R2QK2R w KQkq - 0 1',
    solution: 'd4c6',
    hint: 'Look for a knight fork on the queen and rook.'
  },
  {
    id: 'mate-net',
    title: 'Queen Mate',
    fen: '6k1/5ppp/8/8/8/6Q1/5PPP/6K1 w - - 0 1',
    solution: 'g3b8',
    hint: 'Check the diagonal toward the back rank.'
  }
];

export function lessonById(id) {
  return OPENING_LESSONS.find((lesson) => lesson.id === id) || OPENING_LESSONS[0];
}
