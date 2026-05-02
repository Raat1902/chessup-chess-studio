import { chooseBestMove } from './ai.js';
import { BoardBridge } from './boardbridge.js';
import { botById, botLine } from './bots.js';
import { ChessUpBluetoothAdapter, loadChessUpConfig } from './chessup.js';
import { applyMove, createGameState, generateLegalMoves, inCheck, legalMovesFrom, parseFEN, parseUCIMove } from './engine.js';
import { ChessGame } from './game.js';
import { OPENING_LESSONS, PUZZLES, lessonById } from './learning.js';
import { detectOpening } from './openings.js';
import { analyzeGame } from './review.js';
import { playSound } from './sound.js';
import { ChessUI } from './ui.js';
import { PIECE_TO_UNICODE, STANDARD_START_FEN } from './constants.js';

const root = document;
const game = new ChessGame();
const ui = new ChessUI(root);

const els = {
  homeView: root.querySelector('#homeView'),
  gameView: root.querySelector('#gameView'),
  menuItems: [...root.querySelectorAll('.menu-item')],
  homeStartBtns: [...root.querySelectorAll('.home-start')],
  homeReviewBtn: root.querySelector('#homeReviewBtn'),
  openLibraryBtn: root.querySelector('#openLibraryBtn'),
  homeLibraryBtn: root.querySelector('#homeLibraryBtn'),
  modeChoices: [...root.querySelectorAll('.mode-choice')],
  colorChoices: [...root.querySelectorAll('.color-choice')],
  timeChoices: [...root.querySelectorAll('.time-choice')],
  botChoices: [...root.querySelectorAll('.bot-choice')],
  gameStatus: root.querySelector('#gameStatus'),
  profileName: root.querySelector('#profileName'),
  profileNameInput: root.querySelector('#profileNameInput'),
  profilePhotoInput: root.querySelector('#profilePhotoInput'),
  profileFallback: root.querySelector('#profileFallback'),
  profileAvatarImage: root.querySelector('#profileAvatarImage'),
  gameType: root.querySelector('#gameType'),
  playerColor: root.querySelector('#playerColor'),
  whiteMode: root.querySelector('#whiteMode'),
  blackMode: root.querySelector('#blackMode'),
  aiLevelField: root.querySelector('#aiLevelField'),
  aiLevel: root.querySelector('#aiLevel'),
  botField: root.querySelector('#botField'),
  botSelect: root.querySelector('#botSelect'),
  customBotField: root.querySelector('#customBotField'),
  customBotLevel: root.querySelector('#customBotLevel'),
  customRatingLabel: root.querySelector('#customRatingLabel'),
  botAvatar: root.querySelector('#botAvatar'),
  botName: root.querySelector('#botName'),
  botRating: root.querySelector('#botRating'),
  botMessage: root.querySelector('#botMessage'),
  setupCard: root.querySelector('#play-card'),
  botCard: root.querySelector('#bots-card'),
  chessupCard: root.querySelector('#chessup-card'),
  timePreset: root.querySelector('#timePreset'),
  newGameBtn: root.querySelector('#newGameBtn'),
  openSetupBtn: root.querySelector('#openSetupBtn'),
  resignBtn: root.querySelector('#resignBtn'),
  undoBtn: root.querySelector('#undoBtn'),
  redoBtn: root.querySelector('#redoBtn'),
  flipBtn: root.querySelector('#flipBtn'),
  copyFenBtn: root.querySelector('#copyFenBtn'),
  copyPgnBtn: root.querySelector('#copyPgnBtn'),
  fenInput: root.querySelector('#fenInput'),
  loadFenBtn: root.querySelector('#loadFenBtn'),
  themeSelect: root.querySelector('#themeSelect'),
  pieceThemeSelect: root.querySelector('#pieceThemeSelect'),
  soundToggle: root.querySelector('#soundToggle'),
  settingsCard: root.querySelector('#settings-card'),
  puzzleCard: root.querySelector('#puzzle-card'),
  puzzleTitle: root.querySelector('#puzzleTitle'),
  puzzleProgress: root.querySelector('#puzzleProgress'),
  puzzleText: root.querySelector('#puzzleText'),
  nextPuzzleBtn: root.querySelector('#nextPuzzleBtn'),
  hintPuzzleBtn: root.querySelector('#hintPuzzleBtn'),
  boardMode: root.querySelector('#boardMode'),
  uciMoveInput: root.querySelector('#uciMoveInput'),
  playUciBtn: root.querySelector('#playUciBtn'),
  connectionState: root.querySelector('#connectionState'),
  connectChessUpBtn: root.querySelector('#connectChessUpBtn'),
  disconnectChessUpBtn: root.querySelector('#disconnectChessUpBtn'),
  sendFenToBoardBtn: root.querySelector('#sendFenToBoardBtn'),
  chessupDevicePrefix: root.querySelector('#chessupDevicePrefix'),
  chessupServiceUuid: root.querySelector('#chessupServiceUuid'),
  chessupNotifyUuid: root.querySelector('#chessupNotifyUuid'),
  chessupWriteUuid: root.querySelector('#chessupWriteUuid'),
  chessupProtocol: root.querySelector('#chessupProtocol'),
  saveChessUpConfigBtn: root.querySelector('#saveChessUpConfigBtn'),
  openingName: root.querySelector('#openingName'),
  homeOpeningText: root.querySelector('#homeOpeningText'),
  reviewNowBtn: root.querySelector('#reviewNowBtn'),
  reviewAccuracy: root.querySelector('#reviewAccuracy'),
  whiteAccuracy: root.querySelector('#whiteAccuracy'),
  blackAccuracy: root.querySelector('#blackAccuracy'),
  reviewCounts: root.querySelector('#reviewCounts'),
  reviewList: root.querySelector('#reviewList'),
  gameOverDialog: root.querySelector('#gameOverDialog'),
  gameOverTitle: root.querySelector('#gameOverTitle'),
  gameOverText: root.querySelector('#gameOverText'),
  closeGameOverBtn: root.querySelector('#closeGameOverBtn'),
  rematchBtn: root.querySelector('#rematchBtn'),
  reviewDialog: root.querySelector('#reviewDialog'),
  closeReviewBtn: root.querySelector('#closeReviewBtn'),
  reviewBoard: root.querySelector('#reviewBoard'),
  reviewArrow: root.querySelector('#reviewArrow'),
  reviewBestText: root.querySelector('#reviewBestText'),
  openingLibraryDialog: root.querySelector('#openingLibraryDialog'),
  closeLibraryBtn: root.querySelector('#closeLibraryBtn'),
  lessonList: root.querySelector('#lessonList'),
  lessonBoard: root.querySelector('#lessonBoard'),
  lessonArrow: root.querySelector('#lessonArrow'),
  lessonName: root.querySelector('#lessonName'),
  lessonText: root.querySelector('#lessonText'),
  lessonPrevBtn: root.querySelector('#lessonPrevBtn'),
  lessonPlayBtn: root.querySelector('#lessonPlayBtn'),
  lessonNextBtn: root.querySelector('#lessonNextBtn'),
  lessonVideoLink: root.querySelector('#lessonVideoLink')
};

