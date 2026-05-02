import test from 'node:test';
import assert from 'node:assert/strict';

import {
  encodeBoardPayload,
  parseBoardText,
  sanitizeBluetoothConfig
} from '../src/chessup.js';

test('sanitizes ChessUp Bluetooth config', () => {
  assert.deepEqual(sanitizeBluetoothConfig({
    deviceNamePrefix: ' ChessUp  ',
    serviceUuid: ' ABCD ',
    notifyCharacteristicUuid: ' 1234 ',
    writeCharacteristicUuid: ' 5678 ',
    protocol: 'jsonl'
  }), {
    deviceNamePrefix: 'ChessUp',
    serviceUuid: 'abcd',
    notifyCharacteristicUuid: '1234',
    writeCharacteristicUuid: '5678',
    protocol: 'jsonl'
  });
});

test('encodes outbound board messages in configurable formats', () => {
  assert.equal(encodeBoardPayload({ type: 'move', move: 'e2e4' }, 'uci'), 'e2e4');
  assert.equal(encodeBoardPayload({ type: 'position', fen: '8/8/8/8/8/8/8/8 w - - 0 1' }, 'uci'), '8/8/8/8/8/8/8/8 w - - 0 1');
  assert.equal(encodeBoardPayload({ type: 'move', move: 'e2e4' }, 'json'), '{"type":"move","move":"e2e4"}');
  assert.equal(encodeBoardPayload({ type: 'move', move: 'e2e4' }, 'jsonl'), '{"type":"move","move":"e2e4"}\n');
});

test('parses inbound board text as move, fen, json, or status', () => {
  assert.deepEqual(parseBoardText('e2e4'), { type: 'move', move: 'e2e4', raw: 'e2e4' });
  assert.equal(parseBoardText('{"type":"board-move","move":"E7E8Q"}').move, 'e7e8q');
  assert.equal(parseBoardText('8/8/8/8/8/8/8/8 w - - 0 1').type, 'fen');
  assert.deepEqual(parseBoardText('battery 92%'), { type: 'status', text: 'battery 92%', raw: 'battery 92%' });
});
