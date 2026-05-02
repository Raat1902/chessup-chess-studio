import { FILES } from './constants.js';

export function indexToCoord(index) {
  const file = index % 8;
  const rank = 8 - Math.floor(index / 8);
  return `${FILES[file]}${rank}`;
}

export function coordToIndex(coord) {
  if (!/^[a-h][1-8]$/.test(coord)) return -1;
  const file = coord.charCodeAt(0) - 97;
  const rank = Number(coord[1]);
  return (8 - rank) * 8 + file;
}

export function cloneState(state) {
  return {
    board: [...state.board],
    turn: state.turn,
    castling: state.castling,
    epSquare: state.epSquare,
    halfmove: state.halfmove,
    fullmove: state.fullmove
  };
}

export function pieceColor(piece) {
  if (!piece) return null;
  return piece === piece.toUpperCase() ? 'w' : 'b';
}

export function opposite(color) {
  return color === 'w' ? 'b' : 'w';
}

export function isOnBoard(index) {
  return index >= 0 && index < 64;
}

export function rankOf(index) {
  return Math.floor(index / 8);
}

export function fileOf(index) {
  return index % 8;
}

export function isSlidingPiece(piece) {
  return ['b', 'r', 'q'].includes(piece.toLowerCase());
}

export function deepFreeze(value) {
  return Object.freeze(value);
}
