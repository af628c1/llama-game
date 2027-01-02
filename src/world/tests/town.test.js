// The town's layout: that its art is all there, that the rancher can walk to everything,
// that nowhere is far, and that there is always a second way round. The walking is done
// for real, with the rancher's own hitbox, on the same solid boxes the scene uses.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { CROPS, CALENDAR, TILE } from '../../config.js';
import * as ranchMap from '../ranchMap.js';
import * as townMap from '../townMap.js';
import { buildingList, placeBuildings } from '../buildings.js';
import { checkGrid, groundSolids } from '../softGround.js';
import { decorArt, decorPieces, fencePieces } from '../decor.js';
import { WALKERS, walkFrom as walk } from './walking.js';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root));
const manifest = JSON.parse(read('assets/manifest.json'));
const art = JSON.parse(read('assets/town.json'));

const buildings = placeBuildings(townMap, buildingList(manifest, art));
const decor = decorPieces(townMap, decorArt(art));
const fences = fencePieces(townMap, decorArt(art));

// --- Walking ----------------------------------------------------------------------------

const WALKER = WALKERS[townMap.BODY_SIZE];
const FEET = WALKER.feet;

const solids = [
  ...groundSolids(townMap, art.ground),
  ...Object.values(buildings).flatMap(({ left, top, solids: boxes }) => (
    boxes.map(({ x, y, w, h }) => ({ x: left + x, y: top + y, w, h })))),
  ...[...decor, ...fences].flatMap((piece) => piece.solids),
];

// Seconds from (x, y) to every spot that can be walked to from there; undefined elsewhere.
const walkFrom = (start, alsoSolid = []) => walk(start, {
  width: townMap.WORLD_WIDTH, height: townMap.WORLD_HEIGHT, solids: [...solids, ...alsoSolid], ...WALKER,
}).seconds;

// Just in front of a building's door.
function doorstep(id) {
  const { left, top, door, solids: [walls] } = buildings[id];
  return [left + door.x + door.w / 2, top + walls.y + walls.h + FEET.h + 4];
}

const inTiles = (...spots) => spots.map(([col, row]) => [col * TILE, row * TILE]);
const [ROAD, PLAZA] = inTiles([20.5, 0.9], [20.5, 17]);
const doors = townMap.BUILDINGS.map(({ id }) => id);

test('every door can be walked to from the road in', () => {
  const secondsTo = walkFrom(ROAD);
  doors.forEach((id) => assert.ok(secondsTo(doorstep(id)) !== undefined, `no way to the ${id}`));
});

test('so can the places without a door', () => {
  const secondsTo = walkFrom(ROAD);
  const places = {
    'the end of the jetty': [9.5, 27.5],
    'the lookout by the falls': [36, 8],
    'the flower garden': [2, 23.2],
    'the café tables': [31, 19.4],
    'the vegetable garden': [25.5, 28.4],
    'the show ring': [42, 29.5],
    "the fair's tent": [34.6, 33.8],
    'the well': [4.7, 19.8],
    'the forge': [43.5, 16.6],
    'the shade of the molle': [16, 25.8],
    'under the arch of the gate': [20.5, 3],
  };
  Object.entries(places).forEach(([name, at]) => {
    assert.ok(secondsTo(inTiles(at)[0]) !== undefined, `no way to ${name}`);
  });
});

test('nothing stands in the middle of a path', () => {
  const inTheWay = ({ x, y, w, h }, col, row) => {
    const [[left, bottom]] = inTiles([col + 0.5, row + 0.6]).map(([cx, by]) => [cx - FEET.w / 2, by]);
    return left + FEET.w > x && left < x + w && bottom > y && bottom - FEET.h < y + h;
  };
  const loose = [...decor, ...fences].filter(({ id }) => id !== 'fountain' && id !== 'stone_bridge_front');
  townMap.GRID.forEach((line, row) => [...line].forEach((ch, col) => {
    if (!'dcp=x'.includes(ch.toLowerCase())) return;
    const thing = loose.find(({ solids: boxes }) => boxes.some((box) => inTheWay(box, col, row)));
    assert.ok(!thing, `${thing && (thing.id || thing.kind)} on the path at col ${col}, row ${row}`);
  }));
});

test('nowhere is far', () => {
  const fromRoad = walkFrom(ROAD);
  const fromPlaza = walkFrom(PLAZA);
  doors.forEach((id) => {
    const at = doorstep(id);
    assert.ok(fromPlaza(at) <= 9, `the ${id} is ${fromPlaza(at).toFixed(1)} s from the plaza`);
    assert.ok(fromRoad(at) <= 14, `the ${id} is ${fromRoad(at).toFixed(1)} s from the road in`);
  });
});

