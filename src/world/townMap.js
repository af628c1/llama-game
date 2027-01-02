// The town layout: one character per 32px tile, rows top-to-bottom, like ranchMap.js.
// Edit the grid to reshape the town. Paths, paving and water get their soft edges by
// themselves, and everything on top is placed by the lists below it.
//
// Layout: the road from the ranch comes in at the top, through the gate, onto a terrace
// with the general store and the weaver. A grand stair leads down to the plaza, a stepped
// Andean cross with the fountain in the middle, and a way leaves from each of its arms:
// west to the town hall and on to the flower shop by the pond, east past the inn and over
// the stone bridge to the blacksmith, south over the timber bridge to the houses and the
// fairground. The stream ties it together: down the falls, round the plaza and into the
// pond. The outer paths make a ring, so there is always a second way back.

import { TILE } from '../config.js';
import { checkGrid } from './softGround.js';

// What a save file calls this place.
export const NAME = 'Town';

// Grid character -> what it is. A capital letter is the same thing one terrace up; the row
// below higher ground is its wall, stairs or a waterfall. The soft-edged grounds (bare,
// path, cobbles, water) are listed in assets/town.json.
export const LEGEND = {
  g: 'grass',
  f: 'wild', // grass with a wild plant in it: see WILD_PLANTS
  b: 'bare',
  d: 'path',
  c: 'cobbles',
  p: 'cobbles', // under the plaza's paving
  w: 'water',
  x: 'water', // water with a bridge or a jetty over it, so it can be walked on
  '#': 'wall',
  '=': 'stairs',
  '~': 'water', // the falls
};

// The characters that can't be walked on.
export const BLOCKED = ['w', '#', '~'];

export const GRID = [
  'GGGGFGGGGGGGGGGGFGFCCCGGGGFFGGGGGGGGGGWWWGGGGGG', // 0
  'GFGGGGGGGGGGGGGGGGGCCCGGGGGGGGGFGGGFGGWWWGGGGGG', // 1
  'GGFGGGGFFGGGGGGGGGGCCCGGGGGGGGGGGGGGGGWWGGGGGGG', // 2
  'GGGGGGGGGGGGGGGGGGGCCCGGGGGGGGGGGGGGGGWWGGGGGGG', // 3
  'GGGGGGGGGGGGGGGGGGGCCCGGGGGGGGGGGGGGGWWGGGGGGGG', // 4
  'GGGGGGGGGGGGGGGGGGCCCCCGDDDDGGGGGGGGGWWFGGGGGGG', // 5
  'GGGGGGDDDDDDDDDDDDCCCCCDDDDDDDDDDFGGGWWGGGGGGGG', // 6
  'GGGGDDDDDDDDDDD###=====###GGDDDDDDDGGWWGGGGGFGF', // 7
  'FGGGDDGGG######ggg=====ggg#######DDGGWWGGGGGGGG', // 8
  '#####==##gggggggggcccccgggggggggg==##~~########', // 9
  'ggggfddgggggggggggpppppggggggggggddgwwwwggggggg', // 10
  'ggggfddgggggggggpppppppppggggggggddgwwwwggggggg', // 11
  'gggggddgggggggggpppppppppggggggggddgwwwwfgggggg', // 12
  'ggggfddgggggggcpppppppppppgggggggddgwwwggfggggg', // 13
  'gggggddggggccccpppppppppppccccccccccxxxccgggggg', // 14
  'ggggggcccccccccpppppppppppccccccccccxxxcccbbbbg', // 15
  'ggddddccccccccggpppppppppggggggggfggwwwgdcbbbbb', // 16
  'ggddggfgggddggggpppppppppggfggggggggwwwgdbbbbbb', // 17
  'gggdggggggddggggggpppppggggggggggggwwwwgddggggg', // 18
  'gggdgggggggddggggggcccgggggggfggggwwwwggddfgggg', // 19
  'ggggggggggddddgggggcccgggfgggfgwwwwwwgggddggggg', // 20
  'ggggggggggdddddgwwwxxxwwwwwwwwwwwwwwgggfddgfggg', // 21
  'ggggggggggddggxwwwwxxxwwwwwwwwwwwwggggfddgggggg', // 22
  'gggggggggdddwwxwwwwxxxwwwwwwwwgggfgggggddgggggg', // 23
  'ggggggdddddwwwxwggfgddggggggggggfgfgggddggggfgf', // 24
  'ggggggddddwwwwddggggddggggggggggggggfdddggggggg', // 25
  'gggwwwwwwxwwwgddddddddgbbbbbggggggggddggggggggg', // 26
  'gwwwwwwwwxwwgggdddddddgbbbbbgggfgggdddbbbbbbbbg', // 27
  'wwwwwwwwwwwwwggggggggddbbbbbggggggddddbbbbbbbbg', // 28
  'wwwwwwwwwwwwwgggggggfddgggggggggddddgdbbbbbbbbg', // 29
  'wwwwwwwwwwwwwgggggggfddddddddddddddgggbbbbbbbbg', // 30
  'gwwwwwwwwwwggggggdddddddddddddddggggggbbbbbbbbg', // 31
  'gggggwwwggggggggddddddggggggggggggggggggggggggg', // 32
  'ggggggggggggggfgggggggggggggggggggggggggggggggg', // 33
  'ggggggggggggggggggggggggggggggggggggggggggggggg', // 34
];