const bridge = new BoardBridge((kind, text) => ui.appendBridgeLog(kind, text));
bridge.onMove = async (uci) => {
  if (els.boardMode.value !== 'relay') return;
  await tryPlayMoveByUCI(uci, { source: 'relay' });
};
bridge.onFen = (fen) => {
  if (els.boardMode.value !== 'relay') return;
  try {
    parseFEN(fen);
    cancelPendingAI();
    game.loadFEN(fen);
    engineStats = { evaluation: 0, nodes: 0, depth: '-' };
    ui.clearSelection();
    ui.setLastMove(null);
    render();
    if (!isHumanTurn()) maybeTriggerAI();
  } catch {
    ui.appendBridgeLog('system', 'Ignored invalid FEN from relay');
  }
};
bridge.onStatus = (text) => {
  ui.setBridgeStatus(`Board: ${text}`);
};

const chessUp = new ChessUpBluetoothAdapter({
  log: (kind, text) => ui.appendBridgeLog(kind, text),
  onMove: async (uci) => {
    if (els.boardMode.value !== 'bluetooth') return;
    await tryPlayMoveByUCI(uci, { source: 'bluetooth' });
  },
  onFen: (fen) => {
    if (els.boardMode.value !== 'bluetooth') return;
    try {
      parseFEN(fen);
      cancelPendingAI();
      game.loadFEN(fen);
      engineStats = { evaluation: 0, nodes: 0, depth: '-' };
      ui.clearSelection();
      ui.setLastMove(null);
      render();
      if (!isHumanTurn()) maybeTriggerAI();
    } catch {
      ui.appendBridgeLog('system', 'Ignored invalid FEN from Bluetooth board');
    }
  },
  onStatus: (text) => {
    setConnectionState(text);
    ui.setBridgeStatus(`Board: ${text}`);
  }
});

let engineStats = { evaluation: 0, nodes: 0, depth: '-' };
let aiThinking = false;
let aiSearchId = 0;
let lastClockRenderKey = '';
let dragState = null;
let suppressNextClick = false;
let reviewForPly = -1;
let gameActive = false;
let gameOverDialogForPly = -1;
let activeMode = 'play';
let puzzleIndex = 0;
let puzzleSolved = false;
let soundEnabled = true;
let lastReviewSummary = null;
let activeLesson = OPENING_LESSONS[0];
let lessonStep = 0;
let lessonTimer = null;

function setConnectionState(text) {
  els.connectionState.textContent = text;
}

function setView(view) {
  const home = view === 'home' || view === 'library';
  els.homeView.hidden = !home;
  els.gameView.hidden = home;

  els.menuItems.forEach((item) => {
    item.classList.toggle('active', item.dataset.view === view);
  });
}

function loadProfile() {
  const name = localStorage.getItem('chessup.profile.name') || 'Guest Player';
  const photo = localStorage.getItem('chessup.profile.photo') || '';
  els.profileName.textContent = name;
  els.profileNameInput.value = name;
  if (photo) {
    els.profileAvatarImage.src = photo;
    els.profileAvatarImage.hidden = false;
    els.profileFallback.hidden = true;
  } else {
    els.profileAvatarImage.hidden = true;
    els.profileFallback.hidden = false;
  }
}

function saveProfileName() {
  const name = els.profileNameInput.value.trim() || 'Guest Player';
  localStorage.setItem('chessup.profile.name', name);
  els.profileName.textContent = name;
}

function loadSettings() {
  const boardTheme = localStorage.getItem('chessup.settings.board') || 'classic';
  const pieceTheme = localStorage.getItem('chessup.settings.pieces') || 'classic';
  soundEnabled = localStorage.getItem('chessup.settings.sound') !== 'off';
  els.themeSelect.value = boardTheme;
  els.pieceThemeSelect.value = pieceTheme;
  els.soundToggle.checked = soundEnabled;
  ui.setTheme(boardTheme);
  ui.setPieceTheme(pieceTheme);
}

function saveSettings() {
  localStorage.setItem('chessup.settings.board', els.themeSelect.value);
  localStorage.setItem('chessup.settings.pieces', els.pieceThemeSelect.value);
  localStorage.setItem('chessup.settings.sound', els.soundToggle.checked ? 'on' : 'off');
}

function miniSquareCenter(index) {
  return {
    x: (index % 8) * 12.5 + 6.25,
    y: Math.floor(index / 8) * 12.5 + 6.25
  };
}

function drawMiniArrow(svg, move) {
  if (!svg) return;
  svg.replaceChildren();
  if (!move) return;
  const markerId = `${svg.id || 'miniArrow'}Head`;
  const from = miniSquareCenter(move.from);
  const to = miniSquareCenter(move.to);
  svg.innerHTML = `
    <defs>
      <marker id="${markerId}" markerWidth="4" markerHeight="4" refX="3.4" refY="2" orient="auto">
        <polygon points="0 0, 3.8 2, 0 4"></polygon>
      </marker>
    </defs>
    <line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" marker-end="url(#${markerId})"></line>
  `;
}

