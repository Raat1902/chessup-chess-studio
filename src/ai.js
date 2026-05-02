
import { PIECE_VALUES } from './constants.js';
import { applyMove, gameOutcome, generateLegalMoves, inCheck, moveToSAN, positionKey } from './engine.js';
import { opposite, pieceColor } from './utils.js';

const PST = {
  p: [
     0,   0,   0,   0,   0,   0,   0,   0,
    45,  50,  50, -20, -20,  50,  50,  45,
    10,  10,  20,  35,  35,  20,  10,  10,
     5,   5,  10,  28,  28,  10,   5,   5,
     0,   0,   0,  25,  25,   0,   0,   0,
     5,  -5, -10,   0,   0, -10,  -5,   5,
     5,  10,  10, -25, -25,  10,  10,   5,
     0,   0,   0,   0,   0,   0,   0,   0
  ],
  n: [
   -50, -40, -30, -30, -30, -30, -40, -50,
   -40, -20,   0,   5,   5,   0, -20, -40,
   -30,   5,  12,  15,  15,  12,   5, -30,
   -30,   0,  15,  22,  22,  15,   0, -30,
   -30,   5,  15,  22,  22,  15,   5, -30,
   -30,   0,  10,  15,  15,  10,   0, -30,
   -40, -20,   0,   0,   0,   0, -20, -40,
   -50, -40, -30, -30, -30, -30, -40, -50
  ],
  b: [
   -20, -10, -10, -10, -10, -10, -10, -20,
   -10,   5,   0,   0,   0,   0,   5, -10,
   -10,  10,  10,  12,  12,  10,  10, -10,
   -10,   0,  12,  15,  15,  12,   0, -10,
   -10,   5,   5,  15,  15,   5,   5, -10,
   -10,   0,   5,  10,  10,   5,   0, -10,
   -10,   0,   0,   0,   0,   0,   0, -10,
   -20, -10, -10, -10, -10, -10, -10, -20
  ],
  r: [
      0,   0,   5,  10,  10,   5,   0,   0,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
      5,  10,  10,  10,  10,  10,  10,   5,
      0,   0,   0,   2,   2,   0,   0,   0
  ],
  q: [
   -20, -10, -10,  -5,  -5, -10, -10, -20,
   -10,   0,   0,   0,   0,   0,   0, -10,
   -10,   0,   5,   5,   5,   5,   0, -10,
    -5,   0,   5,   5,   5,   5,   0,  -5,
     0,   0,   5,   5,   5,   5,   0,  -5,
   -10,   5,   5,   5,   5,   5,   0, -10,
   -10,   0,   5,   0,   0,   0,   0, -10,
   -20, -10, -10,  -5,  -5, -10, -10, -20
  ],
  k: [
    20,  30,  10,   0,   0,  10,  30,  20,
    20,  20,   0,   0,   0,   0,  20,  20,
   -10, -20, -20, -20, -20, -20, -20, -10,
   -20, -30, -30, -40, -40, -30, -30, -20,
   -30, -40, -40, -50, -50, -40, -40, -30,
   -30, -40, -40, -50, -50, -40, -40, -30,
   -30, -40, -40, -50, -50, -40, -40, -30,
   -30, -40, -40, -50, -50, -40, -40, -30
  ]
};

const AI_DEPTH_BY_LEVEL = { 1: 1, 2: 2, 3: 3, 4: 4 };
const QUIESCENCE_DEPTH = 4;

function mirrorIndex(index) {
  const rank = Math.floor(index / 8);
  const file = index % 8;
  return (7 - rank) * 8 + file;
}

export function evaluatePosition(state) {
  let score = 0;
  for (let index = 0; index < 64; index += 1) {
    const piece = state.board[index];
    if (!piece) continue;
    const color = pieceColor(piece);
    const type = piece.toLowerCase();
    const value = PIECE_VALUES[type];
    const pstIndex = color === 'w' ? index : mirrorIndex(index);
    const pstScore = PST[type]?.[pstIndex] ?? 0;
    score += color === 'w' ? value + pstScore : -(value + pstScore);
  }

  const ownMoves = generateLegalMoves(state).length;
  const enemyState = { ...state, turn: opposite(state.turn) };
  const enemyMoves = generateLegalMoves(enemyState).length;
  const mobilityScore = (ownMoves - enemyMoves) * 2;
  score += state.turn === 'w' ? mobilityScore : -mobilityScore;

  if (inCheck(state, 'w')) score -= 22;
  if (inCheck(state, 'b')) score += 22;

  return score;
}

