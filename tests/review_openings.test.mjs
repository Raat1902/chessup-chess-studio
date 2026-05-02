import test from 'node:test';
import assert from 'node:assert/strict';

import { ChessGame } from '../src/game.js';
import { PUZZLES, OPENING_LESSONS } from '../src/learning.js';
import { detectOpening } from '../src/openings.js';
import { analyzeGame } from '../src/review.js';
import { applyMove, createGameState, parseUCIMove } from '../src/engine.js';

test('detects known openings from UCI move prefixes', () => {
  assert.equal(detectOpening(['e2e4', 'c7c5']), 'Sicilian Defense');
  assert.equal(detectOpening(['d2d4', 'd7d5', 'c2c4']), "Queen's Gambit");
  assert.equal(detectOpening(['g1f3']), 'Reti Opening');
});

test('produces review accuracy and move labels for a played game', () => {
  const game = new ChessGame();
  for (const uci of ['e2e4', 'e7e5', 'g1f3', 'b8c6']) {
    const move = game.legalMoveFromUCI(uci);
    assert.ok(move);
    game.playMove(move);
  }

  const summary = analyzeGame(game.history);
  assert.equal(summary.moveReviews.length, 4);
  assert.ok(Number.isFinite(summary.overallAccuracy));
  assert.ok(summary.overallAccuracy >= 0 && summary.overallAccuracy <= 100);
  assert.ok(summary.moveReviews.every((review) => review.label));
  assert.ok(summary.moveReviews.every((review) => review.bestMove));
});

test('opening lessons and puzzles contain legal UCI moves', () => {
  for (const lesson of OPENING_LESSONS) {
    let state = createGameState();
    for (const uci of lesson.moves) {
      const move = parseUCIMove(state, uci);
      assert.ok(move, `${lesson.id} has illegal lesson move ${uci}`);
      state = applyMove(state, move);
    }
  }

  for (const puzzle of PUZZLES) {
    const state = createGameState(puzzle.fen);
    assert.ok(parseUCIMove(state, puzzle.solution), `${puzzle.id} solution is legal`);
  }
});