function renderMiniBoard(target, state) {
  target.replaceChildren();
  for (let index = 0; index < 64; index += 1) {
    const square = document.createElement('div');
    const piece = state.board[index];
    const dark = (Math.floor(index / 8) + (index % 8)) % 2 !== 0;
    square.className = `lesson-square ${dark ? 'dark' : 'light'} ${piece ? (piece === piece.toUpperCase() ? 'white-piece' : 'black-piece') : ''}`;
    square.textContent = piece ? PIECE_TO_UNICODE[piece] : '';
    target.appendChild(square);
  }
}

function stateAfterMoves(moves, upto = moves.length) {
  let state = createGameState(STANDARD_START_FEN);
  for (let index = 0; index < upto; index += 1) {
    const move = parseUCIMove(state, moves[index]);
    if (!move) break;
    state = applyMove(state, move);
  }
  return state;
}

function ratingToLevel(rating) {
  if (rating <= 800) return 1;
  if (rating <= 1200) return 2;
  if (rating <= 1600) return 3;
  return 4;
}

function syncChoiceButtons() {
  els.modeChoices.forEach((button) => {
    button.classList.toggle('active', button.dataset.mode === els.gameType.value);
  });
  els.colorChoices.forEach((button) => {
    button.classList.toggle('active', button.dataset.color === els.playerColor.value);
  });
  els.timeChoices.forEach((button) => {
    button.classList.toggle('active', button.dataset.time === els.timePreset.value);
  });
  els.botChoices.forEach((button) => {
    button.classList.toggle('active', button.dataset.bot === els.botSelect.value);
  });
  els.customRatingLabel.textContent = els.customBotLevel.value;
}

function syncPanelVisibility() {
  const inPuzzle = activeMode === 'puzzle';
  const inSetup = !gameActive && !game.outcome && !inPuzzle;
  const usesBoard = els.gameType.value.startsWith('chessup-') || els.boardMode.value !== 'off';
  els.setupCard.hidden = !inSetup;
  els.botCard.hidden = inSetup || inPuzzle;
  els.puzzleCard.hidden = !inPuzzle;
  els.chessupCard.hidden = !usesBoard;
}

function openSetup(preset = 'computer') {
  cancelPendingAI();
  gameActive = false;
  activeMode = 'play';
  gameOverDialogForPly = -1;
  hideGameOverDialog();
  hideReviewDialog();
  ui.clearArrow();

  if (preset === 'quick') {
    els.gameType.value = 'computer';
    els.timePreset.value = '300';
    els.botSelect.value = 'mason';
  } else if (preset === 'puzzle') {
    startPuzzle(0);
    return;
  } else if (preset === 'local') {
    els.gameType.value = 'local';
    els.timePreset.value = '600';
  } else if (preset === 'bots') {
    els.gameType.value = 'computer';
    els.timePreset.value = '600';
  } else if (preset === 'chessup') {
    els.gameType.value = 'chessup-companion';
    els.timePreset.value = '600';
  } else if (preset === 'review') {
    if (game.outcome && game.history.length) runReview();
    return;
  } else {
    els.gameType.value = 'computer';
  }

  game.reset(undefined, Number(els.timePreset.value));
  engineStats = { evaluation: 0, nodes: 0, depth: '-' };
  clearReview();
  ui.clearSelection();
  ui.setLastMove(null);
  configureSidesForMode();
  updateBotPanel(selectedBot().intro);
  syncChoiceButtons();
  syncPanelVisibility();
  applyBoardMode({ publishPosition: false });
  setView(preset === 'bots' ? 'bots' : (preset === 'chessup' ? 'chessup' : 'game'));
}

function currentPuzzle() {
  return PUZZLES[puzzleIndex % PUZZLES.length];
}

function updatePuzzlePanel(message = 'Find the best move.') {
  const puzzle = currentPuzzle();
  els.puzzleTitle.textContent = puzzle.title;
  els.puzzleProgress.textContent = `${puzzleIndex + 1}/${PUZZLES.length}`;
  els.puzzleText.textContent = message;
}

