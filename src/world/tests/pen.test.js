// The ranch's pen: that the only way in is by its gate, that the alpacas have a clear piece of
// ground in there, and that the rancher can get to everything around it. The walking is done
// for real, with the rancher's own hitbox, on the same solid boxes the scene uses.

import test from 'node:test';
import assert from 'node:assert/strict';

import { HERD, INTERIORS, TILE } from '../../config.js';
import * as ranchMap from '../ranchMap.js';
import { boxFromRect } from '../rects.js';
import { buildings, fences, readJson, solids, walk, walker } from './onTheRanch.js';

const { PEN, SPAWN, WORLD_HEIGHT } = ranchMap;

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const middleOf = ([col, row]) => [(col + 0.5) * TILE, (row + 0.5) * TILE];
const start = middleOf(SPAWN.tile);
const ground = ranchMap.penGround();
const { gate: { col: gateCol, rows: gateRows } } = PEN;
const gateway = {
  x: gateCol * TILE, y: gateRows[0] * TILE, w: TILE, h: (gateRows[1] + 1 - gateRows[0]) * TILE,
};

test('the gate is the only way into the pen', () => {
  assert.ok(walk(start).touches(ground));
  assert.equal(walk(start, [gateway]).touches(ground), false, 'there is a gap in the fence');
});

test('the gate is wide enough to walk through without aiming', () => {
  const { touches } = walk(start, [{ ...ground, x: gateway.x + gateway.w }]);
  for (let y = gateway.y + walker.feet.h; y < gateway.y + gateway.h - TILE / 2; y += 4) {
    assert.ok(touches({ x: gateway.x + TILE / 2, y, w: 1, h: 1 }), `something is in the way at ${y}`);
  }
});

test('nothing stands where the alpacas walk, and it is theirs to lie down in', () => {
  const inTheWay = solids.filter((box) => overlap(box, ground));
  assert.deepEqual(inTheWay, []);
  // Room for a herd several times as big as the first one.
  assert.ok((ground.w * ground.h) / 46 ** 2 > 5 * HERD.startFleeces.length);
});

test('the rancher can get to both doors, all over the pen, and off to town', () => {
  const { seconds, touches } = walk(start);
  Object.values(INTERIORS).forEach((file) => {
    const { building, entryTrigger, exitSpawnFeet } = readJson(file).exteriorLink;
    const at = buildings[building];
    if (!at) return; // it is in town
    assert.ok(touches(boxFromRect(entryTrigger, at.scale, at.left, at.top)), `no way into the ${building}`);
    const [x, y] = exitSpawnFeet;
    assert.ok(seconds([at.left + x * at.scale, at.top + y * at.scale]) !== undefined, `stuck outside the ${building}`);
  });
  for (let x = ground.x; x <= ground.x + ground.w; x += TILE / 2) {
    for (let y = ground.y; y <= ground.y + ground.h; y += TILE / 2) {
      assert.ok(seconds([x, y]) !== undefined, `no way to ${x}, ${y} in the pen`);
    }
  }
  const [{ cols }] = ranchMap.EXITS;
  assert.ok(seconds([(cols[0] + 1) * TILE, WORLD_HEIGHT - 8]) !== undefined);
});

test('the fence runs on to the posts of the shelter', () => {
  const { left, solids: walls } = buildings.run_in_shelter;
  const [from, to] = [Math.min(...walls.map(({ x }) => x)), Math.max(...walls.map(({ x, w }) => x + w))];
  const top = fences.filter(({ depth }) => depth < (PEN.rows[0] + 1) * TILE).flatMap((piece) => piece.solids);
  const before = Math.max(...top.filter(({ x }) => x < left).map(({ x, w }) => x + w));
  const after = Math.min(...top.filter(({ x }) => x > left + from).map(({ x }) => x));
  const meets = (into) => into >= 0 && into < 8; // (a post is a little wider than it looks)
  assert.ok(meets(before - (left + from)), `it ends at ${before}, the post is at ${left + from}`);
  assert.ok(meets(left + to - after), `it ends at ${after}, the post is at ${left + to}`);
});

test('most of the pen is grass, to graze', () => {
  let [all, grassy] = [0, 0];
  for (let x = ground.x; x <= ground.x + ground.w; x += 8) {
    for (let y = ground.y; y <= ground.y + ground.h; y += 8) {
      all += 1;
      if (ranchMap.isGrassAt(x, y)) grassy += 1;
    }
  }
  assert.ok(grassy > all / 2, `${grassy} of ${all}`);
  assert.equal(ranchMap.isGrassAt(32.5 * TILE, 10 * TILE), false); // in front of the shelter
  assert.equal(ranchMap.isGrassAt(-5, -5), false);
});
