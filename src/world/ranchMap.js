// The ranch layout: one character per 32px tile, rows top-to-bottom. Edit the grid to reshape the
// ranch: its ground is painted from it (world/ground), with soft outlines where the grid has
// steps, and what can't be walked on follows the same outlines.
//
// Layout: a meadow at the foot of the mountain. A cart track winds down from the pass at the top
// ("To ???", shut by a rockfall) to the gate in the field wall and on to town. On its left, the
// log cabin with its yard and the open field below it; on its right, the alpaca pen with the
// run-in shelter in its top fence. A waterfall feeds the creek that runs down the right side into
// the pond, with a footbridge to a quiet spot on the far bank.

import { TILE } from '../config.js';

// Grid character -> what it is. To turn smoothly, a path, a creek or the track's grassy middle
// takes up both its old and its new column on the row where it shifts.
export const LEGEND = {
  g: 'grass',
  f: 'grass_flowers', // one of WILD_PLANTS stands on it
  d: 'dirt_path',
  ',': 'dirt_path', // the middle of the cart track, where the grass grows back
  b: 'bare_ground',
  v: 'gravel',
  w: 'water',
  '#': 'rock',
  G: 'high_ground',
};

export const GRID = [
  'GGGGGGGGGGGGGGGGGG#d,d#GGGGGGGGGGGGGGGGGGGGGGGGG', // 0
  '######GGGGGGG######d,d#####GGGGGGG##############', // 1
  '###################d,d##########################', // 2
  '#################ggd,dg#########################', // 3
  '###gggggggf####fgggd,dfggg##########gggfggwww###', // 4
  'gggggggggggggggggggd,dgggggggggggggggggggfwwwgg#', // 5
  'gggggggggggggggggggd,dggggfgggggggggggggggwwwgfg', // 6
  'fggfggggggggggggggd,,dgggggggggggggggggggggwwggg', // 7
  'ggggggggggggggggggd,dggggggggbbbbggggggggggwwggg', // 8
  'ggggggggggggggggggd,dfggggggbbbbbbbggggggggwwggg', // 9
  'gfggggggggggggggggd,dggggggbbbbbbbbbgggggggwwggg', // 10
  'gggggggggggggggggd,,dgggggbbbbbbbbbbbgggggfwwggf', // 11
  'gggggggbbbbbbggggd,dddddddbbbbbbbbbbbggggggwwggg', // 12
  'fggggbbbbbbbbbgggd,dddddddgbbbbbbbbbgggggggwwggg', // 13
  'gggggbbbbbbbbddddd,dddddddbbbbbbbbggggggggfwwggg', // 14
  'ggggggbbbbbbdddddd,dffggggggggggggggggggggwwwggg', // 15
  'gggggggggggggggggd,dggggggggggggggggggggggwwwggg', // 16
  'ggggggggggfgggggfd,dggggggggggggggggggggggwwwggg', // 17
  'gggggggggggggfgggd,,dgggggggggggggggggggggwwgggg', // 18
  'ggggggggggggggggggd,dggggggddddddddgggggggwwgbbb', // 19
  'gggggggfgggfggggggd,dddddddddfgggdddddddddwwddbb', // 20
  'ggggggggggggggggggd,dfgggffggggggggfgggffgwwgbbb', // 21
  'ggggggggggggggggfgd,,dgggggggggggvwwwwvvgwwwfggg', // 22
  'ggggggggggfgggfgggfd,dggggggggvvwwwwwwwwwwwggggg', // 23
  'ggggggggggfggggggggd,dggggggggwwwwwwwwwwwwvvggfg', // 24
  'gggggfgggggggggggggd,,dggggfgwwwwwwwwwwwwwwvfggg', // 25
  'ggggggggggggfgggfgggd,dggggggwwwwwwwwwwwwwvvgggg', // 26
  'gggggggggfggggggggggd,dggggggvwwwwwwwwwwwvvvgggg', // 27
  'ggggggfgggggggggggffd,,dfggggfvvwwwwwwwvvvvggggg', // 28
  'gggggggggggggggfgggggd,dggggggggvvvwwwwvvvgggggg', // 29
  'gggggggggggggfgggggggd,dggggggggggvvwwwgggfgggfg', // 30
  'gggggggggggggggggggggd,dgggggggggggggwwgggggfggg', // 31
  'gggggggggggggggggggggd,dggggggggggggwwwggggggggg', // 32
  'gggggggggggggggggggggd,dggggggggggggwwggggfggggg', // 33
  'fggggggggggggggggggggd,dggfgggggggggwwgfgggggggg', // 34
  'gggfgggggggfggggfggfgd,dgggggggggggfwwgggfgggfgg', // 35
];

