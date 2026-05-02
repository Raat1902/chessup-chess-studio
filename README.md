# ChessUp Chess Studio

![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-yellow)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)
![Tests](https://github.com/Raat1902/chessup-chess-studio/actions/workflows/tests.yml/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue)

A browser-based chess project I built to practice front-end development, game logic, testing, and hardware-style integration. The app supports regular chess games, bot opponents, puzzles, opening lessons, game review, PGN/FEN tools, and a ChessUp board workflow.

## Why I built it

I wanted a project that was more technical than a basic chess board. The goal was to build the core chess rules myself, connect those rules to a clean browser UI, and leave room for physical-board support through ChessUp companion and relay modes.

## Features

- Custom chess engine with legal move generation
- Castling, en passant, pawn promotion, check, checkmate, stalemate, and draw handling
- Bot games with several difficulty levels
- Local two-player mode
- Opening library with guided move playback
- Puzzle mode for simple tactics practice
- Game review with move labels and accuracy estimates
- FEN loading/copying and PGN export
- ChessUp companion mode, relay-channel mode, and configurable Web Bluetooth adapter
- Node test suite for engine rules, PGN/FEN behavior, review logic, puzzles, openings, and ChessUp message parsing

## Tech stack

- HTML
- CSS
- JavaScript ES modules
- Node.js test runner
- Web Bluetooth API support for configurable board experiments
- BroadcastChannel API for relay-mode board messages

## Run locally

```bash
cd chessup-chess-studio
npm run serve
```

Then open the URL printed in the terminal. By default, the app starts at:

```text
http://localhost:8080
```

If port `8080` is already being used, the local server automatically tries the next open port and prints the new URL.

## Run tests

```bash
npm test
```

## ChessUp board modes

### Companion mode

Use the browser app for legal moves, clocks, bot play, FEN, PGN, and review while playing the same moves on a physical ChessUp board.

### Relay mode

Relay mode is for a browser extension, native wrapper, or small local tool that talks to the board and forwards normalized messages into the app.

Channel name:

```text
chessup-board-bridge
```

Inbound messages accepted by the app:

```js
{ type: "board-move", move: "e2e4" }
{ type: "board-fen", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" }
{ type: "board-status", text: "ChessUp relay connected" }
```

Outbound messages sent by the app:

```js
{ type: "app-ready" }
{ type: "position", fen, turn, legalMoves }
{ type: "move-played", move, san, fen }
```

Relay test page:

```text
http://localhost:8080/tools/bridge-example.html
```

Use the port shown in your terminal if the server does not start on `8080`.

### Web Bluetooth mode

The Web Bluetooth adapter in `src/chessup.js` is configurable. It can request a ChessUp-like Bluetooth device, connect to a GATT service, subscribe to a notify characteristic, and write moves or FEN data to a write characteristic.

Because the public ChessUp UUIDs and packet details are not included in this project, Bluetooth mode needs these values before it can be used with real hardware:

- device name prefix
- service UUID
- notify characteristic UUID
- write characteristic UUID
- payload format: UCI text, JSON, or JSON lines

## Project structure

```text
chessup-chess-studio/
├── index.html
├── styles.css
├── package.json
├── src/
│   ├── ai.js
│   ├── app.js
│   ├── boardbridge.js
│   ├── chessup.js
│   ├── engine.js
│   ├── game.js
│   ├── learning.js
│   ├── openings.js
│   ├── review.js
│   └── ui.js
├── tests/
└── tools/
```

## Notes

This is a personal portfolio project, not an official ChessUp product. The companion and relay modes are the safest ways to use the board workflow without relying on undocumented Bluetooth details.