function startPuzzle(index = 0) {
  cancelPendingAI();
  hideGameOverDialog();
  hideReviewDialog();
  activeMode = 'puzzle';
  gameActive = true;
  puzzleSolved = false;
  puzzleIndex = ((index % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
  const puzzle = currentPuzzle();
  els.gameType.value = 'local';
  els.timePreset.value = '0';
  els.whiteMode.value = 'human';
  els.blackMode.value = 'human';
  game.reset(puzzle.fen, 0);
  ui.setOrientation(game.state.turn);
  ui.clearSelection();
  ui.setLastMove(null);
  ui.clearArrow();
  engineStats = { evaluation: 0, nodes: 0, depth: '-' };
  clearReview();
  updatePuzzlePanel();
  syncChoiceButtons();
  syncPanelVisibility();
  render({ publishPosition: false });
  setView('puzzles');
}

function checkPuzzleMove(moveInfo) {
  const puzzle = currentPuzzle();
  const played = moveToUci(moveInfo.move);
  if (played === puzzle.solution) {
    puzzleSolved = true;
    updatePuzzlePanel('Correct — nice tactic.');
    playSound('success', soundEnabled);
    ui.setArrow(moveInfo.move, 'best');
    gameActive = false;
  } else {
    updatePuzzlePanel(`Try that one again. ${puzzle.hint}`);
    playSound('error', soundEnabled);
    game.undo();
    ui.clearSelection();
    ui.setLastMove(null);
    ui.clearArrow();
  }
  render({ publishPosition: false });
}

function renderLessonList() {
  els.lessonList.replaceChildren();
  OPENING_LESSONS.forEach((lesson) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `lesson-choice ${lesson.id === activeLesson.id ? 'active' : ''}`;
    button.innerHTML = `<strong>${lesson.name}</strong><small>${lesson.tagline}</small>`;
    button.addEventListener('click', () => {
      activeLesson = lesson;
      lessonStep = 0;
      stopLessonPlayback();
      renderLesson();
    });
    els.lessonList.appendChild(button);
  });
}

function renderLesson() {
  renderLessonList();
  const state = stateAfterMoves(activeLesson.moves, lessonStep);
  const nextMove = lessonStep < activeLesson.moves.length
    ? parseUCIMove(state, activeLesson.moves[lessonStep])
    : null;
  renderMiniBoard(els.lessonBoard, state);
  drawMiniArrow(els.lessonArrow, nextMove);
  els.lessonName.textContent = activeLesson.name;
  els.lessonText.textContent = lessonStep < activeLesson.moves.length
    ? `Move ${lessonStep + 1}: ${activeLesson.moves[lessonStep]}`
    : activeLesson.tagline;
  els.lessonVideoLink.href = activeLesson.videoUrl;
}

function openLibrary(id = activeLesson.id) {
  activeLesson = lessonById(id);
  lessonStep = 0;
  stopLessonPlayback();
  renderLesson();
  els.openingLibraryDialog.hidden = false;
  setView('library');
}

function closeLibrary() {
  stopLessonPlayback();
  els.openingLibraryDialog.hidden = true;
}

function stopLessonPlayback() {
  if (lessonTimer) {
    clearInterval(lessonTimer);
    lessonTimer = null;
  }
  els.lessonPlayBtn.textContent = 'Play';
}

function stepLesson(delta) {
  lessonStep = Math.max(0, Math.min(activeLesson.moves.length, lessonStep + delta));
  renderLesson();
}

function toggleLessonPlayback() {
  if (lessonTimer) {
    stopLessonPlayback();
    return;
  }
  if (lessonStep >= activeLesson.moves.length) lessonStep = 0;
  els.lessonPlayBtn.textContent = 'Pause';
  stepLesson(1);
  lessonTimer = setInterval(() => {
    if (lessonStep >= activeLesson.moves.length) {
      stopLessonPlayback();
      return;
    }
    stepLesson(1);
  }, 850);
}

function selectedBot() {
  const base = botById(els.botSelect.value);
  if (base.id !== 'custom') return base;

  const rating = Number(els.customBotLevel.value);
  return {
    ...base,
    level: ratingToLevel(rating),
    rating
  };
}

function updateBotPanel(message = null) {
  const bot = selectedBot();
  const isLocal = els.gameType.value === 'local';
  els.customBotField.hidden = isLocal || bot.id !== 'custom';
  els.botField.hidden = isLocal;
  els.aiLevel.value = String(bot.level);
  els.botAvatar.textContent = bot.avatar;
  els.botName.textContent = bot.name;
  els.botRating.textContent = bot.rating ? `${bot.rating}` : 'Custom';
  if (message) els.botMessage.textContent = message;
  syncChoiceButtons();
  return bot;
}

function setBotMessage(bucket) {
  if (els.gameType.value === 'local') {
    els.botMessage.textContent = 'Start a bot game and the opponent messages will show here.';
    return;
  }
  const bot = selectedBot();
  const message = bucket === 'intro' ? bot.intro : botLine(bot, bucket);
  updateBotPanel(message);
}

function currentBotColor() {
  if (els.whiteMode.value === 'ai') return 'w';
  if (els.blackMode.value === 'ai') return 'b';
  return null;
}

function botMoveBucket() {
  const botColor = currentBotColor();
  if (!botColor || !Number.isFinite(engineStats.evaluation)) return 'botMove';
  const botScore = botColor === 'w' ? engineStats.evaluation : -engineStats.evaluation;
  if (botScore > 1.2) return 'ahead';
  if (botScore < -1.2) return 'behind';
  return 'botMove';
}

function playMoveSound(moveInfo) {
  if (game.outcome?.type === 'checkmate') {
    playSound('end', soundEnabled);
  } else if (inCheck(game.state, game.state.turn)) {
    playSound('check', soundEnabled);
  } else if (moveInfo.move.captured) {
    playSound('capture', soundEnabled);
  } else {
    playSound('move', soundEnabled);
  }
}

function readChessUpConfigForm() {
  return {
    deviceNamePrefix: els.chessupDevicePrefix.value,
    serviceUuid: els.chessupServiceUuid.value,
    notifyCharacteristicUuid: els.chessupNotifyUuid.value,
    writeCharacteristicUuid: els.chessupWriteUuid.value,
    protocol: els.chessupProtocol.value
  };
}

function hydrateChessUpConfigForm(config = loadChessUpConfig()) {
  els.chessupDevicePrefix.value = config.deviceNamePrefix;
  els.chessupServiceUuid.value = config.serviceUuid;
  els.chessupNotifyUuid.value = config.notifyCharacteristicUuid;
  els.chessupWriteUuid.value = config.writeCharacteristicUuid;
  els.chessupProtocol.value = config.protocol;
}

function configureSidesForMode() {
  const mode = els.gameType.value;
  const humanColor = els.playerColor.value;
  const isLocal = mode === 'local';

  if (isLocal) {
    els.whiteMode.value = 'human';
    els.blackMode.value = 'human';
  } else {
    els.whiteMode.value = humanColor === 'w' ? 'human' : 'ai';
    els.blackMode.value = humanColor === 'b' ? 'human' : 'ai';
  }

  els.aiLevelField.hidden = true;
  els.botField.hidden = isLocal;
  els.customBotField.hidden = isLocal || els.botSelect.value !== 'custom';
  els.playerColor.disabled = isLocal;

  if (mode === 'chessup-companion') els.boardMode.value = 'companion';
  else if (mode === 'chessup-relay') els.boardMode.value = 'relay';
  else if (mode === 'chessup-bluetooth') els.boardMode.value = 'bluetooth';
  else els.boardMode.value = 'off';

  syncChoiceButtons();
  syncPanelVisibility();
}

function updateSetupPreview() {
  if (!gameActive) {
    game.reset(undefined, Number(els.timePreset.value));
    ui.clearSelection();
    ui.setLastMove(null);
  }
  configureSidesForMode();
  updateBotPanel();
  applyBoardMode({ publishPosition: false });
}

function isHumanTurn() {
  const mode = game.state.turn === 'w' ? els.whiteMode.value : els.blackMode.value;
  return mode === 'human';
}

function isOwnPiece(piece) {
  return Boolean(piece) && (
    (game.state.turn === 'w' && piece === piece.toUpperCase()) ||
    (game.state.turn === 'b' && piece === piece.toLowerCase())
  );
}

function clockRenderKey() {
  return [
    Math.floor(game.clocks.w),
    Math.floor(game.clocks.b),
    game.state.turn,
    game.outcome?.reason || ''
  ].join('|');
}

function playedUciMoves() {
  return game.history.map((entry) => moveToUci(entry.move));
}

function updateOpeningDisplay() {
  const opening = detectOpening(playedUciMoves());
  els.openingName.textContent = opening;
  els.homeOpeningText.textContent = game.history.length
    ? `Last line: ${opening}`
    : 'Finish a game to review it';
}

function render({ publishPosition = true } = {}) {
  ui.render(game, engineStats);
  updateOpeningDisplay();
  if (aiThinking) els.gameStatus.textContent = 'Computer is thinking';
  updateControls();
  lastClockRenderKey = clockRenderKey();

  if (!publishPosition) return;
  bridge.publishPosition({
    fen: game.currentFen(),
    turn: game.state.turn,
    legalMoves: generateLegalMoves(game.state).map((m) => ({
      uci: moveToUci(m),
      from: m.from,
      to: m.to
    }))
  });
}

function updateControls() {
  const canPlayTypedMove = gameActive && !aiThinking && !game.outcome && isHumanTurn();
  const bluetoothMode = els.boardMode.value === 'bluetooth';
  els.undoBtn.disabled = !gameActive || game.history.length === 0;
  els.redoBtn.disabled = game.redoStack.length === 0;
  els.playUciBtn.disabled = !canPlayTypedMove;
  els.uciMoveInput.disabled = !canPlayTypedMove;
  els.resignBtn.disabled = !gameActive || !!game.outcome;
  els.connectChessUpBtn.disabled = !bluetoothMode || chessUp.connected;
  els.disconnectChessUpBtn.disabled = !bluetoothMode || !chessUp.connected;
  els.sendFenToBoardBtn.disabled = !bluetoothMode || !chessUp.connected;
  syncPanelVisibility();
}

function moveToUci(move) {
  const files = 'abcdefgh';
  const from = `${files[move.from % 8]}${8 - Math.floor(move.from / 8)}`;
  const to = `${files[move.to % 8]}${8 - Math.floor(move.to / 8)}`;
  const promo = move.promotion ? move.promotion.toLowerCase() : '';
  return `${from}${to}${promo}`;
}

function clearReview() {
  reviewForPly = -1;
  lastReviewSummary = null;
  els.reviewAccuracy.textContent = '--';
  els.whiteAccuracy.textContent = '--';
  els.blackAccuracy.textContent = '--';
  els.reviewCounts.replaceChildren();
  els.reviewList.replaceChildren();
  els.reviewBoard?.replaceChildren();
  els.reviewArrow?.replaceChildren();
  if (els.reviewBestText) els.reviewBestText.textContent = 'Select a move to see the suggested line.';
}

function renderReview(summary) {
  lastReviewSummary = summary;
  els.reviewAccuracy.textContent = `${summary.overallAccuracy}%`;
  els.whiteAccuracy.textContent = `${summary.whiteAccuracy}%`;
  els.blackAccuracy.textContent = `${summary.blackAccuracy}%`;
  els.reviewCounts.replaceChildren();

  const labels = ['Brilliant', 'Best', 'Excellent', 'Good', 'Inaccuracy', 'Mistake', 'Blunder'];
  labels.forEach((label) => {
    const count = summary.counts[label] || 0;
    if (!count) return;
    const chip = document.createElement('span');
    chip.className = `review-chip ${label.toLowerCase()}`;
    chip.textContent = `${label}: ${count}`;
    els.reviewCounts.appendChild(chip);
  });

  els.reviewList.replaceChildren();
  summary.moveReviews.forEach((item, index) => {
    const row = document.createElement('li');
    row.className = `review-row ${item.label.toLowerCase()}`;
    row.tabIndex = 0;
    row.dataset.reviewIndex = String(index);

    const move = document.createElement('strong');
    const prefix = item.color === 'w' ? `${item.moveNumber}.` : `${item.moveNumber}...`;
    move.textContent = `${prefix} ${item.san || moveToUci(item.playedMove || item.bestMove || { from: 0, to: 0 })}`;

    const label = document.createElement('span');
    label.className = 'review-label';
    label.textContent = item.label;

    const detail = document.createElement('small');
    const bestText = item.bestMove ? ` Best: ${moveToUci(item.bestMove)}` : '';
    detail.textContent = `${item.centipawnLoss} cp loss.${bestText}`;

    row.append(move, label, detail);
    row.addEventListener('click', () => renderReviewPosition(item, row));
    row.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        renderReviewPosition(item, row);
      }
    });
    els.reviewList.appendChild(row);
  });

  renderReviewPosition(summary.moveReviews[0], els.reviewList.querySelector('.review-row'));
}