export const ROWS = GRID.length;
export const COLS = GRID[0].length;
export const WORLD_WIDTH = COLS * TILE;
export const WORLD_HEIGHT = ROWS * TILE;

// Catch layout typos early with a pointed message instead of a hole in the ground.
GRID.forEach((row, r) => {
  if (row.length !== COLS) throw new Error(`ranchMap: row ${r} is ${row.length} tiles wide, expected ${COLS}`);
  [...row].forEach((ch, c) => {
    if (!LEGEND[ch]) throw new Error(`ranchMap: unknown tile '${ch}' at col ${c}, row ${r}`);
  });
});

// What a save file calls this place.
export const NAME = 'Ranch';

// How large the rancher and the alpacas are here: one of BODY_SIZES in config.js.
export const BODY_SIZE = 'big';

// Whose decor and fences stand here: assets/ranch.json's, and then assets/town.json's.
export const ART = ['ranch', 'town'];

// Buildings, by manifest id. Each is placed with its bottom-center on the bottom-center
// of `anchorTile` [col, row]; the ground underneath stays as painted. The cabin covers about
// 8.6x7.5 tiles and the shelter 6.8x4.7.
export const BUILDINGS = [
  { id: 'cabin', anchorTile: [9, 12] }, // its doorstep is on the yard
  { id: 'run_in_shelter', anchorTile: [32, 8] }, // its open front is in the pen
];

// The alpaca pen: the tiles its fence stands on, from the first to the last, and the gate in
// it, which takes up three of them on the left.
export const PEN = { cols: [24, 40], rows: [8, 18], gate: { col: 24, rows: [12, 14] } };

// Where in it the alpacas keep to, in pixels: clear of the fence, of the gate as it opens, and
// of the trough and the hay along the top.
export function penGround() {
  const { cols: [left, right], rows: [top, bottom] } = PEN;
  const x = (left + 2.5) * TILE;
  const y = (top + 3.3) * TILE;
  return { x, y, w: (right - 0.5) * TILE - x, h: (bottom + 0.5) * TILE - y };
}

// Is there grass to graze at a point?
export const isGrassAt = (x, y) => 'gf'.includes(GRID[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] || ' ');

// Fences, as runs of tiles from `at` [col, row], `across` and `down`: see decor.js. `meets`
// are the ends at which a run goes on to something else that closes the pen: the shelter's
// posts, and the gate.
export const FENCES = [
  { kind: 'split_rail', at: [24, 8], across: 6, meets: ['right'] },
  { kind: 'split_rail', at: [35, 8], across: 6, meets: ['left'] },
  { kind: 'split_rail', at: [40, 8], down: 11 },
  { kind: 'split_rail', at: [24, 18], across: 17 },
  { kind: 'split_rail', at: [24, 8], down: 4, meets: ['down'] },
  { kind: 'split_rail', at: [24, 15], down: 4, meets: ['up'] },
  // The wall along the bottom, from the left edge to the creek and on from its other bank, where
  // it has fallen in, and the corner of an older one round the field.
  { kind: 'field_wall', at: [0, 31], across: 20 },
  { kind: 'field_wall', at: [25, 31], across: 12 },
  { kind: 'field_wall', at: [39, 31], across: 3 },
  { kind: 'field_wall', at: [44, 31], across: 4 },
  { kind: 'field_wall', at: [1, 18], across: 5 },
  { kind: 'field_wall', at: [1, 18], down: 6 },
];

// Roads that lead to another map: the scene it is, the edge of this map the road runs off
// ('top' or 'bottom'), and the first and last column it covers there.
export const EXITS = [
  { to: 'Town', edge: 'bottom', cols: [21, 23] },
];

// The rancher starts in front of the cabin door.
export const SPAWN = { tile: [9, 14] };

