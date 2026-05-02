import { PIECE_TO_UNICODE } from './constants.js';
import { findKing, inCheck, materialSummary } from './engine.js';
import { indexToCoord } from './utils.js';

const PIECE_NAMES = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king'
};

const PROMOTION_ORDER = ['q', 'r', 'b', 'n'];

function formatClock(seconds) {
  if (!Number.isFinite(seconds)) return '\u221e';
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const remain = total % 60;
  return `${minutes}:${String(remain).padStart(2, '0')}`;
}

function pieceLabel(piece) {
  if (!piece) return 'empty';
  const color = piece === piece.toUpperCase() ? 'White' : 'Black';
  return `${color} ${PIECE_NAMES[piece.toLowerCase()]}`;
}

export class ChessUI {
  constructor(root) {
    this.root = root;
    this.boardEl = root.querySelector('#board');
    this.moveListEl = root.querySelector('#moveList');
    this.gameStatusEl = root.querySelector('#gameStatus');
    this.bridgeStatusEl = root.querySelector('#bridgeStatus');
    this.turnLabelEl = root.querySelector('#turnLabel');
    this.resultLabelEl = root.querySelector('#resultLabel');
    this.lastMoveTextEl = root.querySelector('#lastMoveText');
    this.whiteClockEl = root.querySelector('#whiteClock');
    this.blackClockEl = root.querySelector('#blackClock');
    this.whiteClockCardEl = root.querySelector('#whiteClockCard');
    this.blackClockCardEl = root.querySelector('#blackClockCard');
    this.capturedWhiteEl = root.querySelector('#capturedWhite');
    this.capturedBlackEl = root.querySelector('#capturedBlack');
    this.evalTextEl = root.querySelector('#evalText');
    this.nodesTextEl = root.querySelector('#nodesText');
    this.depthTextEl = root.querySelector('#depthText');
    this.repetitionTextEl = root.querySelector('#repetitionText');
    this.bridgeLogEl = root.querySelector('#bridgeLog');
    this.promotionDialogEl = root.querySelector('#promotionDialog');
    this.promotionChoicesEl = root.querySelector('#promotionChoices');
    this.promotionCancelBtn = root.querySelector('#promotionCancelBtn');
    this.dragGhostEl = root.querySelector('#dragGhost');
    this.boardArrowsEl = root.querySelector('#boardArrows');

    this.orientation = 'w';
    this.selected = null;
    this.legalTargets = [];
    this.lastMove = null;
    this.arrow = null;
    this.onSquareClick = null;

    this.renderBoardSquares();
  }

  renderBoardSquares() {
    this.boardEl.innerHTML = '';
    const indices = this.getRenderOrder();
    indices.forEach((index, renderPos) => {
      const square = document.createElement('button');
      square.type = 'button';
      square.className = 'square';
      square.dataset.index = index;
      square.dataset.renderPos = renderPos;
      square.addEventListener('click', () => this.onSquareClick?.(Number(square.dataset.index)));

      const light = (Math.floor(index / 8) + (index % 8)) % 2 === 0;
      square.classList.add(light ? 'light' : 'dark');

      this.boardEl.appendChild(square);
    });
  }

  getRenderOrder() {
    const indices = [];
    if (this.orientation === 'w') {
      for (let i = 0; i < 64; i += 1) indices.push(i);
    } else {
      for (let rank = 7; rank >= 0; rank -= 1) {
        for (let file = 7; file >= 0; file -= 1) {
          indices.push(rank * 8 + file);
        }
      }
    }
    return indices;
  }

  setOrientation(color) {
    this.orientation = color;
    this.renderBoardSquares();
    this.renderArrow();
  }

  flip() {
    this.setOrientation(this.orientation === 'w' ? 'b' : 'w');
  }

  clearSelection() {
    this.selected = null;
    this.legalTargets = [];
  }

  setSelection(index, targets) {
    this.selected = index;
    this.legalTargets = targets;
  }

  setTheme(theme) {
    this.boardEl.classList.remove('theme-classic', 'theme-midnight', 'theme-forest');
    this.boardEl.classList.add(`theme-${theme}`);
  }

  setPieceTheme(theme) {
    this.boardEl.classList.remove('pieces-classic', 'pieces-wood', 'pieces-glass');
    this.boardEl.classList.add(`pieces-${theme}`);
  }

  setArrow(move, kind = 'best') {
    this.arrow = move ? { move, kind } : null;
    this.renderArrow();
  }

  clearArrow() {
    this.arrow = null;
    this.renderArrow();
  }