function renderReviewPosition(item, row = null) {
  if (!item) return;
  renderMiniBoard(els.reviewBoard, item.state);
  drawMiniArrow(els.reviewArrow, item.bestMove);
  ui.setArrow(item.bestMove, 'best');
  els.reviewList.querySelectorAll('.review-row').forEach((entry) => {
    entry.classList.toggle('active', entry === row);
  });
  if (els.reviewBestText) {
    const best = item.bestMove ? moveToUci(item.bestMove) : 'no engine suggestion';
    const played = item.playedMove ? moveToUci(item.playedMove) : item.san || 'played move';
    els.reviewBestText.textContent = `${item.label}: ${played}. Best move: ${best}.`;
  }
}

function hideGameOverDialog() {
  els.gameOverDialog.hidden = true;
}

function hideReviewDialog() {
  els.reviewDialog.hidden = true;
  ui.clearArrow();
}

function outcomeText() {
  if (!game.outcome) return '';
  if (game.outcome.winner) {
    return `${game.outcome.reason}. ${game.outcome.winner === 'w' ? 'White' : 'Black'} wins.`;
  }
  return game.outcome.reason;
}

function showGameOverDialog() {
  if (!game.outcome || gameOverDialogForPly === game.history.length) return;
  gameOverDialogForPly = game.history.length;
  els.gameOverTitle.textContent = game.outcome.winner
    ? `${game.outcome.winner === 'w' ? 'White' : 'Black'} wins`
    : 'Draw';
  els.gameOverText.textContent = outcomeText();
  els.reviewNowBtn.disabled = game.history.length === 0;
  els.gameOverDialog.hidden = false;
}

