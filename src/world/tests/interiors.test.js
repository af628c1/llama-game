// The rooms behind the doors: that their art is all there, that every door leads in and out
// again, and that the rancher can walk to everything there is to use and everyone there is
// to talk to. The walking is done for real, on the same solid boxes the scenes use.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { INTERIORS } from '../../config.js';
import * as ranchMap from '../ranchMap.js';
import * as townMap from '../townMap.js';
import { buildingList, placeBuildings } from '../buildings.js';
import { roomSolids } from '../interiors.js';
import { PEOPLE } from '../people.js';
import { boxFromRect } from '../rects.js';
import { WALKERS, walkFrom } from './walking.js';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root));
const readJson = (file) => JSON.parse(read(file));
const pngSize = (file) => { const png = read(file); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };

const rooms = Object.entries(INTERIORS).map(([id, file]) => ({ id, ...readJson(file) }));
const store = rooms.find(({ id }) => id === 'store');
const art = readJson('assets/people.json').people;

// Everywhere the rancher can get to in a room, coming in at its door.
function explore(spec) {
  const [width, height] = spec.room.size;
  return walkFrom(spec.spawns.fromFarm.feet, { width, height, solids: roomSolids(spec), ...WALKERS.big });
}

test('every picture of a room is there and as big as it says', () => {
  rooms.forEach(({ room, objects, drawOrder }) => {
    assert.deepEqual(pngSize(room.file), room.size, room.file);
    objects.forEach(({ id, layer, file, size, states, frames, frameSize }) => {
      assert.ok(drawOrder.includes(layer), `${id} is in no layer`);
      Object.values(states || { only: file }).filter(Boolean).forEach((picture) => {
        assert.deepEqual(pngSize(picture), size, picture);
      });
      if (frames) assert.deepEqual([frameSize[0] * frames, frameSize[1]], size, file);
    });
  });
});

test('every room has its door on a map, which leads in and comes out clear of the walls', () => {
  const buildings = buildingList(readJson('assets/manifest.json'), readJson('assets/town.json'));
  rooms.forEach(({ id, exteriorLink: { building, entryTrigger, exitSpawnFeet: [exitX, exitY] } }) => {
    const map = [ranchMap, townMap].find(({ BUILDINGS }) => BUILDINGS.some((b) => b.id === building));
    assert.ok(map, `the ${id}'s building is on no map`);
    const { feet: FEET } = WALKERS[map.BODY_SIZE];
    const placed = placeBuildings(map, buildings);
    const wallsOf = ({ left, top, solids }) => solids.map(({ x, y, w, h }) => ({ x: left + x, y: top + y, w, h }));

    const { left, top, scale } = placed[building];
    const door = boxFromRect(entryTrigger, scale, left, top);
    const wall = Math.max(...wallsOf(placed[building])
      .filter(({ x, w }) => x < door.x + door.w && x + w > door.x)
      .map(({ y, h }) => y + h));
    assert.ok(door.y + door.h > wall + 1, `${id}: the wall stops the rancher before the door does`);

    const x = left + exitX * scale;
    const y = top + exitY * scale;
    assert.ok(y - FEET.h > door.y + door.h, `${id}: the way out ends in the door`);
    assert.ok(x > door.x && x < door.x + door.w, `${id}: the way out is beside the door`);
    const hit = Object.values(placed).flatMap(wallsOf).some((b) => x + FEET.w / 2 > b.x && x - FEET.w / 2 < b.x + b.w && y > b.y && y - FEET.h < b.y + b.h);
    assert.ok(!hit, `${id}: the way out ends in a wall`);
  });
});

test('from the door there is a way to everything and everyone in a room, and out again', () => {
  rooms.forEach((spec) => {
    const { touches } = explore(spec);
    spec.exits.forEach(({ trigger }) => assert.ok(touches(boxFromRect(trigger)), `no way out of the ${spec.id}`));
    [...spec.objects, ...(spec.people || [])].filter((o) => o.interact).forEach(({ id, interact }) => {
      interact.zones.forEach((zone) => assert.ok(touches(boxFromRect(zone)), `no way to the ${spec.id}'s ${id}`));
    });
  });
});

test('people have a name and a face, and stand where nothing hides them', () => {
  const ids = rooms.flatMap(({ people = [] }) => people.map(({ id }) => id));
  assert.deepEqual(ids.sort(), Object.keys(PEOPLE).sort(), 'each of them is somewhere, once');
  ids.forEach((id) => assert.ok(PEOPLE[id].name && art[id], id));

  Object.values(art).forEach(({ sprite, portrait }) => {
    assert.deepEqual(pngSize(sprite.file), [sprite.frameSize[0] * sprite.frames.length, sprite.frameSize[1]]);
    assert.ok(sprite.idle.every((frame) => frame < sprite.frames.length));
    const frames = Object.values(portrait.moods);
    assert.deepEqual(pngSize(portrait.file), [portrait.frameSize[0] * frames.length, portrait.frameSize[1]]);
  });

  // Whoever is behind something shows from the waist up.
  rooms.forEach(({ objects, people = [] }) => people.forEach(({ id, feet: [x, y] }) => {
    const waist = y - art[id].sprite.frameSize[1] / 2;
    objects.filter((o) => o.ySortLineY > y && o.pos[0] < x && o.pos[0] + o.size[0] > x && o.pos[1] < y).forEach((o) => {
      // The top edge of a counter that goes round a corner, not that of its return.
      const picture = o.pos[1] + (['counter', 'bar'].includes(o.id) ? 28 : 0);
      assert.ok(picture >= waist, `the ${o.id} hides ${id}`);
    });
  }));
});

test('behind the counter is for the shopkeeper', () => {
  const { seconds } = explore(store);
  assert.ok(seconds([160, 140]) < 1, 'from the door to the counter is a step or two');
  [[160, 104], [100, 100], [60, 80], [200, 90]].forEach((at) => assert.equal(seconds(at), undefined, `the rancher gets to ${at}`));
});
