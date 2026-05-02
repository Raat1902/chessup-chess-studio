
import { STANDARD_START_FEN } from './constants.js';
import { cloneState, coordToIndex, fileOf, indexToCoord, isOnBoard, opposite, pieceColor, rankOf } from './utils.js';

const KNIGHT_OFFSETS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1]
];

const KING_OFFSETS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],          [0, 1],
  [1, -1],  [1, 0], [1, 1]
];

const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const QUEEN_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];
const VALID_PIECES = new Set(['p', 'n', 'b', 'r', 'q', 'k', 'P', 'N', 'B', 'R', 'Q', 'K']);

function pieceAt(state, index) {
  return isOnBoard(index) ? state.board[index] : null;
}

function setPiece(state, index, piece) {
  state.board[index] = piece || null;
}

function addMove(moves, move) {
  moves.push(move);
}

function parseBoardPlacement(placement) {
  const board = [];
  const ranks = placement.split('/');
  if (ranks.length !== 8) throw new Error('Invalid FEN board section');

  for (const rank of ranks) {
    let width = 0;
    for (const ch of rank) {
      if (/^[1-8]$/.test(ch)) {
      const count = Number(ch);
      for (let i = 0; i < count; i += 1) board.push(null);
        width += count;
      } else if (VALID_PIECES.has(ch)) {
        board.push(ch);
        width += 1;
    } else {
        throw new Error('Invalid FEN board section');
      }
      if (width > 8) throw new Error('Invalid FEN board section');
    }
    if (width !== 8) throw new Error('Invalid FEN board section');
  }
  return board;
}

function boardToPlacement(board) {
  let out = '';
  for (let r = 0; r < 8; r += 1) {
    let empties = 0;
    for (let f = 0; f < 8; f += 1) {
      const piece = board[r * 8 + f];
      if (!piece) {
        empties += 1;
      } else {
        if (empties) out += String(empties);
        empties = 0;
        out += piece;
      }
    }
    if (empties) out += String(empties);
    if (r !== 7) out += '/';
  }
  return out;
}

export function createGameState(fen = STANDARD_START_FEN) {
  return parseFEN(fen);
}

export function parseFEN(fen) {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 4 || parts.length > 6) throw new Error('Invalid FEN');
  const [placement, turn, castling, ep, halfmove = '0', fullmove = '1'] = parts;
  const board = parseBoardPlacement(placement);
  const halfmoveNumber = Number(halfmove);
  const fullmoveNumber = Number(fullmove);

  if (!['w', 'b'].includes(turn)) throw new Error('Invalid FEN side to move');
  if (!/^(-|[KQkq]+)$/.test(castling) || new Set(castling).size !== castling.length) {
    throw new Error('Invalid FEN castling rights');
  }
  if (ep !== '-' && coordToIndex(ep) < 0) throw new Error('Invalid FEN en passant square');
  if (!Number.isInteger(halfmoveNumber) || halfmoveNumber < 0) throw new Error('Invalid FEN halfmove clock');
  if (!Number.isInteger(fullmoveNumber) || fullmoveNumber < 1) throw new Error('Invalid FEN fullmove number');
  if (board.filter((piece) => piece === 'K').length !== 1 || board.filter((piece) => piece === 'k').length !== 1) {
    throw new Error('Invalid FEN king count');
  }

  return {
    board,
    turn,
    castling: castling === '-' ? '' : castling,
    epSquare: ep === '-' ? -1 : coordToIndex(ep),
    halfmove: halfmoveNumber,
    fullmove: fullmoveNumber
  };
}

export function stateToFEN(state) {
  const placement = boardToPlacement(state.board);
  const ep = state.epSquare >= 0 ? indexToCoord(state.epSquare) : '-';
  const castling = state.castling || '-';
  return `${placement} ${state.turn} ${castling} ${ep} ${state.halfmove} ${state.fullmove}`;
}

export function positionKey(state) {
  const placement = boardToPlacement(state.board);
  const ep = state.epSquare >= 0 ? indexToCoord(state.epSquare) : '-';
  const castling = state.castling || '-';
  return `${placement} ${state.turn} ${castling} ${ep}`;
}

