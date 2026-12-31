// The ranch's buildings: that their art and its numbers belong together, and that the
// farmhouse is in proportion to the buildings in town. (Doors are in interiors.test.js.)

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { INTERIORS, TILE } from '../../config.js';
import * as ranchMap from '../ranchMap.js';
import { buildingList, buildingSpecs, placeBuildings } from '../buildings.js';
import { boxFromRect } from '../rects.js';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root));
const manifest = JSON.parse(read('assets/manifest.json'));
const town = JSON.parse(read('assets/town.json'));

const placed = placeBuildings(ranchMap, buildingList(manifest, town));
const cabinDoor = JSON.parse(read(INTERIORS.cabin)).exteriorLink;

test('every building picture is the size the manifest says', () => {
  manifest.buildings.list.forEach(({ id, file, size }) => {
    const png = read(file);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], size, id);
  });
});

test('the farmhouse door opens onto its walkway, and the house stands clear of the road', () => {
  const { left, top, width, height, scale } = placed.cabin;
  const [exitX, exitY] = cabinDoor.exitSpawnFeet;
  const at = (x, y) => ranchMap.LEGEND[ranchMap.GRID[Math.floor(y / TILE)][Math.floor(x / TILE)]];
  assert.equal(at(left + exitX * scale, top + exitY * scale), 'dirt_path');
  for (let x = left; x < left + width; x += TILE / 2) {
    for (let y = top; y < top + height; y += TILE / 2) {
      const walkway = Math.floor(x / TILE) === 8;
      assert.ok(walkway || at(x, y).startsWith('grass'), `it stands on ${at(x, y)} at ${x}, ${y}`);
    }
  }
});

test('the farmhouse is in proportion to the buildings in town', () => {
  const inTown = Object.values(buildingSpecs(town.buildings.list));
  const { width, height, scale } = placed.cabin;
  const between = (n, all, what) => {
    assert.ok(n >= Math.min(...all) && n <= Math.max(...all), `${what} is ${n}, and in town ${all.join(', ')}`);
  };
  between(width, inTown.map((b) => b.width), 'its width');
  between(height, inTown.map((b) => b.height), 'its height');

  // Its door is no taller than theirs, nor much shorter, and not a tall thin one.
  const door = boxFromRect(cabinDoor.doorRect, scale);
  const heights = inTown.map((b) => b.door.h);
  between(door.h, [0.9 * Math.min(...heights), Math.max(...heights)], 'the height of its door');
  const shape = ({ w, h }) => w / h;
  assert.ok(shape(door) >= Math.max(...inTown.map((b) => shape(b.door))), 'its door is too narrow for its height');
});
