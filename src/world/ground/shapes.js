// What grounds there are on a map that is painted (see painter.js), as shapes, and which of them
// can't be walked on. The letters are those of world/ranchMap.js.

import { TILE } from '../../config.js';
import Shape from './Shape.js';

// Bottom to top. A ground goes on a little under what lies on top of it next door, so that no
// grass shows between a path and the bank it runs into.
const LAYERS = [
  ['bare', 'b'],
  ['earth', 'd,'],
  ['pebbles', 'v'],
  ['water', 'w'],
];
const STRIP = ','; // earth too, but with grass in the middle of it
const ROCK = '#';
const HIGH = 'G';

// Blocks the way from this far inside it (px), so that one can stand right at the water's edge.
const BLOCKS_FROM = { water: 5, rock: 1 };
const SLICE = 8; // px: how tall the boxes are that fill a shape
const INSET = 6; // other ground may reach this far into a tile of meadow (px)

// The shapes of a map's grounds, by name: those of LAYERS, and
//   strip   the grassy middle of a cart track
//   rock    the mountain: its face, with the high ground over it
//   high    only the high ground
export function shapesOf({ GRID, ROWS, COLS }) {
  // Off the map it is as on the nearest tile of it, so that roads and water run off the edge.
  const charAt = (col, row) => GRID[Math.min(ROWS - 1, Math.max(0, row))][Math.min(COLS - 1, Math.max(0, col))];
  const around = [-1, 0, 1].flatMap((dc) => [-1, 0, 1].map((dr) => [dc, dr]));
  const shapeOf = (isIn) => new Shape(COLS, ROWS, (col, row) => (isIn(charAt(col, row), col, row) ? 1 : 0));

  const shapes = {};
  LAYERS.forEach(([name, letters], i) => {
    const onTop = LAYERS.slice(i + 1).map(([, above]) => above).join('') + ROCK + HIGH;
    shapes[name] = shapeOf((ch, col, row) => letters.includes(ch)
      || (onTop.includes(ch) && around.some(([dc, dr]) => letters.includes(charAt(col + dc, row + dr)))));
  });
  shapes.strip = shapeOf((ch) => ch === STRIP);
  shapes.rock = shapeOf((ch) => ch === ROCK || ch === HIGH);
  shapes.high = shapeOf((ch) => ch === HIGH);
  return shapes;
}

// Is a tile all meadow, with no path, water or rock that runs on to it from next door?
export function isOpenMeadow(shapes, col, row) {
  const spots = [INSET, TILE / 2, TILE - INSET];
  return ['bare', 'earth', 'pebbles', 'water', 'rock'].every((name) => (
    spots.every((y) => spots.every((x) => shapes[name].at(col * TILE + x, row * TILE + y) < 0))));
}

// What of the ground can't be walked on, as flat { x, y, w, h } boxes in px that follow the
// shapes closely. `crossings` are boxes of the same kind where something, like a bridge, leads
// over it.
export function groundSolids(shapes, crossings = []) {
  const { width, height } = shapes.water;
  const isOpen = (x, y) => crossings.some((c) => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h);
  const isBlocked = (x, y) => !isOpen(x, y)
    && Object.entries(BLOCKS_FROM).some(([name, from]) => shapes[name].at(x, y) > from);

  const boxes = [];
  let above = []; // those of the slice before, to go on with where they are as wide
  for (let y = 0; y < height; y += SLICE) {
    const slice = [];
    let start = -1;
    for (let x = 0; x <= width; x += 4) {
      const blocked = x < width && isBlocked(x + 2, y + SLICE / 2);
      if (blocked && start < 0) start = x;
      if (!blocked && start >= 0) {
        const same = above.find((box) => box.x === start && box.w === x - start);
        if (same) same.h += SLICE;
        else boxes.push({ x: start, y, w: x - start, h: SLICE });
        slice.push(same || boxes[boxes.length - 1]);
        start = -1;
      }
    }
    above = slice;
  }
  return boxes;
}