  squareCenter(index) {
    const renderPos = this.getRenderOrder().indexOf(index);
    if (renderPos < 0) return null;
    return {
      x: (renderPos % 8) * 12.5 + 6.25,
      y: Math.floor(renderPos / 8) * 12.5 + 6.25
    };
  }

  renderArrow() {
    if (!this.boardArrowsEl) return;
    this.boardArrowsEl.replaceChildren();
    if (!this.arrow?.move) return;

    const from = this.squareCenter(this.arrow.move.from);
    const to = this.squareCenter(this.arrow.move.to);
    if (!from || !to) return;

    this.boardArrowsEl.innerHTML = `
      <defs>
        <marker id="arrowHead" markerWidth="4" markerHeight="4" refX="3.4" refY="2" orient="auto">
          <polygon points="0 0, 3.8 2, 0 4"></polygon>
        </marker>
      </defs>
      <line class="board-arrow-line ${this.arrow.kind}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" marker-end="url(#arrowHead)"></line>
    `;
  }

  startDrag(piece, x, y) {
    if (!this.dragGhostEl || !piece) return;
    const boardBox = this.boardEl.getBoundingClientRect();
    const squareSize = boardBox.width / 8;
    this.dragGhostEl.hidden = false;
    this.dragGhostEl.textContent = PIECE_TO_UNICODE[piece];
    this.dragGhostEl.className = `drag-ghost ${piece === piece.toUpperCase() ? 'white-piece' : 'black-piece'}`;
    this.dragGhostEl.style.setProperty('--drag-size', `${squareSize}px`);
    this.moveDrag(x, y);
  }

  moveDrag(x, y) {
    if (!this.dragGhostEl || this.dragGhostEl.hidden) return;
    this.dragGhostEl.style.left = `${x}px`;
    this.dragGhostEl.style.top = `${y}px`;
  }

  endDrag() {
    if (!this.dragGhostEl) return;
    this.dragGhostEl.hidden = true;
    this.dragGhostEl.textContent = '';
    this.dragGhostEl.removeAttribute('style');
  }

  squareIndexAtPoint(x, y) {
    const rect = this.boardEl.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
    const file = Math.min(7, Math.max(0, Math.floor((x - rect.left) / (rect.width / 8))));
    const rank = Math.min(7, Math.max(0, Math.floor((y - rect.top) / (rect.height / 8))));
    return this.getRenderOrder()[rank * 8 + file] ?? null;
  }

  choosePromotion(color, moves) {
    const promotionMoves = [...moves]
      .filter((move) => move.promotion)
      .sort((a, b) => PROMOTION_ORDER.indexOf(a.promotion.toLowerCase()) - PROMOTION_ORDER.indexOf(b.promotion.toLowerCase()));

    if (promotionMoves.length <= 1) {
      return Promise.resolve(promotionMoves[0] || null);
    }

    return new Promise((resolve) => {
      let settled = false;
      const previousFocus = document.activeElement;

      const cleanup = (move = null) => {
        if (settled) return;
        settled = true;
        this.promotionDialogEl.hidden = true;
        this.promotionChoicesEl.replaceChildren();
        this.promotionCancelBtn.onclick = null;
        this.promotionDialogEl.onclick = null;
        document.removeEventListener('keydown', onKeyDown);
        if (previousFocus instanceof HTMLElement) previousFocus.focus();
        resolve(move);
      };

      const onKeyDown = (event) => {
        if (event.key === 'Escape') cleanup(null);
      };

      this.promotionChoicesEl.replaceChildren();
      for (const move of promotionMoves) {
        const piece = move.promotion;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'promotion-choice';
        button.textContent = PIECE_TO_UNICODE[piece];
        button.setAttribute('aria-label', `Promote to ${PIECE_NAMES[piece.toLowerCase()]}`);
        button.addEventListener('click', () => cleanup(move));
        this.promotionChoicesEl.appendChild(button);
      }

      this.promotionCancelBtn.onclick = () => cleanup(null);
      this.promotionDialogEl.onclick = (event) => {
        if (event.target === this.promotionDialogEl) cleanup(null);
      };
      document.addEventListener('keydown', onKeyDown);

      this.promotionDialogEl.hidden = false;
      this.promotionDialogEl.dataset.color = color;
      this.promotionChoicesEl.querySelector('button')?.focus();
    });
  }

