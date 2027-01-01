// The art of the alpacas: that the pictures are as big as assets/alpacas.json says, and that
// every coat there can be has all its colours and a name.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { allColorKeys } from '../../genetics/color.js';
import { coatName } from '../../ui/alpacaText.js';
import { kindOf } from '../alpacaArt.js';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root));
const art = JSON.parse(read('assets/alpacas.json'));
const { sheets, ramps, coats } = art;

const sizeOf = (file) => {
  const png = read(file);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

test('the pictures are as big as alpacas.json says', () => {
  Object.values(sheets.sizes).forEach(({ file, frameSize: [w, h] }) => {
    assert.deepEqual(sizeOf(file), [sheets.columns.length * w, sheets.kinds.length * sheets.rows.length * h], file);
  });
  ['hearts', 'gate'].forEach((id) => {
    const { file, frameSize: [w, h], frames } = art[id];
    assert.deepEqual(sizeOf(file), [frames.length * (id === 'gate' ? 2 : 1) * w, h], file);
  });
  ['fleece', 'hay'].forEach((id) => assert.deepEqual(sizeOf(art[id].file), art[id].size, id));
});

test('every coat there can be has all its colours, and a name of its own', () => {
  const keys = allColorKeys();
  assert.deepEqual(Object.keys(coats).sort(), [...keys].sort());
  keys.forEach((key) => {
    const coat = coats[key];
    sheets.parts.forEach((part) => assert.equal(ramps[coat[part]]?.length, 6, `${key} has no ${part}`));
    sheets.singles.forEach((single) => assert.match(coat[single], /^#[0-9a-f]{6}$/, `${key} has no ${single}`));
  });
  Object.values(ramps).flat().forEach((color) => assert.match(color, /^#[0-9a-f]{6}$/));
  assert.equal(new Set(keys.map(coatName)).size, keys.length);
  assert.throws(() => coatName('purple'));
});

test('there is a drawing for every alpaca there can be', () => {
  const needed = ['huacaya', 'suri'].flatMap((fleece) => ['shorn', 'half', 'full']
    .map((wool) => kindOf({ fleece, wool, isCria: false })));
  assert.deepEqual([...needed, kindOf({ fleece: 'suri', wool: 'full', isCria: true })], sheets.kinds);
  // The frames each pose goes through are there.
  const { columns, idle, walk, graze, lie, sleep } = sheets;
  [idle, walk, graze, lie, [sleep]].flat().forEach((frame) => assert.ok(columns[frame], `there is no frame ${frame}`));
});
