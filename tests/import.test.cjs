const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { deflateSync } = require('node:zlib');

const source = fs.readFileSync(path.join(__dirname, '../src/files.js'), 'utf8');
const { parseFile, parsePads, example } = vm.runInNewContext(
  source + '\n;({parseFile, parsePads, example})',
  { window: { DecompressionStream }, DecompressionStream, Blob, TextDecoder, crypto }
);

test('CSV and TSV preserve pin IDs and sides', () => {
  for (const input of [example, example.replaceAll(',', '\t')]) {
    const board = parsePads(input);
    assert.equal(Object.keys(board).length, 3);
    assert.equal(board.J1[0], 0);
    assert.equal(board.TP1[0], 1);
    assert.equal(board.J1[2][1][1], 'VIN');
    assert.equal(board.TP1[2][0][1], 'VIN');
  }
});

test('rejects duplicate pins and invalid coordinates', () => {
  assert.throws(() => parsePads(example + example.split('\n')[1]), /Duplicate pin/);
  assert.throws(() => parsePads(example.replace('40,80', '40,NaN')), /coordinate/);
});

test('two-stream FZ parses synthetic pads without activating a vendor profile', async () => {
  const layout = [
    'A!REFDES!SYM_MIRROR!SYM_ROTATE!',
    'S!J1!NO!90!',
    'A!NET_NAME!REFDES!PIN_NAME!PIN_X!PIN_Y!RADIUS!',
    'S!VIN!J1!1!100!200!10!'
  ].join('\r\n');
  const bom = 'Example|test\r\nPN\tDESC\tQTY\tREF\r\nTEST\tConnector\t1\tJ1';
  const le32 = n => {
    const b = Buffer.alloc(4);
    b.writeUInt32LE(n);
    return b;
  };
  const pins = deflateSync(layout);
  const parts = deflateSync(bom);
  const data = Buffer.concat([
    le32(layout.length), pins, le32(pins.length + 8), le32(bom.length),
    parts, le32(parts.length + 8)
  ]);
  const { raw, asus } = await parseFile(data);
  assert.equal(asus, false);
  assert.equal(raw.J1[2][0][1], 'VIN');
  assert.equal(raw.J1[3], 'TEST');
});
