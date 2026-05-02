const OPENING_BOOK = new Map([
  ['', 'Starting position'],
  ['e2e4', "King's Pawn Opening"],
  ['d2d4', "Queen's Pawn Opening"],
  ['c2c4', 'English Opening'],
  ['g1f3', 'Reti Opening'],
  ['e2e4 e7e5', 'Open Game'],
  ['e2e4 c7c5', 'Sicilian Defense'],
  ['e2e4 e7e6', 'French Defense'],
  ['e2e4 c7c6', 'Caro-Kann Defense'],
  ['e2e4 d7d6', 'Pirc Defense'],
  ['e2e4 g7g6', 'Modern Defense'],
  ['d2d4 d7d5', 'Closed Game'],
  ['d2d4 g8f6', 'Indian Game'],
  ['d2d4 f7f5', 'Dutch Defense'],
  ['c2c4 e7e5', 'English Opening: Reversed Sicilian'],
  ['e2e4 e7e5 g1f3', "King's Knight Opening"],
  ['e2e4 e7e5 g1f3 b8c6', 'Italian/Ruy Lopez Family'],
  ['e2e4 e7e5 g1f3 b8c6 f1b5', 'Ruy Lopez'],
  ['e2e4 e7e5 g1f3 b8c6 f1c4', 'Italian Game'],
  ['e2e4 e7e5 g1f3 b8c6 d2d4', 'Scotch Game'],
  ['e2e4 e7e5 f2f4', "King's Gambit"],
  ['e2e4 c7c5 g1f3', 'Sicilian Defense: Open Sicilian'],
  ['e2e4 c7c5 g1f3 d7d6', 'Sicilian Defense: Najdorf/Scheveningen Family'],
  ['e2e4 c7c5 g1f3 b8c6', 'Sicilian Defense: Classical/Accelerated Dragon Family'],
  ['e2e4 c7c5 c2c3', 'Sicilian Defense: Alapin Variation'],
  ['e2e4 e7e6 d2d4 d7d5', 'French Defense'],
  ['e2e4 c7c6 d2d4 d7d5', 'Caro-Kann Defense'],
  ['d2d4 d7d5 c2c4', "Queen's Gambit"],
  ['d2d4 d7d5 c2c4 e7e6', "Queen's Gambit Declined"],
  ['d2d4 d7d5 c2c4 d5c4', "Queen's Gambit Accepted"],
  ['d2d4 g8f6 c2c4 e7e6', "Queen's Pawn: Indian Defenses"],
  ['d2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'Nimzo-Indian Defense'],
  ['d2d4 g8f6 c2c4 g7g6', "King's Indian/Grunfeld Family"],
  ['d2d4 g8f6 c2c4 g7g6 b1c3 d7d5', 'Grunfeld Defense'],
  ['d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6', "King's Indian Defense"],
  ['g1f3 d7d5 g2g3', 'Reti Opening'],
  ['c2c4 g8f6 b1c3 e7e5', 'English Opening: Four Knights']
]);

export function detectOpening(uciMoves) {
  const normalized = uciMoves.map((move) => move.slice(0, 4).toLowerCase());
  let best = OPENING_BOOK.get('') || 'Opening';
  for (let length = 1; length <= normalized.length; length += 1) {
    const key = normalized.slice(0, length).join(' ');
    if (OPENING_BOOK.has(key)) best = OPENING_BOOK.get(key);
  }
  return best;
}