function orderedMoves(state, moves) {
  return [...moves].sort((a, b) => {
    const aScore = (a.captured ? 10 * PIECE_VALUES[a.captured.toLowerCase()] - PIECE_VALUES[a.piece.toLowerCase()] : 0) + (a.promotion ? 900 : 0);
    const bScore = (b.captured ? 10 * PIECE_VALUES[b.captured.toLowerCase()] - PIECE_VALUES[b.piece.toLowerCase()] : 0) + (b.promotion ? 900 : 0);
    return bScore - aScore;
  });
}

function quiescence(state, alpha, beta, maximizingForWhite, depthLeft, metrics) {
  metrics.nodes += 1;
  const standPat = evaluatePosition(state);

  if (maximizingForWhite) {
    if (standPat >= beta) return beta;
    alpha = Math.max(alpha, standPat);
  } else {
    if (standPat <= alpha) return alpha;
    beta = Math.min(beta, standPat);
  }

  if (depthLeft <= 0) return standPat;

  const noisyMoves = orderedMoves(state, generateLegalMoves(state))
    .filter((move) => move.captured || move.promotion);

  for (const move of noisyMoves) {
    const next = applyMove(state, move);
    const score = quiescence(next, alpha, beta, !maximizingForWhite, depthLeft - 1, metrics);
    if (maximizingForWhite) {
      alpha = Math.max(alpha, score);
      if (alpha >= beta) return beta;
    } else {
      beta = Math.min(beta, score);
      if (beta <= alpha) return alpha;
    }
  }

  return maximizingForWhite ? alpha : beta;
}

function search(state, depth, alpha, beta, maximizingForWhite, repetitionMap, metrics) {
  metrics.nodes += 1;
  const key = positionKey(state);
  const rep = repetitionMap.get(key) || 1;
  const outcome = gameOutcome(state, rep);
  if (outcome) {
    if (outcome.type === 'checkmate') {
      return outcome.winner === 'w' ? 100000 - (4 - depth) : -100000 + (4 - depth);
    }
    return 0;
  }

  if (depth === 0) return quiescence(state, alpha, beta, maximizingForWhite, QUIESCENCE_DEPTH, metrics);

  const moves = orderedMoves(state, generateLegalMoves(state));
  if (maximizingForWhite) {
    let best = -Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      const nextKey = positionKey(next);
      repetitionMap.set(nextKey, (repetitionMap.get(nextKey) || 0) + 1);
      const score = search(next, depth - 1, alpha, beta, false, repetitionMap, metrics);
      repetitionMap.set(nextKey, repetitionMap.get(nextKey) - 1);
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const next = applyMove(state, move);
      const nextKey = positionKey(next);
      repetitionMap.set(nextKey, (repetitionMap.get(nextKey) || 0) + 1);
      const score = search(next, depth - 1, alpha, beta, true, repetitionMap, metrics);
      repetitionMap.set(nextKey, repetitionMap.get(nextKey) - 1);
      best = Math.min(best, score);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export async function chooseBestMove(state, level = 3, repetitionMap = new Map()) {
  const depth = AI_DEPTH_BY_LEVEL[level] || 3;
  const moves = orderedMoves(state, generateLegalMoves(state));
  if (!moves.length) return { move: null, evaluation: evaluatePosition(state), nodes: 0, depth };
  let bestMove = moves[0];
  let bestScore = state.turn === 'w' ? -Infinity : Infinity;
  const metrics = { nodes: 0 };

  for (const move of moves) {
    const next = applyMove(state, move);
    const nextKey = positionKey(next);
    repetitionMap.set(nextKey, (repetitionMap.get(nextKey) || 0) + 1);
    const score = search(
      next,
      depth - 1,
      -Infinity,
      Infinity,
      next.turn === 'w',
      repetitionMap,
      metrics
    );
    repetitionMap.set(nextKey, repetitionMap.get(nextKey) - 1);

    if (state.turn === 'w' ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = move;
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return {
    move: bestMove,
    evaluation: bestScore / 100,
    nodes: metrics.nodes,
    depth,
    san: moveToSAN(state, bestMove, moves)
  };
}
