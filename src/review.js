import { applyMove, generateLegalMoves } from './engine.js';
import { evaluatePosition } from './ai.js';

function evalForTurn(state) {
  const score = evaluatePosition(state);
  return state.turn === 'w' ? score : -score;
}

function bestMoveScore(state) {
  const moves = generateLegalMoves(state);
  if (!moves.length) return { bestMove: null, bestScore: evalForTurn(state) };

  let bestMove = moves[0];
  let bestScore = -Infinity;
  for (const move of moves) {
    const next = applyMove(state, move);
    const score = -evalForTurn(next);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return { bestMove, bestScore };
}

function sameMove(a, b) {
  return a && b && a.from === b.from && a.to === b.to && (a.promotion || null) === (b.promotion || null);
}

function classify(loss, bestPlayed, swing) {
  if (bestPlayed && swing > 180) return 'Brilliant';
  if (bestPlayed || loss <= 8) return 'Best';
  if (loss <= 35) return 'Excellent';
  if (loss <= 80) return 'Good';
  if (loss <= 150) return 'Inaccuracy';
  if (loss <= 300) return 'Mistake';
  return 'Blunder';
}

function accuracyFromLosses(losses) {
  if (!losses.length) return 100;
  const average = losses.reduce((sum, loss) => sum + loss, 0) / losses.length;
  return Math.max(0, Math.min(100, Math.round(100 - average / 4)));
}

export function analyzeGame(history) {
  const moveReviews = [];
  const losses = { w: [], b: [] };
  const counts = {};

  for (let index = 0; index < history.length; index += 1) {
    const entry = history[index];
    const state = entry.state;
    const mover = state.turn;
    const before = evalForTurn(state);
    const { bestMove, bestScore } = bestMoveScore(state);
    const playedState = applyMove(state, entry.move);
    const playedScore = -evalForTurn(playedState);
    const loss = Math.max(0, bestScore - playedScore);
    const swing = Math.max(0, playedScore - before);
    const label = classify(loss, sameMove(entry.move, bestMove), swing);

    losses[mover].push(loss);
    counts[label] = (counts[label] || 0) + 1;
    moveReviews.push({
      moveNumber: Math.floor(index / 2) + 1,
      color: mover,
      san: entry.san,
      label,
      centipawnLoss: Math.round(loss),
      state,
      playedMove: entry.move,
      bestMove
    });
  }

  const whiteAccuracy = accuracyFromLosses(losses.w);
  const blackAccuracy = accuracyFromLosses(losses.b);
  const overallAccuracy = Math.round((whiteAccuracy + blackAccuracy) / 2);
  const bestMoves = moveReviews.filter((move) => ['Brilliant', 'Best', 'Excellent'].includes(move.label)).length;

  return {
    overallAccuracy,
    whiteAccuracy,
    blackAccuracy,
    bestMoves,
    counts,
    moveReviews
  };
}
