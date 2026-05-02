const STORAGE_KEY = 'chessup.bluetooth.config.v1';

export const DEFAULT_CHESSUP_CONFIG = {
  deviceNamePrefix: 'ChessUp',
  serviceUuid: '',
  notifyCharacteristicUuid: '',
  writeCharacteristicUuid: '',
  protocol: 'uci'
};

export function sanitizeBluetoothConfig(config = {}) {
  return {
    deviceNamePrefix: String(config.deviceNamePrefix || DEFAULT_CHESSUP_CONFIG.deviceNamePrefix).trim() || DEFAULT_CHESSUP_CONFIG.deviceNamePrefix,
    serviceUuid: String(config.serviceUuid || '').trim().toLowerCase(),
    notifyCharacteristicUuid: String(config.notifyCharacteristicUuid || '').trim().toLowerCase(),
    writeCharacteristicUuid: String(config.writeCharacteristicUuid || '').trim().toLowerCase(),
    protocol: ['uci', 'json', 'jsonl'].includes(config.protocol) ? config.protocol : DEFAULT_CHESSUP_CONFIG.protocol
  };
}

export function loadChessUpConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return sanitizeBluetoothConfig(raw ? JSON.parse(raw) : DEFAULT_CHESSUP_CONFIG);
  } catch {
    return { ...DEFAULT_CHESSUP_CONFIG };
  }
}

export function saveChessUpConfig(config) {
  const clean = sanitizeBluetoothConfig(config);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  return clean;
}

export function encodeBoardPayload(payload, protocol = 'uci') {
  if (protocol === 'json') return JSON.stringify(payload);
  if (protocol === 'jsonl') return `${JSON.stringify(payload)}\n`;
  if (payload.type === 'position' || payload.type === 'fen') return payload.fen || '';
  return payload.move || '';
}

export function parseBoardText(text) {
  const clean = String(text || '').trim();
  if (!clean) return null;

  try {
    const message = JSON.parse(clean);
    if (message && typeof message === 'object') {
      if (typeof message.move === 'string') {
        return { type: 'move', move: message.move.toLowerCase(), raw: message };
      }
      if (typeof message.fen === 'string') {
        return { type: 'fen', fen: message.fen, raw: message };
      }
      if (typeof message.text === 'string') {
        return { type: 'status', text: message.text, raw: message };
      }
    }
  } catch {
    // Plain-text board protocols are handled below.
  }

  const moveMatch = clean.match(/\b([a-h][1-8][a-h][1-8][qrbn]?)\b/i);
  if (moveMatch) return { type: 'move', move: moveMatch[1].toLowerCase(), raw: clean };

  const fenParts = clean.split(/\s+/);
  if (fenParts.length >= 4 && clean.includes('/')) {
    return { type: 'fen', fen: clean, raw: clean };
  }

  return { type: 'status', text: clean, raw: clean };
}

export class ChessUpBluetoothAdapter {
  constructor({ log = () => {}, onMove = () => {}, onFen = () => {}, onStatus = () => {} } = {}) {
    this.log = log;
    this.onMove = onMove;
    this.onFen = onFen;
    this.onStatus = onStatus;
    this.config = loadChessUpConfig();
    this.device = null;
    this.server = null;
    this.notifyCharacteristic = null;
    this.writeCharacteristic = null;
    this.connected = false;
    this.decoder = new TextDecoder();
    this.encoder = new TextEncoder();
    this.boundNotification = this.handleNotification.bind(this);
    this.boundDisconnect = this.handleDisconnect.bind(this);
  }

  isSupported() {
    return Boolean(navigator.bluetooth);
  }

  setConfig(config) {
    this.config = saveChessUpConfig(config);
    return this.config;
  }

  missingConfigFields(config = this.config) {
    const missing = [];
    if (!config.serviceUuid) missing.push('service UUID');
    if (!config.notifyCharacteristicUuid) missing.push('notify characteristic UUID');
    if (!config.writeCharacteristicUuid) missing.push('write characteristic UUID');
    return missing;
  }

  async connect(config = this.config) {
    this.config = sanitizeBluetoothConfig(config);
    const missing = this.missingConfigFields(this.config);
    if (missing.length) {
      throw new Error(`Missing ChessUp Bluetooth API config: ${missing.join(', ')}`);
    }
    if (!this.isSupported()) {
      throw new Error('Web Bluetooth is not available in this browser. Use Chrome or Edge on localhost or HTTPS.');
    }

    this.onStatus('Requesting board');
    const optionalServices = [this.config.serviceUuid];
    this.device = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: this.config.deviceNamePrefix }],
      optionalServices
    });
    this.device.addEventListener('gattserverdisconnected', this.boundDisconnect);

    this.onStatus('Connecting');
    this.server = await this.device.gatt.connect();
    const service = await this.server.getPrimaryService(this.config.serviceUuid);

    this.notifyCharacteristic = await service.getCharacteristic(this.config.notifyCharacteristicUuid);
    this.writeCharacteristic = await service.getCharacteristic(this.config.writeCharacteristicUuid);
    await this.notifyCharacteristic.startNotifications();
    this.notifyCharacteristic.addEventListener('characteristicvaluechanged', this.boundNotification);

    this.connected = true;
    this.log('system', `ChessUp Bluetooth connected: ${this.device.name || 'board'}`);
    this.onStatus('Bluetooth connected');
  }

  disconnect() {
    if (this.notifyCharacteristic) {
      this.notifyCharacteristic.removeEventListener('characteristicvaluechanged', this.boundNotification);
    }
    if (this.device) {
      this.device.removeEventListener('gattserverdisconnected', this.boundDisconnect);
      if (this.device.gatt?.connected) this.device.gatt.disconnect();
    }

    this.device = null;
    this.server = null;
    this.notifyCharacteristic = null;
    this.writeCharacteristic = null;
    this.connected = false;
    this.onStatus('Bluetooth disconnected');
  }

  async sendMove(move) {
    await this.writePayload({ type: 'move', move });
  }

  async sendPosition(fen) {
    await this.writePayload({ type: 'position', fen });
  }

  async writePayload(payload) {
    if (!this.connected || !this.writeCharacteristic) return false;
    const message = encodeBoardPayload(payload, this.config.protocol);
    if (!message) return false;
    await this.writeCharacteristic.writeValue(this.encoder.encode(message));
    this.log('outbound', `bluetooth ${message}`);
    return true;
  }

  handleNotification(event) {
    const bytes = event.target.value;
    const text = this.decoder.decode(bytes);
    this.log('inbound', `bluetooth ${text}`);
    const parsed = parseBoardText(text);
    if (!parsed) return;
    if (parsed.type === 'move') this.onMove(parsed.move);
    else if (parsed.type === 'fen') this.onFen(parsed.fen);
    else if (parsed.type === 'status') this.onStatus(parsed.text);
  }

  handleDisconnect() {
    this.connected = false;
    this.log('system', 'ChessUp Bluetooth disconnected');
    this.onStatus('Bluetooth disconnected');
  }
}