function runReview() {
  if (!game.outcome || !game.history.length) {
    clearReview();
    return null;
  }

  const summary = analyzeGame(game.history);
  reviewForPly = game.history.length;
  renderReview(summary);
  hideGameOverDialog();
  els.reviewDialog.hidden = false;
  return summary;
}

function finishGame() {
  gameActive = false;
  cancelPendingAI();
  syncPanelVisibility();
  render();
  setBotMessage('end');
  playSound('end', soundEnabled);
  showGameOverDialog();
}

function cancelPendingAI() {
  aiSearchId += 1;
  aiThinking = false;
}

async function afterMove(moveInfo, { source = 'app' } = {}) {
  const displayMove = {
    ...moveInfo,
    from: moveInfo.move.from,
    to: moveInfo.move.to,
    uci: moveToUci(moveInfo.move)
  };
  ui.setLastMove(displayMove);
  ui.clearSelection();
  bridge.publishMove({ ...displayMove, move: displayMove.uci });
  playMoveSound(moveInfo);
  if (els.boardMode.value === 'bluetooth' && source !== 'bluetooth') {
    chessUp.sendMove(displayMove.uci).catch((error) => {
      ui.appendBridgeLog('system', `Bluetooth send failed: ${error.message || error}`);
    });
  }

  if (source === 'bot') {
    setBotMessage(botMoveBucket());
  } else if (els.gameType.value !== 'local') {
    setBotMessage('playerMove');
  }

  render();

  if (activeMode === 'puzzle') {
    checkPuzzleMove(moveInfo);
    return;
  }

  if (game.outcome) {
    finishGame();
    return;
  }
  if (!isHumanTurn()) {
    await maybeTriggerAI();
  }
}

async function tryPlayMoveByUCI(uci, { source = 'app' } = {}) {
  if (!gameActive || aiThinking || game.outcome || !isHumanTurn()) return false;

  const move = game.legalMoveFromUCI(uci);
  if (!move) {
    ui.appendBridgeLog('system', `Illegal or invalid move: ${uci}`);
    return false;
  }
  const result = game.playMove(move);
  if (result) {
    if (els.uciMoveInput.value.trim().toLowerCase() === uci) {
      els.uciMoveInput.value = '';
    }
    await afterMove(result, { source });
    return true;
  }
  return false;
}

async function tryPlayMoveTo(index) {
  if (!gameActive) return false;
  if (index == null) {
    ui.clearSelection();
    render({ publishPosition: false });
    return false;
  }

  const candidates = ui.legalTargets;
  const matchingMoves = candidates.filter((move) => move.to === index);

  if (!matchingMoves.length) return false;

  const fenBeforePromotion = game.currentFen();
  let chosen = matchingMoves[0];
  if (matchingMoves.some((move) => move.promotion)) {
    chosen = await ui.choosePromotion(game.state.turn, matchingMoves);
    if (!chosen || game.currentFen() !== fenBeforePromotion || aiThinking || game.outcome) {
      render({ publishPosition: false });
      return false;
    }
  }

  const result = game.playMove(chosen);
  if (result) {
    await afterMove(result);
    return true;
  }
  return false;
}

ui.onSquareClick = async (index) => {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  if (!gameActive || !isHumanTurn() || aiThinking || game.outcome) return;
  const piece = game.state.board[index];

  if (ui.selected == null) {
    if (isOwnPiece(piece)) {
      ui.setSelection(index, legalMovesFrom(game.state, index));
      render({ publishPosition: false });
    }
    return;
  }

  if (await tryPlayMoveTo(index)) {
    return;
  }

  if (isOwnPiece(piece)) {
    ui.setSelection(index, legalMovesFrom(game.state, index));
  } else {
    ui.clearSelection();
  }
  render({ publishPosition: false });
};

ui.boardEl.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !gameActive || !isHumanTurn() || aiThinking || game.outcome) return;
  const square = event.target.closest('.square');
  if (!square || !ui.boardEl.contains(square)) return;
  const index = Number(square.dataset.index);
  const piece = game.state.board[index];
  if (!isOwnPiece(piece)) return;
  dragState = {
    from: index,
    piece,
    startX: event.clientX,
    startY: event.clientY,
    active: false
  };
});

window.addEventListener('pointermove', (event) => {
  if (!dragState) return;
  const distance = Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY);
  if (!dragState.active && distance < 6) return;

  if (!dragState.active) {
    dragState.active = true;
    suppressNextClick = true;
    ui.setSelection(dragState.from, legalMovesFrom(game.state, dragState.from));
    render({ publishPosition: false });
    ui.startDrag(dragState.piece, event.clientX, event.clientY);
  } else {
    ui.moveDrag(event.clientX, event.clientY);
  }
  event.preventDefault();
}, { passive: false });

window.addEventListener('pointerup', async (event) => {
  if (!dragState) return;
  const wasActive = dragState.active;
  if (wasActive) {
    suppressNextClick = true;
    const to = ui.squareIndexAtPoint(event.clientX, event.clientY);
    ui.endDrag();
    const moved = await tryPlayMoveTo(to);
    if (!moved) {
      ui.clearSelection();
      render({ publishPosition: false });
    }
  }
  dragState = null;
});

window.addEventListener('pointercancel', () => {
  if (!dragState) return;
  ui.endDrag();
  dragState = null;
  suppressNextClick = false;
});

