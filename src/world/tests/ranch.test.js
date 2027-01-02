// The ranch: that its art and the numbers that go with it belong together, that everything is in
// proportion to the rancher, that they can get to all of it and farm the open meadow, and that the
// ground is painted as the map says. (Doors are in interiors.test.js, and the pen in pen.test.js.)

import test from 'node:test';
import assert from 'node:assert/strict';

import { BODY_SIZES, INTERIORS, TILE } from '../../config.js';
import * as ranchMap from '../ranchMap.js';
import * as townMap from '../townMap.js';
import { buildingSpecs } from '../buildings.js';
import { boxFromRect } from '../rects.js';
import paintGround from '../ground/painter.js';
import { colorOf, randomFrom } from '../ground/pixels.js';
import { groundSolids, shapesOf } from '../ground/shapes.js';
import {
  buildings, covered, decor, manifest, ranch, read, readJson, shapes, solids, town, walk,
} from './onTheRanch.js';

const { COLS, EXITS, GRID, LEGEND, ROWS, SPAWN, WORLD_HEIGHT, WORLD_WIDTH } = ranchMap;
const cabinDoor = readJson(INTERIORS.cabin).exteriorLink;
const pngSize = (file) => { const png = read(file); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };
const groundAt = (x, y) => LEGEND[GRID[Math.floor(y / TILE)][Math.floor(x / TILE)]];
const inTiles = (col, row) => [col * TILE, row * TILE];
const start = inTiles(SPAWN.tile[0] + 0.5, SPAWN.tile[1] + 0.5);

// --- The art ----------------------------------------------------------------------------

test('every picture is as big as the art says', () => {
  manifest.buildings.list.forEach(({ id, file, size }) => assert.deepEqual(pngSize(file), size, id));
  const { ground, decor: { list }, fences: { kinds, frameSize: [w, h] }, effects } = ranch;
  const isSized = (file, size) => assert.deepEqual(pngSize(file), size, file);
  ['grass', 'earth', 'bare', 'pebbles', 'water'].forEach((id) => isSized(ground.files[id], [256, 256]));
  ['growth', 'crags'].forEach((id) => {
    const [width, height] = pngSize(ground.files[id]);
    Object.entries(ground[id].at).forEach(([name, [x, y, across, down]]) => {
      assert.ok(x + across <= width && y + down <= height, `${name} isn't all on its sheet`);
    });
  });
  list.forEach(({ file, size: [across, down], frames = 1 }) => isSized(file, [across * frames, down]));
  Object.values(kinds).forEach(({ file, columns, variants }) => isSized(file, [columns * w, variants * h]));
  Object.values(effects).forEach(({ file, frameSize: [, down] }) => assert.equal(pngSize(file)[1], down, file));
});

test('the farmhouse is in proportion to the rancher, like the buildings in town', () => {
  const inTown = Object.values(buildingSpecs(town.buildings.list));
  const { width, height, scale } = buildings.cabin;
  const larger = BODY_SIZES[ranchMap.BODY_SIZE].scale / BODY_SIZES[townMap.BODY_SIZE].scale;
  const between = (n, all, what) => {
    assert.ok(n >= Math.min(...all) && n <= Math.max(...all), `${what} is ${n}, and in town ${all.join(', ')}`);
  };
  between(width / larger, inTown.map((b) => b.width), 'its width');
  between(height / larger, inTown.map((b) => b.height), 'its height');

  // Its door is no taller than theirs, nor much shorter, and not a tall thin one.
  const door = boxFromRect(cabinDoor.doorRect, scale);
  const heights = inTown.map((b) => b.door.h);
  between(door.h / larger, [0.9 * Math.min(...heights), Math.max(...heights)], 'the height of its door');
  const shape = ({ w, h }) => w / h;
  assert.ok(shape(door) >= Math.max(...inTown.map((b) => shape(b.door))), 'its door is too narrow for its height');
});

// --- Getting about ----------------------------------------------------------------------

test('the rancher starts at the farmhouse door, which opens onto the yard', () => {
  const { left, top, scale } = buildings.cabin;
  const [x, y] = cabinDoor.exitSpawnFeet.map((n) => n * scale);
  assert.equal(groundAt(left + x, top + y), 'bare_ground');
  assert.equal(groundAt(...start), 'bare_ground');
  assert.ok(walk(start).seconds([left + x, top + y]) < 1);
});