function stepIndex(index, dr, df) {
  const r = rankOf(index) + dr;
  const f = fileOf(index) + df;
  if (r < 0 || r > 7 || f < 0 || f > 7) return -1;
  return r * 8 + f;
}

export function findKing(state, color) {
  const target = color === 'w' ? 'K' : 'k';
  return state.board.findIndex((piece) => piece === target);
}

export function squareAttacked(state, square, byColor) {
  const forward = byColor === 'w' ? -1 : 1;
  for (const df of [-1, 1]) {
    const attackerSq = stepIndex(square, -forward, df);
    const piece = pieceAt(state, attackerSq);
    if (piece && piece.toLowerCase() === 'p' && pieceColor(piece) === byColor) {
      return true;
    }
  }

  for (const [dr, df] of KNIGHT_OFFSETS) {
    const idx = stepIndex(square, dr, df);
    const piece = pieceAt(state, idx);
    if (piece && piece.toLowerCase() === 'n' && pieceColor(piece) === byColor) {
      return true;
    }
  }

  for (const [dr, df] of BISHOP_DIRS) {
    let idx = square;
    while (true) {
      idx = stepIndex(idx, dr, df);
      if (idx < 0) break;
      const piece = pieceAt(state, idx);
      if (!piece) continue;
      if (pieceColor(piece) === byColor && ['b', 'q'].includes(piece.toLowerCase())) {
        return true;
      }
      break;
    }
  }

  for (const [dr, df] of ROOK_DIRS) {
    let idx = square;
    while (true) {
      idx = stepIndex(idx, dr, df);
      if (idx < 0) break;
      const piece = pieceAt(state, idx);
      if (!piece) continue;
      if (pieceColor(piece) === byColor && ['r', 'q'].includes(piece.toLowerCase())) {
        return true;
      }
      break;
    }
  }

  for (const [dr, df] of KING_OFFSETS) {
    const idx = stepIndex(square, dr, df);
    const piece = pieceAt(state, idx);
    if (piece && piece.toLowerCase() === 'k' && pieceColor(piece) === byColor) {
      return true;
    }
  }

  return false;
}

export function inCheck(state, color = state.turn) {
  const kingSquare = findKing(state, color);
  if (kingSquare < 0) return false;
  return squareAttacked(state, kingSquare, opposite(color));
}

function generatePawnMoves(state, index, piece, moves) {
  const color = pieceColor(piece);
  const direction = color === 'w' ? -1 : 1;
  const startRank = color === 'w' ? 6 : 1;
  const promotionRank = color === 'w' ? 0 : 7;
  const one = stepIndex(index, direction, 0);

  if (one >= 0 && !pieceAt(state, one)) {
    if (rankOf(one) === promotionRank) {
      for (const promo of ['q', 'r', 'b', 'n']) {
        addMove(moves, { from: index, to: one, piece, promotion: color === 'w' ? promo.toUpperCase() : promo, flags: 'p' });
      }
    } else {
      addMove(moves, { from: index, to: one, piece, flags: '' });
      if (rankOf(index) === startRank) {
        const two = stepIndex(index, direction * 2, 0);
        if (two >= 0 && !pieceAt(state, two)) {
          addMove(moves, { from: index, to: two, piece, flags: 'b' });
        }
      }
    }
  }

  for (const df of [-1, 1]) {
    const to = stepIndex(index, direction, df);
    if (to < 0) continue;
    const target = pieceAt(state, to);
    if (target && pieceColor(target) !== color) {
      if (rankOf(to) === promotionRank) {
        for (const promo of ['q', 'r', 'b', 'n']) {
          addMove(moves, { from: index, to, piece, captured: target, promotion: color === 'w' ? promo.toUpperCase() : promo, flags: 'cp' });
        }
      } else {
        addMove(moves, { from: index, to, piece, captured: target, flags: 'c' });
      }
    }
    if (to === state.epSquare) {
      const capturedSquare = stepIndex(to, -direction, 0);
      const captured = pieceAt(state, capturedSquare);
      addMove(moves, { from: index, to, piece, captured, epCaptureSquare: capturedSquare, flags: 'e' });
    }
  }
}