export const ROWS = GRID.length;
export const COLS = GRID[0].length;
export const WORLD_WIDTH = COLS * TILE;
export const WORLD_HEIGHT = ROWS * TILE;

checkGrid({ GRID, LEGEND, COLS }, 'townMap');

// How large the rancher is here: one of BODY_SIZES in config.js.
export const BODY_SIZE = 'small';

// Whose decor and fences stand here: assets/town.json's.
export const ART = ['town'];

// Buildings, by their id in assets/town.json (or manifest.json: art there is used first).
// Each is placed with its bottom-center on the bottom-center of `anchorTile` [col, row],
// which needn't be a whole number. `name` is shown when the rancher comes near.
export const BUILDINGS = [
  { id: 'weaver', name: 'Weaver', anchorTile: [4, 6] },
  { id: 'general_store', name: 'General store', anchorTile: [27.5, 5] },
  { id: 'town_hall', name: 'Town hall', anchorTile: [10, 14] },
  { id: 'inn', name: 'Inn', anchorTile: [30, 13] },
  { id: 'blacksmith', name: 'Blacksmith', anchorTile: [43, 15] },
  { id: 'flower_shop', name: 'Flower shop', anchorTile: [7, 23] },
  { id: 'stone_hut', anchorTile: [2, 15] },
  { id: 'coral_cottage', anchorTile: [17, 31] },
  { id: 'clay_farmhouse', anchorTile: [29, 30] },
];

// Roads that lead to another map, as in ranchMap.js.
export const EXITS = [
  { to: 'Ranch', edge: 'top', cols: [19, 21] },
];

// Where the rancher stands if they come neither by road nor out of a door: by the gate.
export const SPAWN = { tile: [20, 5] };