  render(game, engineStats = null) {
    const state = game.state;
    const moveTargets = new Map(this.legalTargets.map((move) => [move.to, move]));
    const kingSquare = findKing(state, state.turn);

    [...this.boardEl.children].forEach((el) => {
      const index = Number(el.dataset.index);
      const piece = state.board[index];
      const squareName = indexToCoord(index);
      el.innerHTML = '';
      el.classList.remove('selected', 'legal', 'capture', 'last-from', 'last-to', 'check');
      el.setAttribute('aria-label', `${squareName}, ${pieceLabel(piece)}`);
      el.title = `${squareName} ${pieceLabel(piece)}`;

      const pieceSpan = document.createElement('span');
      pieceSpan.className = `piece ${piece ? (piece === piece.toUpperCase() ? 'white-piece' : 'black-piece') : ''}`;
      pieceSpan.textContent = piece ? PIECE_TO_UNICODE[piece] : '';
      el.appendChild(pieceSpan);

      const renderPos = Number(el.dataset.renderPos);
      const rankLabel = document.createElement('span');
      rankLabel.className = 'coord rank';
      if (renderPos % 8 === 0) {
        rankLabel.textContent = squareName[1];
        el.appendChild(rankLabel);
      }
      const fileLabel = document.createElement('span');
      fileLabel.className = 'coord file';
      if (renderPos >= 56) {
        fileLabel.textContent = squareName[0];
        el.appendChild(fileLabel);
      }

      if (index === this.selected) el.classList.add('selected');
      if (moveTargets.has(index)) {
        el.classList.add('legal');
        if (moveTargets.get(index).captured) el.classList.add('capture');
      }
      if (this.lastMove?.from === index) el.classList.add('last-from');
      if (this.lastMove?.to === index) el.classList.add('last-to');
      if (index === kingSquare && inCheck(state, state.turn)) {
        if (piece?.toLowerCase() === 'k') el.classList.add('check');
      }
    });

    this.gameStatusEl.textContent = game.outcome ? game.outcome.reason : (state.turn === 'w' ? 'White to move' : 'Black to move');
    this.turnLabelEl.textContent = state.turn === 'w' ? 'White to move' : 'Black to move';
    this.resultLabelEl.textContent = game.outcome
      ? `${game.outcome.reason}${game.outcome.winner ? ` \u2022 ${game.outcome.winner === 'w' ? 'White' : 'Black'} wins` : ''}`
      : 'In progress';

    this.whiteClockEl.textContent = game.baseSeconds ? formatClock(game.clocks.w) : '\u221e';
    this.blackClockEl.textContent = game.baseSeconds ? formatClock(game.clocks.b) : '\u221e';
    this.whiteClockCardEl.classList.toggle('active', state.turn === 'w' && !game.outcome);
    this.blackClockCardEl.classList.toggle('active', state.turn === 'b' && !game.outcome);

    const material = materialSummary(state);
    this.capturedWhiteEl.textContent = material.capturedByWhite.map((p) => PIECE_TO_UNICODE[p]).join(' ') || '\u2014';
    this.capturedBlackEl.textContent = material.capturedByBlack.map((p) => PIECE_TO_UNICODE[p]).join(' ') || '\u2014';
    this.lastMoveTextEl.textContent = this.lastMove?.san || '\u2014';

    this.moveListEl.innerHTML = '';
    let currentLi = null;
    game.history.forEach((entry, index) => {
      if (!entry.san) return;
      if (index % 2 === 0) {
        currentLi = document.createElement('li');
        currentLi.textContent = entry.san;
        this.moveListEl.appendChild(currentLi);
      } else if (currentLi) {
        currentLi.textContent += `   ${entry.san}`;
      }
    });
    this.moveListEl.scrollTop = this.moveListEl.scrollHeight;

    if (engineStats) {
      this.evalTextEl.textContent = engineStats.evaluation.toFixed(2);
      this.nodesTextEl.textContent = String(engineStats.nodes);
      this.depthTextEl.textContent = String(engineStats.depth);
    }
    this.repetitionTextEl.textContent = `${game.currentRepetition()}x`;
    this.renderArrow();
  }

  setLastMove(moveInfo) {
    this.lastMove = moveInfo;
  }

  appendBridgeLog(kind, text) {
    const entry = document.createElement('div');
    entry.className = `log-entry ${kind}`;
    entry.textContent = text;
    this.bridgeLogEl.prepend(entry);
    while (this.bridgeLogEl.children.length > 30) {
      this.bridgeLogEl.removeChild(this.bridgeLogEl.lastChild);
    }
  }

  setBridgeStatus(text) {
    this.bridgeStatusEl.textContent = text;
  }
}
