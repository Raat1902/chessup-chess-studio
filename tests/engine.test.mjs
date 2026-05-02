
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createGameState,
  gameOutcome,
  generateLegalMoves,
  legalMoveCount,
  parseUCIMove,
  moveToSAN,
  parseFEN
} from '../src/engine.js';
import { ChessGame } from '../src/game.js';

test('starting position has 20 legal moves', () => {
  const state = createGameState();
  assert.equal(legalMoveCount(state), 20);
});

test('en passant capture is generated and applied correctly', () => {
  const state = createGameState('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
  const move = parseUCIMove(state, 'e5d6');
  assert.ok(move);
  const game = new ChessGame();
  game.loadFEN('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
  const result = game.playMove(move);
  assert.ok(result);
  assert.match(game.currentFen(), /3P4/);
});

test('castling move is legal when path is clear and safe', () => {
  const state = createGameState('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const moves = generateLegalMoves(state);
  assert.ok(moves.some((m) => m.castle === 'K'));
  assert.ok(moves.some((m) => m.castle === 'Q'));
});

test('castling is not generated without the matching rook', () => {
  const state = createGameState('4k3/8/8/8/8/8/8/4K3 w KQ - 0 1');
  const moves = generateLegalMoves(state);
  assert.ok(!moves.some((m) => m.castle));
});

test('SAN disambiguates by rank when pieces share a file', () => {
  const state = createGameState('7k/8/8/8/8/R7/8/R3K3 w - - 0 1');
  const move = parseUCIMove(state, 'a1a2');
  assert.ok(move);
  assert.equal(moveToSAN(state, move), 'R1a2');
});

test('SAN disambiguates by file when pieces share a rank', () => {
  const state = createGameState('6k1/8/8/8/8/4K3/8/R6R w - - 0 1');
  const move = parseUCIMove(state, 'a1d1');
  assert.ok(move);
  assert.equal(moveToSAN(state, move), 'Rad1');
});

test('rejects invalid FEN early', () => {
  assert.throws(() => parseFEN('8/8/8/8/8/8/8/8 x - - 0 1'), /side to move/);
  assert.throws(() => parseFEN('8/8/8/8/8/8/8/8 w - - 0 1'), /king count/);
});

test('promotion move is available', () => {
  const state = createGameState('6k1/4P3/8/8/8/8/8/4K3 w - - 0 1');
  const moves = generateLegalMoves(state).filter((m) => m.from === 12 && m.to === 4);
  assert.equal(moves.length, 4);
});

test('detects basic checkmate', () => {
  const state = createGameState('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1');
  const outcome = gameOutcome(state, 1);
  assert.equal(outcome.type, 'checkmate');
  assert.equal(outcome.winner, 'w');
});

test('game object exports pgn after moves', () => {
  const game = new ChessGame();
  const sequence = ['e2e4', 'e7e5', 'g1f3', 'b8c6'];
  for (const uci of sequence) {
    const move = game.legalMoveFromUCI(uci);
    assert.ok(move);
    game.playMove(move);
  }
  assert.equal(game.pgn(), '1. e4 e5 2. Nf3 Nc6');
});

test('game object exports decisive result after resignation', () => {
  const game = new ChessGame();
  game.outcome = { type: 'resign', winner: 'b', reason: 'White resigned' };
  assert.equal(game.pgn(), '0-1');
});
