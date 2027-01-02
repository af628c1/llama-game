// The ranch's pen: that the only way in is by its gate, that the alpacas have a clear piece of
// ground in there, and that the rancher can get to everything around it. The walking is done
// for real, with the rancher's own hitbox, on the same solid boxes the scene uses.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { HERD, INTERIORS, TILE } from '../../config.js';
import * as ranchMap from '../ranchMap.js';
import { buildingList, placeBuildings } from '../buildings.js';
import { fencePieces } from '../decor.js';
import { boxFromRect } from '../rects.js';
import { OUTDOORS, walkFrom } from './walking.js';

const root = new URL('../../../', import.meta.url);
const readJson = (file) => JSON.parse(readFileSync(new URL(file, root)));
const manifest = readJson('assets/manifest.json');
const town = readJson('assets/town.json');

const { GRID, LEGEND, PEN, SPAWN, WORLD_WIDTH, WORLD_HEIGHT } = ranchMap;
const buildings = placeBuildings(ranchMap, buildingList(manifest, town));
const fences = fencePieces(ranchMap, town);
const walkable = Object.fromEntries(manifest.terrain.tiles.map((tile) => [tile.id, tile.walkable]));

const solids = [
  ...GRID.flatMap((line, row) => [...line].flatMap((ch, col) => (
    walkable[LEGEND[ch]] ? [] : [{ x: col * TILE, y: row * TILE, w: TILE, h: TILE }]))),
  ...Object.values(buildings).flatMap(({ left, top, solids: boxes }) => (
    boxes.map(({ x, y, w, h }) => ({ x: left + x, y: top + y, w, h })))),
  ...fences.flatMap((piece) => piece.solids),
];
const walk = (from, alsoSolid = []) => walkFrom(from, {
  width: WORLD_WIDTH, height: WORLD_HEIGHT, solids: [...solids, ...alsoSolid], ...OUTDOORS,
});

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
  for (let y = gateway.y + OUTDOORS.feet.h; y < gateway.y + gateway.h - TILE / 2; y += 4) {
    assert.ok(touches({ x: gateway.x + TILE / 2, y, w: 1, h: 1 }), `something is in the way at ${y}`);
  }
});

test('nothing stands where the alpacas walk, and it is theirs to lie down in', () => {
  const inTheWay = solids.filter((box) => overlap(box, ground));
  assert.deepEqual(inTheWay, []);
  // Room for a herd several times as big as the first one.
  assert.ok((ground.w * ground.h) / 30 ** 2 > 3 * HERD.startFleeces.length);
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

test('a fence goes on for as many pixels as it takes to meet what closes it', () => {
  const extra = fences.filter(({ crop }) => crop);
  const shelter = buildings.run_in_shelter;
  const walls = shelter.solids.map(({ x, w }) => [shelter.left + x, shelter.left + x + w]);
  const [firstWall, lastWall] = [Math.min(...walls.map(([x]) => x)), Math.max(...walls.map(([, end]) => end))];
  const spans = extra.map(({ left, crop }) => [left + crop.x, left + crop.x + crop.w]).sort(([a], [b]) => a - b);
  assert.equal(spans.length, 2);
  const meets = (into) => into >= 0 && into < 6; // (a wall is a little wider than it looks)
  assert.ok(meets(spans[0][1] - firstWall), `it ends at ${spans[0][1]}, the wall is at ${firstWall}`);
  assert.ok(meets(lastWall - spans[1][0]), `it ends at ${spans[1][0]}, the wall is at ${lastWall}`);
  // They are flush with the run they belong to.
  const ends = fences.filter(({ crop, top }) => !crop && top === PEN.rows[0] * TILE).map(({ left }) => left);
  assert.ok(ends.includes(spans[0][0] - TILE) && ends.includes(spans[1][1]));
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
  assert.equal(ranchMap.isGrassAt(22.5 * TILE, 9.5 * TILE), false); // in front of the shelter
  assert.equal(ranchMap.isGrassAt(-5, -5), false);
});