test('there is a way to everything there is to see, and nowhere is far', () => {
  const { seconds } = walk(start);
  const [{ cols }] = EXITS;
  const places = {
    'the pass': [20.5, 5],
    'the woodpile': [3.7, 12.7],
    'the bench under the old tree': [16, 13.1],
    'the mailbox': [16.3, 17.2],
    'the scarecrow': [15.5, 20.4],
    'the shore of the pond': [29.5, 25],
    'the waterfall': [41.6, 6.2],
    'the far end of the bridge': [45.3, 20.6],
    'the apacheta': [46.6, 20.6],
    'the back of the farmhouse': [6, 7.5],
    'the meadow outside the wall': [12, 33.5],
    'the one across the creek': [44.7, 33],
    'the road to town': [(cols[0] + cols[1] + 1) / 2, ROWS - 0.3],
  };
  Object.entries(places).forEach(([name, at]) => {
    const far = seconds(inTiles(...at));
    assert.ok(far !== undefined, `no way to ${name}`);
    assert.ok(far < 13, `${name} is ${far.toFixed(1)} s from the farmhouse`);
  });
});

test('the cart track and the footpath are clear', () => {
  const { seconds } = walk(start);
  const isClear = (col, row) => assert.ok(seconds(inTiles(col, row)) !== undefined, `col ${col}, row ${row}`);
  for (let row = 5; row < ROWS; row++) {
    const first = Math.max(GRID[row].indexOf('d'), GRID[row].indexOf(',') - 1);
    [0.5, 1.5, 2.5].forEach((across) => isClear(first + across, row + 0.5));
  }
  for (let col = 20; col < 46; col += 0.5) isClear(col, 20.6); // the footpath
});

test('the water, the mountain and what lies behind the rockfall are out of reach', () => {
  const { seconds } = walk(start);
  const places = {
    'the pond': [34, 26],
    'the creek': [43, 12],
    'the creek by the wall': [37.5, 32],
    'the high ground': [8, 0.8],
    'the pass': [20.5, 1],
  };
  Object.entries(places).forEach(([name, at]) => {
    assert.equal(seconds(inTiles(...at)), undefined, `the rancher can get to ${name}`);
  });
  // The bridge is the only way over the creek.
  const bridge = decor.find(({ id }) => id === 'bridge');
  const [crossing] = bridge.crossings;
  assert.equal(walk(start, [crossing]).seconds(inTiles(46.6, 20.6)), undefined);
});

test('what stands about has room: no two things share a spot, and no plant grows in one', () => {
  const standing = decor.filter((piece) => piece.solids.length > 0 && !piece.spec.crossingPx);
  const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  standing.forEach((piece, i) => standing.slice(i + 1).forEach((other) => {
    assert.ok(!piece.solids.some((a) => other.solids.some((b) => overlap(a, b))), `${piece.id} and ${other.id}`);
  }));
  decor.filter(({ tile }) => tile).forEach(({ id, tile, left, depth, spec: { size: [w] } }) => {
    const foot = { x: left + w / 2 - 3, y: depth - 3, w: 6, h: 3 };
    assert.ok(!solids.some((box) => overlap(box, foot)), `${id} at ${tile}`);
  });
});

// --- Farming ----------------------------------------------------------------------------

test('there is a large open field, and the rancher can work every tile that can be farmed', () => {
  const canFarm = (col, row) => LEGEND[GRID[row][col]].startsWith('grass') && !covered.has(`${col},${row}`);
  const { touches } = walk(start);
  let field = 0;
  let all = 0;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (!canFarm(col, row)) continue;
      all += 1;
      if (col < 17 && row > 17 && row < 31) field += 1;
      assert.ok(touches({ x: col * TILE, y: row * TILE, w: TILE, h: TILE }), `no way to col ${col}, row ${row}`);
    }
  }
  assert.ok(field > 130, `${field} tiles in the field`);
  assert.ok(all > 400, `${all} tiles in all`);

  // Not where there is something else.
  const { cols, rows } = ranchMap.PEN;
  const taken = { pen: [cols[0] + 2, rows[1] - 1], cabin: [9, 9], track: [19, 10], pond: [34, 26], wall: [10, 31] };
  Object.entries(taken).forEach(([name, at]) => assert.ok(!canFarm(...at), `the ${name} can be dug up`));
});

// --- The ground -------------------------------------------------------------------------