async function maybeTriggerAI() {
  if (!gameActive || game.outcome || isHumanTurn() || aiThinking) return;

  const searchId = ++aiSearchId;
  const fenAtStart = game.currentFen();
  aiThinking = true;
  if (els.gameType.value !== 'local') updateBotPanel('Thinking...');
  render({ publishPosition: false });

  let result;
  try {
    const level = selectedBot().level || Number(els.aiLevel.value);
    result = await chooseBestMove(game.state, level, game.repetition);
  } catch (error) {
    if (searchId === aiSearchId) {
      aiThinking = false;
      ui.appendBridgeLog('system', `Engine error: ${error.message || error}`);
      render({ publishPosition: false });
    }
    return;
  }

  if (searchId !== aiSearchId || fenAtStart !== game.currentFen()) return;

  engineStats = { evaluation: result.evaluation, nodes: result.nodes, depth: result.depth };
  aiThinking = false;
  if (!result.move || game.outcome) {
    render();
    return;
  }
  const moveInfo = game.playMove(result.move);
  if (moveInfo) {
    moveInfo.san = result.san || moveInfo.san;
    await afterMove(moveInfo, { source: 'bot' });
  }
}

function fallbackCopyText(text) {
  const scratch = document.createElement('textarea');
  scratch.value = text;
  scratch.setAttribute('readonly', '');
  scratch.style.position = 'fixed';
  scratch.style.top = '-9999px';
  document.body.appendChild(scratch);
  scratch.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(scratch);
  if (!copied) throw new Error('copy failed');
}

async function copyText(text, label) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      fallbackCopyText(text);
    }
    ui.appendBridgeLog('system', `${label} copied to clipboard`);
  } catch {
    ui.appendBridgeLog('system', `Could not copy ${label.toLowerCase()}`);
  }
}

function newGame() {
  cancelPendingAI();
  hideGameOverDialog();
  hideReviewDialog();
  gameActive = true;
  activeMode = 'play';
  gameOverDialogForPly = -1;
  game.reset(undefined, Number(els.timePreset.value));
  configureSidesForMode();
  updateBotPanel();
  ui.setOrientation(els.gameType.value === 'local' ? 'w' : els.playerColor.value);
  engineStats = { evaluation: 0, nodes: 0, depth: '-' };
  clearReview();
  ui.clearSelection();
  ui.setLastMove(null);
  setBotMessage('intro');
  setView('game');
  syncPanelVisibility();
  render();
  syncFenToBoard();
  if (!isHumanTurn()) maybeTriggerAI();
}

function applyBoardMode({ publishPosition = true } = {}) {
  const mode = els.boardMode.value;
  if (mode === 'relay') bridge.setMode('bridge');
  else if (mode === 'companion') bridge.setMode('companion');
  else bridge.setMode('off');

  if (mode !== 'bluetooth' && chessUp.connected) chessUp.disconnect();

  if (mode === 'bluetooth') {
    const missing = chessUp.missingConfigFields(readChessUpConfigForm());
    setConnectionState(chessUp.connected ? 'Bluetooth connected' : (missing.length ? 'Bluetooth settings needed' : 'Bluetooth ready'));
    ui.setBridgeStatus(chessUp.connected ? 'Board: Bluetooth connected' : 'Board: Bluetooth ready');
  } else if (mode === 'relay') {
    setConnectionState('Relay mode ready');
  } else if (mode === 'companion') {
    setConnectionState('Companion mode');
  } else {
    setConnectionState('Idle');
  }
  render({ publishPosition });
}

function syncFenToBoard() {
  if (els.boardMode.value !== 'bluetooth' || !chessUp.connected) return;
  chessUp.sendPosition(game.currentFen()).catch((error) => {
    ui.appendBridgeLog('system', `Bluetooth FEN sync failed: ${error.message || error}`);
  });
}

function startFromHome(mode) {
  openSetup(mode);
}