function generateStepMoves(state, index, piece, moves, offsets, sliders = false) {
  const color = pieceColor(piece);
  for (const [dr, df] of offsets) {
    let to = index;
    while (true) {
      to = stepIndex(to, dr, df);
      if (to < 0) break;
      const target = pieceAt(state, to);
      if (!target) {
        addMove(moves, { from: index, to, piece, flags: '' });
      } else {
        if (pieceColor(target) !== color) {
          addMove(moves, { from: index, to, piece, captured: target, flags: 'c' });
        }
        break;
      }
      if (!sliders) break;
    }
  }
}

function generateKingMoves(state, index, piece, moves) {
  generateStepMoves(state, index, piece, moves, KING_OFFSETS, false);
  const color = pieceColor(piece);
  if (inCheck(state, color)) return;

  const rights = state.castling || '';
  if (color === 'w') {
    if (index === 60 && rights.includes('K') && pieceAt(state, 63) === 'R' && !pieceAt(state, 61) && !pieceAt(state, 62) &&
      !squareAttacked(state, 61, 'b') && !squareAttacked(state, 62, 'b')) {
      addMove(moves, { from: index, to: 62, piece, castle: 'K', flags: 'k' });
    }
    if (index === 60 && rights.includes('Q') && pieceAt(state, 56) === 'R' && !pieceAt(state, 59) && !pieceAt(state, 58) && !pieceAt(state, 57) &&
      !squareAttacked(state, 59, 'b') && !squareAttacked(state, 58, 'b')) {
      addMove(moves, { from: index, to: 58, piece, castle: 'Q', flags: 'q' });
    }
  } else {
    if (index === 4 && rights.includes('k') && pieceAt(state, 7) === 'r' && !pieceAt(state, 5) && !pieceAt(state, 6) &&
      !squareAttacked(state, 5, 'w') && !squareAttacked(state, 6, 'w')) {
      addMove(moves, { from: index, to: 6, piece, castle: 'k', flags: 'k' });
    }
    if (index === 4 && rights.includes('q') && pieceAt(state, 0) === 'r' && !pieceAt(state, 3) && !pieceAt(state, 2) && !pieceAt(state, 1) &&
      !squareAttacked(state, 3, 'w') && !squareAttacked(state, 2, 'w')) {
      addMove(moves, { from: index, to: 2, piece, castle: 'q', flags: 'q' });
    }
  }
}

export function generatePseudoLegalMoves(state) {
  const moves = [];
  for (let index = 0; index < 64; index += 1) {
    const piece = state.board[index];
    if (!piece || pieceColor(piece) !== state.turn) continue;
    const type = piece.toLowerCase();
    if (type === 'p') generatePawnMoves(state, index, piece, moves);
    else if (type === 'n') generateStepMoves(state, index, piece, moves, KNIGHT_OFFSETS, false);
    else if (type === 'b') generateStepMoves(state, index, piece, moves, BISHOP_DIRS, true);
    else if (type === 'r') generateStepMoves(state, index, piece, moves, ROOK_DIRS, true);
    else if (type === 'q') generateStepMoves(state, index, piece, moves, QUEEN_DIRS, true);
    else if (type === 'k') generateKingMoves(state, index, piece, moves);
  }
  return moves;
}

function stripCastlingRights(castling, removed) {
  let out = castling || '';
  for (const ch of removed) out = out.replaceAll(ch, '');
  return out;
}