// Everything else, by place: [id, x, y, { flip, sign }], where (x, y) is the spot its
// bottom-center stands on, in tiles from the map's top-left corner. The ids are those of ART.
// `sign` is what a signpost says when the rancher comes near.
export const DECOR = {
  pass: [
    ['rockfall', 20.4, 3.7], ['sign_left', 22.9, 5.5, { sign: 'To ??? (TBD)' }],
    ['boulder_1', 17.6, 5.2], ['bush_1', 16.2, 5.6], ['quenua_2', 25.9, 7.3],
  ],
  house: [
    ['woodpile', 3.7, 12.1], ['stump', 2.1, 13.5], ['rain_barrel', 13.7, 12.95],
    ['flowerbed_0', 7.15, 13.6], ['flowerbed_1', 11.5, 13.6],
    ['washing', 3.4, 16.7], ['mailbox', 16.3, 16.6],
    ['old_molle', 15.9, 11.3], ['bench', 15.9, 12.5],
    ['aliso_0', 1.9, 8.6], ['quenua_1', 5.2, 6.9], ['bush_0', 13.9, 5.6], ['sapling', 0.9, 11.4],
  ],
  field: [
    ['rock_m', 6.4, 19.0], ['rock_s', 7.1, 19.2], ['rock_m', 1.3, 24.2], ['rock_s', 2.1, 24.3], // (off the old wall)
    ['scarecrow', 15.5, 19.85], ['boulder_1', 16.6, 24.2], ['bush_2', 1.9, 25.3],
    ['quenua_0', 0.9, 28.4], ['boulder_0', 3.4, 30.5], ['sapling', 15.3, 30.6],
  ],
  pen: [
    ['trough', 26.9, 10.2], ['hay_rack', 38.4, 10.6], ['buckets', 36.3, 9.7],
    ['haystack', 22.2, 11.6], ['barrow', 22.3, 16.7],
  ],
  mountainside: [
    ['falls', 43.5, 5.75], ['boulder_2', 40.1, 5.9], ['bush_1', 38.0, 6.1], ['quenua_0', 36.1, 7.0],
    ['bush_0', 28.0, 6.0], ['boulder_1', 46.0, 6.5],
  ],
  bridge: [
    ['bridge', 43.0, 21.45], ['bridge_kerb', 43.0, 21.45],
    ['apacheta', 46.7, 20.0], ['quenua_1', 46.2, 17.6], ['aliso_1', 46.9, 12.4], ['boulder_0', 45.9, 23.0],
    ['bush_2', 41.3, 16.6],
  ],
  pond: [
    ['lilies', 33.4, 25.6], ['lilies', 38.6, 26.9, { flip: true }],
    ['reeds_0', 30.0, 25.3], ['reeds_1', 30.9, 24.3], ['reeds_0', 41.2, 25.9, { flip: true }], ['reeds_1', 33.0, 28.9],
    ['aliso_0', 27.1, 26.3, { flip: true }], ['boulder_2', 29.4, 29.8], ['bush_2', 28.0, 30.2],
    ['quenua_2', 44.4, 29.4, { flip: true }], ['sapling', 41.1, 30.2], ['bush_1', 46.9, 27.0], ['boulder_1', 31.4, 22.6],
  ],
  gate: [
    ['ranch_gate', 22.5, 31.95], ['sign_right', 19.8, 30.4, { sign: 'To town' }], ['bush_0', 26.1, 30.6],
  ],
  outside: [
    ['rock_s', 42.3, 32.05], ['rock_m', 43.9, 32.3], // (off the wall)
    ['quenua_2', 2.2, 35.3], ['aliso_1', 6.8, 36.1], ['bush_1', 9.7, 34.0], ['quenua_0', 12.6, 35.6],
    ['aliso_0', 17.0, 36.3], ['boulder_0', 19.4, 34.2], ['bush_2', 25.6, 34.6], ['quenua_1', 28.9, 36.0],
    ['aliso_1', 33.2, 35.6], ['quenua_0', 40.8, 35.2], ['bush_0', 43.5, 34.1], ['aliso_0', 46.2, 36.0],
  ],
};

// What stands on the grid's `f` tiles. It is gone once the tile is tilled.
export const WILD_PLANTS = ['ichu', 'lupin', 'ichu_b', 'flowers_white', 'ichu_c', 'flowers_gold', 'ichu', 'lupin_b'];

// Spots that butterflies fly around, in tiles.
export const BUTTERFLIES = [[9.3, 13.2], [4.2, 20.6], [34.4, 21.4], [45.6, 19.0], [13.8, 27.2]];
