// The ranch layout: one character per 32px tile, rows top-to-bottom (the same format as
// the art pack's example layout). Edit the grid to reshape the ranch — the renderer and
// collision both read straight from it.
//
// Layout: an open highland pasture with a dirt road through it (north exit "To ???", south
// exit "To town") and one off to the west, the log cabin top-left with a walkway to its door,
// the alpaca pen on the right, with the run-in shelter in its top fence and a gate on the
// road, and below it a pond with a gravel bank.

import { TILE } from '../config.js';

// Grid character -> terrain id in assets/manifest.json.
export const LEGEND = {
  g: 'grass',
  f: 'grass_flowers',
  d: 'dirt_path',
  b: 'bare_ground',
  v: 'gravel',
  w: 'water',
};

export const GRID = [
  'ggggfggggggggggddgggggggfggggggg',
  'fggggggggggggggddgggggggggggfggg',
  'gggggggggggggggddgggggfggggggggg',
  'gggggggggggggggddggfggggggfggggg',
  'gggggfggggggfggddggggggggggggggg',
  'gggggggggggggggddgggggggfgggggfg',
  'gggfgggggggggggddggggggggggggggg',
  'gggggggggggggggddgfggggggggggfgg',
  'ggggggggdgggggfddggggbbbgggggggg',
  'ggggggggdggggggddgggbbbbbgggfggg',
  'ddddddddddddddddddddbbbbgggggggg',
  'dddddddddddddddddddbbbgggggggggg',
  'gggggggggggggggddggfggggggfggggg',
  'gggggggggggfgggddgggggggggggggfg',
  'gggggggggggggggddggggggfgggggggg',
  'gggfgggggggggggddggggwwwvvvggggg',
  'ggggggggfgggfggddgggwwwwwwvvgggg',
  'gfgggggggggggggddgggwwwwwwwvgggg',
  'ggggfggggggfgggddgggwwwwwwvvgggg',
  'gggggggggggggggddggggwwwvvvvgfgg',
  'gggggggggggggggddggggggvvvvggggg',
  'gggggggggggggggddgggfggggggggggf',
];

export const ROWS = GRID.length;
export const COLS = GRID[0].length;
export const WORLD_WIDTH = COLS * TILE;
export const WORLD_HEIGHT = ROWS * TILE;

// Catch layout typos early with a pointed message instead of a blank tile.
GRID.forEach((row, r) => {
  if (row.length !== COLS) throw new Error(`ranchMap: row ${r} is ${row.length} tiles wide, expected ${COLS}`);
  [...row].forEach((ch, c) => {
    if (!LEGEND[ch]) throw new Error(`ranchMap: unknown tile '${ch}' at col ${c}, row ${r}`);
  });
});

// What a save file calls this place.
export const NAME = 'Ranch';

// Buildings, by manifest id. Each is placed with its bottom-center on the bottom-center
// of `anchorTile` [col, row]; the terrain underneath stays as drawn. They are drawn at
// BUILDING_SCALE (config.js), so the cabin covers about 4.3x3.8 tiles and the shelter 3.4x2.3.
export const BUILDINGS = [
  { id: 'cabin', anchorTile: [8, 8] }, // the walkway in col 8 starts at its doorstep
  { id: 'run_in_shelter', anchorTile: [22, 8] }, // its open front is in the pen
];

// The alpaca pen: the tiles its fence stands on, from the first to the last, and the gate in
// it, which takes up two of them on the left.
export const PEN = { cols: [18, 30], rows: [8, 13], gate: { col: 18, rows: [10, 11] } };

// Where in it the alpacas keep to, in pixels: clear of the fence, and of the gate as it opens.
export function penGround() {
  const { cols: [left, right], rows: [top, bottom] } = PEN;
  const x = (left + 1.75) * TILE;
  const y = (top + 1.35) * TILE;
  return { x, y, w: (right - 0.05) * TILE - x, h: (bottom + 0.4) * TILE - y };
}

// Is there grass to graze at a point?
export const isGrassAt = (x, y) => 'gf'.includes(GRID[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] || ' ');

// Fences, as runs of tiles from `at` [col, row], `across` and `down`: see decor.js. `meets`
// are the ends at which a run goes on to something else that closes the pen: the shelter's
// walls, which are 9 pixels from the edge of its last tile, and the gate.
export const FENCES = [
  { kind: 'rail', at: [18, 8], across: 3, meets: { right: 9 } },
  { kind: 'rail', at: [24, 8], across: 7, meets: { left: 9 } },
  { kind: 'rail', at: [30, 8], down: 6 },
  { kind: 'rail', at: [18, 13], across: 13 },
  { kind: 'rail', at: [18, 9], meets: { down: 0 } },
  { kind: 'rail', at: [18, 12], meets: { up: 0 } },
];

// Wooden signposts beside the two road exits. Each stands on the bottom-center of `tile`.
export const SIGNS = [
  { tile: [17, 1], label: 'To ??? (TBD)' },
  { tile: [17, 20], label: 'To town' },
];

// Roads that lead to another map: the scene it is, the edge of this map the road runs off
// ('top' or 'bottom'), and the first and last column it covers there.
export const EXITS = [
  { to: 'Town', edge: 'bottom', cols: [15, 16] },
];

// The rancher starts just above the crossroads, with the cabin and the shelter both in
// view and clear of the time and weather board in the top-right corner.
export const SPAWN = { tile: [15, 9] };