export function applyMove(state, move) {
  const next = cloneState(state);
  next.epSquare = -1;
  const movingPiece = pieceAt(next, move.from);
  setPiece(next, move.from, null);

  if (move.flags.includes('e')) {
    setPiece(next, move.epCaptureSquare, null);
  }

  if (move.castle) {
    if (move.castle === 'K') {
      setPiece(next, 62, 'K');
      setPiece(next, 63, null);
      setPiece(next, 61, 'R');
      next.castling = stripCastlingRights(next.castling, ['K', 'Q']);
    } else if (move.castle === 'Q') {
      setPiece(next, 58, 'K');
      setPiece(next, 56, null);
      setPiece(next, 59, 'R');
      next.castling = stripCastlingRights(next.castling, ['K', 'Q']);
    } else if (move.castle === 'k') {
      setPiece(next, 6, 'k');
      setPiece(next, 7, null);
      setPiece(next, 5, 'r');
      next.castling = stripCastlingRights(next.castling, ['k', 'q']);
    } else if (move.castle === 'q') {
      setPiece(next, 2, 'k');
      setPiece(next, 0, null);
      setPiece(next, 3, 'r');
      next.castling = stripCastlingRights(next.castling, ['k', 'q']);
    }
  } else {
    const placed = move.promotion || movingPiece;
    setPiece(next, move.to, placed);
  }

  if (movingPiece.toLowerCase() === 'k') {
    next.castling = stripCastlingRights(next.castling, pieceColor(movingPiece) === 'w' ? ['K', 'Q'] : ['k', 'q']);
  }

  if (movingPiece.toLowerCase() === 'r') {
    if (move.from === 63) next.castling = stripCastlingRights(next.castling, ['K']);
    if (move.from === 56) next.castling = stripCastlingRights(next.castling, ['Q']);
    if (move.from === 7) next.castling = stripCastlingRights(next.castling, ['k']);
    if (move.from === 0) next.castling = stripCastlingRights(next.castling, ['q']);
  }

  if (move.captured && move.to === 63) next.castling = stripCastlingRights(next.castling, ['K']);
  if (move.captured && move.to === 56) next.castling = stripCastlingRights(next.castling, ['Q']);
  if (move.captured && move.to === 7) next.castling = stripCastlingRights(next.castling, ['k']);
  if (move.captured && move.to === 0) next.castling = stripCastlingRights(next.castling, ['q']);

  if (movingPiece.toLowerCase() === 'p' && Math.abs(move.to - move.from) === 16) {
    next.epSquare = (move.from + move.to) / 2;
  }

  next.halfmove = (movingPiece.toLowerCase() === 'p' || move.captured || move.flags.includes('e')) ? 0 : next.halfmove + 1;
  if (state.turn === 'b') next.fullmove += 1;
  next.turn = opposite(state.turn);
  return next;
}

export function generateLegalMoves(state) {
  const pseudo = generatePseudoLegalMoves(state);
  return pseudo.filter((move) => {
    const next = applyMove(state, move);
    return !inCheck(next, state.turn);
  }).map((move) => ({ ...move }));
}

function moveDisambiguation(candidates, move, state) {
  const same = candidates.filter((m) => m.to === move.to && m.from !== move.from && state.board[m.from]?.toLowerCase() === move.piece.toLowerCase());
  if (!same.length) return '';

  const sameFile = same.some((m) => fileOf(m.from) === fileOf(move.from));
  const sameRank = same.some((m) => rankOf(m.from) === rankOf(move.from));
  const from = indexToCoord(move.from);

  if (!sameFile) return from[0];
  if (!sameRank) return from[1];
  return from;
}

export function moveToSAN(state, move, legalMoves = null) {
  const candidates = legalMoves || generateLegalMoves(state);
  if (move.castle === 'K' || move.castle === 'k') return annotateCheckSuffix(state, move, 'O-O');
  if (move.castle === 'Q' || move.castle === 'q') return annotateCheckSuffix(state, move, 'O-O-O');

  const piece = move.piece;
  const type = piece.toLowerCase();
  const to = indexToCoord(move.to);
  const capture = !!move.captured || move.flags.includes('e');
  let san = '';

  if (type !== 'p') {
    san += piece.toUpperCase();
    const samePieceCandidates = candidates.filter((m) => m.piece.toLowerCase() === type && m.to === move.to);
    san += moveDisambiguation(samePieceCandidates, move, state);
  } else if (capture) {
    san += indexToCoord(move.from)[0];
  }

  if (capture) san += 'x';
  san += to;

  if (move.promotion) {
    san += `=${move.promotion.toUpperCase()}`;
  }

  return annotateCheckSuffix(state, move, san);
}

