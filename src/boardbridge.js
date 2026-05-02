
export class BoardBridge {
  constructor(logFn = () => {}) {
    this.log = logFn;
    this.mode = 'off';
    this.channel = null;
    this.boundMessage = this.handleMessage.bind(this);
    this.onMove = null;
    this.onFen = null;
    this.onStatus = null;
    this.ready = false;
  }

  setMode(mode) {
    if (this.mode === mode) return;
    if (this.channel) {
      this.channel.removeEventListener('message', this.boundMessage);
      this.channel.close();
      this.channel = null;
    }
    this.mode = mode;
    this.ready = false;

    if (mode === 'bridge') {
      this.channel = new BroadcastChannel('chessup-board-bridge');
      this.channel.addEventListener('message', this.boundMessage);
      this.ready = true;
      this.send({ type: 'app-ready' }, 'system');
      this.log('system', 'Relay channel open: chessup-board-bridge');
      this.onStatus?.('Relay mode ready');
    } else if (mode === 'companion') {
      this.log('system', 'Companion mode is on. Play the same moves on the physical board.');
      this.onStatus?.('Companion mode');
    } else {
      this.log('system', 'Board connection mode is off.');
      this.onStatus?.('Idle');
    }
  }

  handleMessage(event) {
    const message = event.data;
    if (!message || typeof message !== 'object') return;
    this.log('inbound', JSON.stringify(message));
    if (message.type === 'board-move' && typeof message.move === 'string') {
      this.onMove?.(message.move);
    } else if (message.type === 'board-fen' && typeof message.fen === 'string') {
      this.onFen?.(message.fen);
    } else if (message.type === 'board-status' && typeof message.text === 'string') {
      this.onStatus?.(message.text);
    }
  }

  send(payload, kind = 'outbound') {
    if (this.channel) this.channel.postMessage(payload);
    this.log(kind, JSON.stringify(payload));
  }

  publishPosition({ fen, turn, legalMoves }) {
    if (this.mode === 'bridge') {
      this.send({ type: 'position', fen, turn, legalMoves }, 'outbound');
    }
  }

  publishMove({ move, san, fen }) {
    if (this.mode === 'bridge') {
      this.send({ type: 'move-played', move, san, fen }, 'outbound');
    }
  }
}
