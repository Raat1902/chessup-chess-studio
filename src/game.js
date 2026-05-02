
import { STANDARD_START_FEN } from './constants.js';
import { applyMove, createGameState, gameOutcome, generateLegalMoves, moveToSAN, parseUCIMove, positionKey, stateToFEN } from './engine.js';

export class ChessGame {
  constructor() {
    this.reset(STANDARD_START_FEN, 600);
  }

  reset(fen = STANDARD_START_FEN, baseSeconds = 600) {
    this.state = createGameState(fen);
    this.history = [];
    this.redoStack = [];
    this.repetition = new Map();
    this.repetition.set(positionKey(this.state), 1);
    this.baseSeconds = baseSeconds;
    this.clocks = { w: baseSeconds, b: baseSeconds };
    this.lastTickAt = null;
    this.outcome = null;
  }

  setClockPreset(seconds) {
    this.baseSeconds = seconds;
    this.clocks = { w: seconds, b: seconds };
    this.lastTickAt = null;
  }

  loadFEN(fen) {
    this.reset(fen, this.baseSeconds);
  }

  legalMoves() {
    return generateLegalMoves(this.state);
  }

  legalMoveFromUCI(uci) {
    return parseUCIMove(this.state, uci);
  }

  playMove(move) {
    const legal = this.legalMoves();
    const matched = legal.find((m) =>
      m.from === move.from && m.to === move.to && (m.promotion || null) === (move.promotion || null)
    );
    if (!matched) return null;

    const san = moveToSAN(this.state, matched, legal);
    const previousFen = stateToFEN(this.state);
    this.history.push({
      state: this.state,
      san,
      move: matched,
      previousFen,
      clock: { ...this.clocks }
    });
    this.redoStack = [];
    this.state = applyMove(this.state, matched);
    const key = positionKey(this.state);
    this.repetition.set(key, (this.repetition.get(key) || 0) + 1);
    this.outcome = gameOutcome(this.state, this.repetition.get(key));
    return { san, move: matched, fen: stateToFEN(this.state) };
  }

  undo() {
    if (!this.history.length) return false;
    const previous = this.history.pop();
    const currentKey = positionKey(this.state);
    this.repetition.set(currentKey, Math.max(0, (this.repetition.get(currentKey) || 1) - 1));
    this.redoStack.push({
      entry: previous,
      resultingState: this.state,
      resultingClocks: { ...this.clocks },
      outcome: this.outcome
    });
    this.state = previous.state;
    this.clocks = { ...previous.clock };
    this.outcome = null;
    this.lastTickAt = null;
    return true;
  }

  redo() {
    if (!this.redoStack.length) return false;
    const next = this.redoStack.pop();
    this.history.push(next.entry);
    this.state = next.resultingState;
    this.clocks = { ...next.resultingClocks };
    const key = positionKey(this.state);
    this.repetition.set(key, (this.repetition.get(key) || 0) + 1);
    this.outcome = next.outcome || gameOutcome(this.state, this.repetition.get(key));
    this.lastTickAt = null;
    return true;
  }

  tick(now = performance.now()) {
    if (!this.baseSeconds || this.outcome) {
      this.lastTickAt = now;
      return;
    }
    if (this.lastTickAt == null) {
      this.lastTickAt = now;
      return;
    }
    const delta = (now - this.lastTickAt) / 1000;
    this.lastTickAt = now;
    this.clocks[this.state.turn] = Math.max(0, this.clocks[this.state.turn] - delta);
    if (this.clocks[this.state.turn] <= 0) {
      this.outcome = {
        type: 'timeout',
        winner: this.state.turn === 'w' ? 'b' : 'w',
        reason: `${this.state.turn === 'w' ? 'White' : 'Black'} flagged`
      };
    }
  }

  currentFen() {
    return stateToFEN(this.state);
  }

  currentRepetition() {
    return this.repetition.get(positionKey(this.state)) || 1;
  }

  pgn() {
    const chunks = [];
    let moveNumber = 1;
    for (let i = 0; i < this.history.length; i += 1) {
      const entry = this.history[i];
      if (!entry.san) continue;
      if (i % 2 === 0) chunks.push(`${moveNumber}. ${entry.san}`);
      else {
        chunks[chunks.length - 1] += ` ${entry.san}`;
        moveNumber += 1;
      }
    }
    if (this.outcome) {
      if (this.outcome.type === 'checkmate' || this.outcome.type === 'timeout' || this.outcome.type === 'resign') {
        chunks.push(this.outcome.winner === 'w' ? '1-0' : '0-1');
      } else {
        chunks.push('1/2-1/2');
      }
    }
    return chunks.join(' ');
  }
}