// Everything else, by place: [id, x, y, { flip, sign }], where (x, y) is the spot its
// bottom-center stands on, in tiles from the map's top-left corner. The ids are those of ART.
// `sign` is what a signpost says when the rancher comes near.
export const DECOR = {
  gate: [
    ['gate', 20.5, 4.5], ['signpost', 23.3, 1.9, { sign: 'To the ranch' }],
    ['apacheta', 17.1, 2.8], ['kantuta', 17.3, 4.6], ['kantuta', 23.8, 4.6], ['puya', 25.1, 3.0],
    ['banner_red', 17.6, 6.95, { flip: true }], ['banner_red', 23.4, 6.95],
    ['lamp', 17.6, 9.9], ['lamp', 23.4, 9.9],
  ],
  terraces: [
    ['terraces', 12.75, 5.3], ['bench', 15.9, 6.0], ['rock_s', 9.7, 2.6], ['ichu', 9.6, 3.5],
  ],
  weaver: [
    ['yarns', 8.5, 5.7], ['dyepots', 1.3, 6.9], ['lamp', 7.2, 6.3], ['pots_b', 2.0, 8.7],
    ['quenua', 1.2, 3.1], ['quenua_b', 4.2, 1.7], ['bush', 6.6, 2.2], ['quenua', 8.1, 1.4],
  ],
  store: [
    ['barrel', 25.2, 6.0], ['crates', 31.2, 6.0], ['sacks', 32.3, 6.3], ['lamp', 24.5, 6.0],
    ['bench', 26.9, 7.95], ['planter_red', 28.5, 7.9], ['bench', 30.1, 7.95], ['planter_gold', 31.8, 7.9],
    ['quenua_b', 27.0, 1.8], ['bush_b', 29.2, 1.4], ['quenua', 31.6, 2.4],
  ],
  lookout: [
    ['sundial', 34.0, 4.6], ['lupin', 32.7, 4.9], ['lupin_b', 35.4, 4.7], ['flowers_gold', 34.0, 5.3],
    ['bench', 36.0, 7.3], ['lamp', 35.4, 8.6], ['quenua', 34.3, 1.5], ['kantuta', 36.1, 2.6], ['rock_m', 36.6, 8.9],
  ],
  falls: [
    ['waterfall', 38, 10.95],
    ['rock_l', 36.0, 11.5], ['rock_m', 40.4, 11.2], ['rock_s', 36.5, 12.4], ['reeds', 36.2, 13.1], ['ichu_b', 40.6, 12.3],
  ],
  wilds: [
    ['pine', 41.2, 2.6], ['pine_b', 42.9, 1.5], ['pine', 44.5, 2.6], ['pine_b', 46.3, 1.6],
    ['pine', 41.9, 4.7], ['pine_b', 45.8, 4.3], ['rock_l', 43.7, 4.4], ['puya', 40.5, 6.2], ['pine', 43.2, 6.7],
    ['pine_b', 46.4, 6.9], ['quenua', 41.3, 8.6], ['lupin', 44.5, 6.0], ['lupin_b', 44.9, 7.3], ['kantuta', 44.0, 8.6],
    ['rock_m', 45.4, 8.5], ['ichu', 42.8, 8.1],
  ],
  plaza: [
    ['plaza', 20.5, 19],
    ['fountain', 20.5, 15.55],
    ['bench', 17.0, 12.3], ['bench', 24.0, 12.3],
    ['lamp', 15.5, 12.8], ['lamp', 25.5, 12.8], ['lamp', 15.5, 17.8], ['lamp', 25.5, 17.8],
    ['planter_red', 17.5, 10.9], ['planter_red', 23.5, 10.9], ['planter_gold', 17.5, 18.9], ['planter_gold', 23.5, 18.9],
  ],
  market: [
    ['stall_veg', 14.1, 19.5], ['crates', 12.4, 19.2], ['stall_cloth', 27.0, 19.6], ['stall_pots', 26.6, 11.7], ['pots', 24.9, 10.7],
  ],
  hall: [
    ['banner_teal', 7.4, 15.4, { flip: true }], ['banner_teal', 13.7, 15.4],
    ['planter_red', 8.6, 15.4], ['planter_red', 11.0, 15.4], ['board', 14.3, 13.9],
    ['quenua', 14.3, 11.4], ['bush', 7.9, 10.7], ['bush_b', 9.6, 10.3],
  ],
  hut: [
    ['laundry', 1.3, 18.9], ['well', 4.7, 19.4], ['pots', 0.7, 16.4], ['lamp', 4.6, 15.9],
    ['quenua_b', 1.0, 11.8], ['bush', 3.6, 11.2], ['bush_b', 0.6, 20.2], ['rock_s', 6.4, 18.9],
  ],
  flowerShop: [
    ['bed_pink', 1.15, 22.2], ['bed_warm', 3.3, 22.2], ['bed_lupin', 1.15, 24.6], ['bed_red', 3.3, 24.6],
    ['stepstones', 4.6, 23.45], ['stepstones', 3.4, 23.5], ['stepstones', 2.2, 23.4],
    ['cart', 12.75, 22.95], ['kantuta', 9.0, 20.4], ['lamp', 9.9, 19.9], ['bench', 5.9, 25.5], ['petals', 10.3, 24.6],
  ],
  pond: [
    ['dock', 9.5, 27.9], ['boat', 11.4, 28.7], ['lilies', 5.2, 29.4], ['lilies', 2.6, 30.8, { flip: true }], ['lilies', 7.4, 31.2],
    ['reeds', 1.4, 27.4], ['reeds_b', 2.2, 26.8], ['reeds', 12.4, 31.0], ['reeds_b', 11.4, 31.7], ['reeds', 12.8, 24.0],
    ['rock_m', 13.4, 29.7], ['ichu_c', 13.8, 28.4], ['lupin', 14.4, 30.6],
  ],
  bridges: [
    ['stone_bridge', 37.5, 16.5], ['stone_bridge_front', 37.5, 16.5],
    ['timber_bridge', 20.5, 24.3], ['rope_bridge', 14.5, 25.4], ['bunting_s', 20.5, 20.6],
    ['lamp', 18.4, 25.0], ['lamp', 22.5, 25.0], ['molle', 16.9, 25.4], ['bench', 17.3, 26.1],
    ['reeds', 24.2, 21.2], ['reeds_b', 30.1, 23.8], ['rock_s', 26.2, 24.3], ['reeds', 35.6, 18.6],
  ],
  inn: [
    ['planter_gold', 29.4, 14.4], ['planter_gold', 31.4, 14.4], ['cafe_teal', 29.9, 18.6], ['cafe_red', 32.4, 19.1],
    ['oven', 34.2, 17.6], ['planter_pink', 28.7, 17.3], ['lamp', 31.2, 17.3], ['bush', 27.9, 9.9], ['kantuta', 32.5, 9.9],
  ],
  blacksmith: [
    ['coal', 44.4, 18.2], ['grindstone', 43.1, 18.1], ['barrel_water', 46.0, 16.7], ['woodpile', 45.9, 18.2], ['lamp', 40.4, 14.2],
    ['pine', 41.6, 11.9], ['pine_b', 43.9, 11.6], ['pine', 46.2, 12.1],
  ],
  eastWood: [
    ['pine_b', 46.3, 21.4], ['pine', 44.7, 20.9], ['pine', 45.6, 23.4], ['quenua', 42.7, 21.6], ['rock_l', 43.8, 23.3], ['bush', 42.4, 23.8],
    ['lamp', 38.7, 22.0], ['ichu', 41.5, 20.0], ['lupin', 41.3, 22.9],
  ],
  farmhouse: [
    ['scarecrow', 25.6, 26.6], ['hay', 32.9, 29.4], ['barrel_water', 26.9, 29.9], ['quenua', 32.9, 27.6], ['quenua_b', 30.2, 26.2],
    ['bush', 34.2, 26.4], ['lamp', 24.9, 30.1],
  ],
  cottage: [
    ['bed_warm', 14.4, 32.0], ['laundry', 13.7, 33.7], ['lamp', 20.3, 29.8], ['kantuta', 19.7, 31.0], ['quenua_b', 14.8, 29.6],
  ],
  fairground: [
    ['bunting', 42, 26.95], ['banner_pink', 37.3, 28.1, { flip: true }], ['banner_pink', 37.3, 31.1, { flip: true }],
    ['tent', 34.6, 33.4], ['hay_stack', 39.3, 31.7], ['hay', 44.6, 31.6], ['hay', 44.7, 27.9], ['barrel', 36.6, 33.1], ['lamp', 32.6, 32.8],
  ],
  southWood: [
    ['quenua', 1.3, 34.4], ['quenua_b', 3.4, 34.95], ['bush', 5.3, 34.2], ['pine', 7.4, 34.9], ['pine_b', 9.0, 34.2], ['quenua', 10.8, 34.9],
    ['rock_m', 15.9, 34.2], ['kantuta', 17.1, 34.6], ['pine', 19.0, 34.9], ['quenua_b', 21.2, 34.6], ['bush_b', 23.1, 34.9],
    ['quenua', 25.4, 34.9], ['lupin', 24.1, 33.4], ['pine_b', 27.6, 34.9], ['pine', 29.0, 34.2], ['bush', 30.8, 34.7], ['quenua_b', 38.4, 34.9],
    ['bush_b', 40.2, 34.4], ['pine', 42.2, 34.9], ['pine_b', 43.8, 34.5], ['quenua', 46.0, 34.9],
  ],
};