test('the shapes of the ground go by the grid, with soft corners', () => {
  const at = (name, col, row) => shapes[name].at(col * TILE, row * TILE);
  assert.ok(at('water', 34, 26) > 60, 'deep in the pond');
  assert.ok(at('water', 10, 24) < -200, 'far from any water');
  assert.ok(Math.abs(at('water', 43, 12)) < 5, "the creek's bank is at the edge of its tiles");
  assert.ok(Math.abs(at('water', 44, 12) - TILE) < 5, 'and its middle a tile further');
  // A square pond of 4 x 4 tiles loses its corners, and nothing else.
  const GRID_ = ['gggggggg', 'gggggggg', 'ggwwwwgg', 'ggwwwwgg', 'ggwwwwgg', 'ggwwwwgg', 'gggggggg', 'gggggggg'];
  const { water } = shapesOf({ GRID: GRID_, ROWS: 8, COLS: 8 });
  assert.ok(Math.abs(water.at(2 * TILE, 4 * TILE)) < 5 && Math.abs(water.at(6 * TILE, 4 * TILE)) < 5);
  assert.ok(water.at(2 * TILE + 3, 2 * TILE + 3) < 0);
});

test('a bridge opens the way over the water that it crosses, and nothing else', () => {
  const pond = { x: 4 * TILE, y: 4 * TILE };
  const square = ['gggggggg', 'gwwwwwwg', 'gwwwwwwg', 'gwwwwwwg', 'gwwwwwwg', 'gwwwwwwg', 'gwwwwwwg', 'gggggggg'];
  const shapesOfPond = shapesOf({ GRID: square, ROWS: 8, COLS: 8 });
  const blocks = (boxes, x, y) => boxes.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const crossing = { x: 0, y: pond.y - 16, w: 8 * TILE, h: 32 };
  const open = groundSolids(shapesOfPond, [crossing]);
  const shut = groundSolids(shapesOfPond);
  assert.ok(blocks(shut, pond.x, pond.y) && !blocks(open, pond.x, pond.y));
  assert.ok(blocks(open, pond.x, pond.y - 30) && blocks(open, pond.x, pond.y + 30));
  assert.ok(!blocks(shut, TILE / 2, pond.y), 'the meadow beside it is open');
});

// Sheets that will do for painting with: of the right sizes, and in the colours they should have.
function plainSheets({ colors, growth, crags }) {
  const random = randomFrom(3);
  const filled = (width, height, hexes) => {
    const any = () => colorOf(hexes[Math.floor(random() * hexes.length)]);
    return { width, pixels: Uint32Array.from({ length: width * height }, any) };
  };
  const big = (hexes) => filled(256, 256, hexes);
  const sheetFor = (at, hexes) => {
    const reach = (i) => Math.max(...Object.values(at).map((box) => box[i] + box[i + 2]));
    return filled(reach(0), reach(1), hexes);
  };
  return {
    grass: big(colors.meadow),
    earth: big(['#b08a5b']),
    bare: big(['#806040']),
    pebbles: big(['#999999']),
    water: big(colors.water),
    growth: sheetFor(growth.at, colors.meadow),
    crags: sheetFor(crags.at, ['#777777']),
  };
}

test('the ground is painted all over, the same every time, and as the grid says', () => {
  const { ground } = ranch;
  const sheets = plainSheets(ground);
  const { width, height, pixels } = paintGround(shapes, ground, sheets);
  assert.deepEqual([width, height], [WORLD_WIDTH, WORLD_HEIGHT]);
  assert.ok(pixels.every((color) => color >>> 24 === 255), 'there is a hole in it');
  assert.deepEqual(paintGround(shapes, ground, sheets).pixels, pixels);

  const colorAt = (col, row) => pixels[Math.floor(row * TILE) * width + Math.floor(col * TILE)];
  assert.ok(ground.colors.water.map(colorOf).includes(colorAt(34.5, 26.5)), 'water in the pond');
  assert.equal(colorAt(9.5, 14), colorOf('#806040'), 'bare earth in the yard');
  const isGreen = (color) => ((color >> 8) & 255) > (color & 255);
  const grassy = { 'the field': [8.2, 24.3], 'the pen': [30.4, 17.1], 'the middle of the track': [20.5, 33.2] };
  Object.entries(grassy).forEach(([name, at]) => assert.ok(isGreen(colorAt(...at)), `grass in ${name}`));
});