function annotateCheckSuffix(state, move, san) {
  const next = applyMove(state, move);
  const enemyMoves = generateLegalMoves(next);
  if (enemyMoves.length === 0) {
    if (inCheck(next, next.turn)) return `${san}#`;
    return san;
  }
  if (inCheck(next, next.turn)) return `${san}+`;
  return san;
}

export function parseUCIMove(state, uci) {
  if (!uci || uci.length < 4) return null;
  const from = coordToIndex(uci.slice(0, 2));
  const to = coordToIndex(uci.slice(2, 4));
  if (from < 0 || to < 0) return null;
  const promo = uci[4] ? (state.turn === 'w' ? uci[4].toUpperCase() : uci[4].toLowerCase()) : null;
  const moves = generateLegalMoves(state);
  return moves.find((move) => move.from === from && move.to === to && ((move.promotion || null) === (promo || null))) || null;
}

export function legalMovesFrom(state, fromIndex) {
  return generateLegalMoves(state).filter((m) => m.from === fromIndex);
}

export function gameOutcome(state, repetitionCount = 1) {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) {
    return inCheck(state, state.turn)
      ? { type: 'checkmate', winner: opposite(state.turn), reason: 'Checkmate' }
      : { type: 'stalemate', winner: null, reason: 'Stalemate' };
  }

  if (state.halfmove >= 100) {
    return { type: 'draw', winner: null, reason: '50-move rule' };
  }

  if (repetitionCount >= 3) {
    return { type: 'draw', winner: null, reason: 'Threefold repetition' };
  }

  if (isInsufficientMaterial(state)) {
    return { type: 'draw', winner: null, reason: 'Insufficient material' };
  }

  return null;
}

export function isInsufficientMaterial(state) {
  const pieces = state.board.filter(Boolean);
  const stripped = pieces.map((p) => p.toLowerCase()).sort().join('');
  if (stripped === 'kk') return true;
  if (['bkk', 'kkn', 'kkn', 'bkk'].includes(stripped)) return true;
  if (pieces.length === 4) {
    const bishops = [];
    for (let i = 0; i < 64; i += 1) {
      const p = state.board[i];
      if (p && p.toLowerCase() === 'b') bishops.push({ index: i, color: pieceColor(p) });
    }
    if (bishops.length === 2) {
      const c1 = (rankOf(bishops[0].index) + fileOf(bishops[0].index)) % 2;
      const c2 = (rankOf(bishops[1].index) + fileOf(bishops[1].index)) % 2;
      if (c1 === c2) return true;
    }
  }
  return false;
}

export function materialSummary(state) {
  const capturedByWhite = [];
  const capturedByBlack = [];
  const starting = {
    w: ['Q', 'R', 'R', 'B', 'B', 'N', 'N', ...Array(8).fill('P')],
    b: ['q', 'r', 'r', 'b', 'b', 'n', 'n', ...Array(8).fill('p')]
  };
  const onBoard = { w: [], b: [] };
  for (const piece of state.board) {
    if (!piece) continue;
    onBoard[pieceColor(piece)].push(piece);
  }
  for (const piece of starting.w) {
    const idx = onBoard.w.indexOf(piece);
    if (idx >= 0) onBoard.w.splice(idx, 1);
    else capturedByBlack.push(piece);
  }
  for (const piece of starting.b) {
    const idx = onBoard.b.indexOf(piece);
    if (idx >= 0) onBoard.b.splice(idx, 1);
    else capturedByWhite.push(piece);
  }
  return { capturedByWhite, capturedByBlack };
}

export function initialState() {
  return createGameState(STANDARD_START_FEN);
}

export function legalMoveCount(state) {
  return generateLegalMoves(state).length;
}