// Fences: `kind` in assets/town.json, the first tile, and how many tiles across or down.
// Runs of the same kind join where they meet.
export const FENCES = [
  // the flower garden
  { kind: 'picket', at: [0, 20], across: 5 },
  { kind: 'picket', at: [4, 20], down: 2 },
  { kind: 'picket', at: [0, 25], across: 5 },
  { kind: 'picket', at: [4, 24], down: 2 },
  // the vegetable garden
  { kind: 'wall', at: [22, 25], across: 7 },
  { kind: 'wall', at: [22, 25], down: 3 },
  // the show ring, open to the path
  { kind: 'rail', at: [37.5, 26], across: 9 },
  { kind: 'rail', at: [45.5, 26], down: 7 },
  { kind: 'rail', at: [37.5, 32], across: 9 },
  { kind: 'rail', at: [37.5, 26], down: 2 },
  { kind: 'rail', at: [37.5, 31], down: 2 },
];

// Rows of crops in the vegetable garden: from x, to x, the y they stand on, and which of
// the season's crops (see SEASON_CROPS).
export const CROP_ROWS = [
  [23.6, 27.4, 27.0, 0],
  [23.6, 27.4, 28.0, 1],
  [23.6, 27.4, 29.0, 2],
];

// The plants that stand on the grid's `f` tiles.
export const WILD_PLANTS = [
  'ichu', 'lupin', 'flowers_gold', 'ichu_b', 'flowers_pink', 'lupin_b', 'ichu_c', 'flowers_red', 'flowers_white',
];

// Flower gardens that butterflies fly around: the spot, in tiles.
export const BUTTERFLIES = [[3.4, 22.6], [1.4, 24.2], [33.9, 5.2], [18.6, 31.2]];

// What the town grows, season by season: the three beds of the terraces from the top down,
// and the rows of the vegetable garden.
export const SEASON_CROPS = {
  Spring: ['potato', 'strawberry', 'potato'],
  Summer: ['choclo', 'aji', 'choclo'],
  Fall: ['quinoa', 'goldenberry', 'quinoa'],
  Winter: ['maca', 'muna', 'maca'],
};