els.menuItems.forEach((item) => {
  item.addEventListener('click', () => {
    const view = item.dataset.view;
    if (view === 'home') setView('home');
    else if (view === 'bots') openSetup('bots');
    else if (view === 'puzzles') openSetup('puzzle');
    else if (view === 'library') openLibrary();
    else if (view === 'chessup') openSetup('chessup');
    else if (view === 'review') {
      if (game.outcome && game.history.length) runReview();
      else setView('home');
    } else openSetup('computer');
  });
});
els.homeStartBtns.forEach((button) => {
  button.addEventListener('click', () => startFromHome(button.dataset.mode));
});
els.homeReviewBtn.addEventListener('click', () => {
  if (game.outcome && game.history.length) runReview();
  else openSetup('computer');
});
els.openLibraryBtn.addEventListener('click', () => openLibrary());
els.homeLibraryBtn.addEventListener('click', () => openLibrary());
els.modeChoices.forEach((button) => {
  button.addEventListener('click', () => {
    els.gameType.value = button.dataset.mode;
    updateSetupPreview();
  });
});
els.colorChoices.forEach((button) => {
  button.addEventListener('click', () => {
    els.playerColor.value = button.dataset.color;
    updateSetupPreview();
  });
});
els.timeChoices.forEach((button) => {
  button.addEventListener('click', () => {
    els.timePreset.value = button.dataset.time;
    updateSetupPreview();
  });
});
els.botChoices.forEach((button) => {
  button.addEventListener('click', () => {
    els.botSelect.value = button.dataset.bot;
    updateBotPanel(selectedBot().intro);
    updateSetupPreview();
  });
});
els.newGameBtn.addEventListener('click', newGame);
els.openSetupBtn.addEventListener('click', () => openSetup(els.gameType.value.startsWith('chessup-') ? 'chessup' : 'computer'));
els.resignBtn.addEventListener('click', () => {
  if (!gameActive || game.outcome) return;
  const winner = game.state.turn === 'w' ? 'b' : 'w';
  game.outcome = {
    type: 'resign',
    winner,
    reason: `${game.state.turn === 'w' ? 'White' : 'Black'} resigned`
  };
  finishGame();
});
els.closeGameOverBtn.addEventListener('click', hideGameOverDialog);
els.closeReviewBtn.addEventListener('click', hideReviewDialog);
els.rematchBtn.addEventListener('click', () => openSetup(els.gameType.value.startsWith('chessup-') ? 'chessup' : 'computer'));
els.closeLibraryBtn.addEventListener('click', closeLibrary);
els.lessonPrevBtn.addEventListener('click', () => stepLesson(-1));
els.lessonNextBtn.addEventListener('click', () => stepLesson(1));
els.lessonPlayBtn.addEventListener('click', toggleLessonPlayback);
els.nextPuzzleBtn.addEventListener('click', () => startPuzzle(puzzleIndex + 1));
els.hintPuzzleBtn.addEventListener('click', () => {
  updatePuzzlePanel(currentPuzzle().hint);
  const move = parseUCIMove(game.state, currentPuzzle().solution);
  ui.setArrow(move, 'best');
});
els.undoBtn.addEventListener('click', () => {
  cancelPendingAI();
  if (game.undo()) {
    clearReview();
    ui.clearSelection();
    render();
    if (!isHumanTurn()) maybeTriggerAI();
  } else {
    render({ publishPosition: false });
  }
});
els.redoBtn.addEventListener('click', () => {
  cancelPendingAI();
  if (game.redo()) {
    clearReview();
    ui.clearSelection();
    render();
    if (!isHumanTurn()) maybeTriggerAI();
  } else {
    render({ publishPosition: false });
  }
});
els.flipBtn.addEventListener('click', () => {
  ui.flip();
  render({ publishPosition: false });
});
els.profileNameInput.addEventListener('input', saveProfileName);
els.profilePhotoInput.addEventListener('change', () => {
  const file = els.profilePhotoInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const photo = String(reader.result || '');
    localStorage.setItem('chessup.profile.photo', photo);
    loadProfile();
  };
  reader.readAsDataURL(file);
});
els.copyFenBtn.addEventListener('click', () => copyText(game.currentFen(), 'FEN'));
els.copyPgnBtn.addEventListener('click', () => copyText(game.pgn(), 'PGN'));
els.loadFenBtn.addEventListener('click', () => {
  try {
    cancelPendingAI();
    game.loadFEN(els.fenInput.value.trim());
    ui.clearSelection();
    ui.setLastMove(null);
    engineStats = { evaluation: 0, nodes: 0, depth: '-' };
    clearReview();
    render();
    syncFenToBoard();
    if (!isHumanTurn()) maybeTriggerAI();
  } catch {
    ui.appendBridgeLog('system', 'That FEN is not valid');
    render({ publishPosition: false });
  }
});
els.themeSelect.addEventListener('change', () => {
  ui.setTheme(els.themeSelect.value);
  saveSettings();
});
els.pieceThemeSelect.addEventListener('change', () => {
  ui.setPieceTheme(els.pieceThemeSelect.value);
  saveSettings();
});
els.soundToggle.addEventListener('change', () => {
  soundEnabled = els.soundToggle.checked;
  saveSettings();
  playSound('move', soundEnabled);
});
els.boardMode.addEventListener('change', applyBoardMode);
els.gameType.addEventListener('change', updateSetupPreview);
els.playerColor.addEventListener('change', updateSetupPreview);
els.botSelect.addEventListener('change', () => {
  updateBotPanel(selectedBot().intro);
});
els.customBotLevel.addEventListener('change', () => {
  updateBotPanel(selectedBot().intro);
});
els.reviewNowBtn.addEventListener('click', () => {
  const summary = runReview();
  if (!summary) {
    els.botMessage.textContent = 'Play a few moves first, then review the game.';
  }
});
els.saveChessUpConfigBtn.addEventListener('click', () => {
  chessUp.setConfig(readChessUpConfigForm());
  hydrateChessUpConfigForm(chessUp.config);
  ui.appendBridgeLog('system', 'Bluetooth settings saved');
  applyBoardMode();
});
els.connectChessUpBtn.addEventListener('click', async () => {
  try {
    const config = chessUp.setConfig(readChessUpConfigForm());
    hydrateChessUpConfigForm(config);
    await chessUp.connect(config);
    await chessUp.sendPosition(game.currentFen());
  } catch (error) {
    const message = error.message || String(error);
    setConnectionState(message.includes('Missing') ? 'Bluetooth settings needed' : 'Connection failed');
    ui.setBridgeStatus('Board: connection failed');
    ui.appendBridgeLog('system', message);
  } finally {
    render({ publishPosition: false });
  }
});
els.disconnectChessUpBtn.addEventListener('click', () => {
  chessUp.disconnect();
  applyBoardMode();
});
els.sendFenToBoardBtn.addEventListener('click', syncFenToBoard);
els.playUciBtn.addEventListener('click', () => tryPlayMoveByUCI(els.uciMoveInput.value.trim().toLowerCase()));
els.uciMoveInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    tryPlayMoveByUCI(els.uciMoveInput.value.trim().toLowerCase());
  }
});
els.timePreset.addEventListener('change', () => {
  render({ publishPosition: false });
});
els.whiteMode.addEventListener('change', () => {
  cancelPendingAI();
  render({ publishPosition: false });
  if (!isHumanTurn()) maybeTriggerAI();
});
els.blackMode.addEventListener('change', () => {
  cancelPendingAI();
  render({ publishPosition: false });
  if (!isHumanTurn()) maybeTriggerAI();
});
els.aiLevel.addEventListener('change', () => {
  if (!isHumanTurn()) {
    cancelPendingAI();
    maybeTriggerAI();
  }
});

function animationLoop(now) {
  if (!gameActive) {
    game.lastTickAt = null;
    requestAnimationFrame(animationLoop);
    return;
  }

  const hadOutcome = !!game.outcome;
  game.tick(now);
  if (!hadOutcome && game.outcome) {
    finishGame();
    requestAnimationFrame(animationLoop);
    return;
  }

  const nextClockRenderKey = clockRenderKey();
  if (nextClockRenderKey !== lastClockRenderKey) {
    render({ publishPosition: false });
  }
  requestAnimationFrame(animationLoop);
}

hydrateChessUpConfigForm();
loadProfile();
loadSettings();
updateSetupPreview();
setBotMessage('intro');
clearReview();
setView('home');
requestAnimationFrame(animationLoop);