test('with any one bridge closed, there is still a way to every door', () => {
  const bridges = decor.filter(({ id }) => ['stone_bridge', 'timber_bridge', 'rope_bridge'].includes(id));
  assert.equal(bridges.length, 3);
  bridges.forEach(({ id: bridge, left, top, spec: { size: [w, h] } }) => {
    const secondsTo = walkFrom(ROAD, [{ x: left, y: top, w, h }]);
    doors.forEach((id) => assert.ok(secondsTo(doorstep(id)) !== undefined, `no way to the ${id} without the ${bridge}`));
  });
});

test('the water and the wild corner past the falls are out of reach', () => {
  const secondsTo = walkFrom(ROAD);
  Object.entries({ 'the pond': [5, 29], 'the stream': [28, 22], 'the wild corner': [42, 5] }).forEach(([name, at]) => {
    assert.equal(secondsTo(inTiles(at)[0]), undefined, `the rancher can get into ${name}`);
  });
});

// --- What stands where ------------------------------------------------------------------

test('nothing wild grows inside a building, on a wall or in a bed', () => {
  const wild = decor.filter(({ id }) => townMap.WILD_PLANTS.includes(id));
  assert.ok(wild.length > 20);
  wild.forEach(({ id, left, depth, spec: { size: [w] } }) => {
    const x = left + w / 2;
    const under = solids.find((box) => x > box.x && x < box.x + box.w && depth > box.y && depth < box.y + box.h);
    assert.ok(!under, `${id} at col ${(x / TILE).toFixed(1)}, row ${(depth / TILE).toFixed(1)}`);
  });
});

test('the roads between the ranch and the town meet', () => {
  const maps = { Ranch: ranchMap, Town: townMap };
  Object.entries(maps).forEach(([name, { EXITS, GRID, LEGEND }]) => {
    EXITS.forEach(({ to, edge, cols: [first, last] }) => {
      const back = maps[to].EXITS.find((exit) => exit.to === name);
      assert.ok(back, `no road back from ${to} to ${name}`);
      assert.notEqual(back.edge, edge, 'a road that leaves at the bottom arrives at the top');
      const [backFirst, backLast] = back.cols;
      assert.equal(last - first, backLast - backFirst, 'it is as wide on the other side');
      const row = GRID[edge === 'top' ? 0 : GRID.length - 1];
      const road = [...row.slice(first, last + 1)].map((ch) => LEGEND[ch.toLowerCase()]);
      assert.ok(road.every((ground) => ['dirt_path', 'path', 'cobbles'].includes(ground)),
        `${name}: there is ${road} where the road runs off the ${edge} edge at cols ${first}-${last}`);
    });
  });
});

test("the town's beds hold crops that grow in that season", () => {
  assert.deepEqual(Object.keys(townMap.SEASON_CROPS), CALENDAR.seasons);
  Object.entries(townMap.SEASON_CROPS).forEach(([season, crops]) => {
    assert.equal(crops.length, 3);
    crops.forEach((id) => assert.ok(CROPS[id].seasons.includes(season), `${id} in ${season}`));
  });
});

// --- The art ----------------------------------------------------------------------------

test('every picture in town.json is there and as big as it says', () => {
  const pngSize = (file) => { const png = read(file); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };
  const { ground, decor: { list }, fences: { kinds, frameSize } } = art;
  art.buildings.list.forEach(({ file, size }) => assert.deepEqual(pngSize(file), size, file));
  list.forEach(({ file, size: [w, h], frames = 1 }) => assert.deepEqual(pngSize(file), [w * frames, h], file));
  Object.values(ground.soft.files).forEach((file) => {
    assert.deepEqual(pngSize(file), [16 * TILE, ground.soft.variants * TILE], file);
  });
  Object.values(kinds).forEach(({ file }) => assert.deepEqual(pngSize(file), [16 * frameSize[0], frameSize[1]], file));
});

test("finished art in manifest.json takes the place of the town's stand-in", () => {
  const finished = { id: 'blacksmith', file: 'assets/buildings/blacksmith.png' };
  const list = buildingList({ buildings: { list: [finished] } }, art);
  assert.deepEqual(list.filter(({ id }) => id === 'blacksmith'), [finished]);
  assert.equal(list.length, art.buildings.list.length);
});

test('a slip in the layout is reported by row and column', () => {
  const check = (...GRID) => () => checkGrid({ GRID, LEGEND: townMap.LEGEND, COLS: 3 }, 'map');
  assert.doesNotThrow(check('GDG', '#=#', 'gdg'));
  assert.throws(check('ggg', 'gg'), /row 1 is 2 tiles wide, expected 3/);
  assert.throws(check('ggg', 'g?g'), /unknown tile '\?' at col 1, row 1/);
  assert.throws(check('GDG', '#d#', 'gdg'), /higher ground ends without a wall.* at col 1, row 1/);
  assert.throws(check('ggg', 'gGg'), /has to reach the top of the map at col 1, row 1/);
});
