// Works out where a map's decor and fences go: from what a map lists (see DECOR and
// FENCES in townMap.js) and what the art says about each thing (assets/town.json), to
// pictures with a place and a depth, and to the boxes that block the way.

import { TILE } from '../config.js';
import { boxFromRect } from './rects.js';
import { scatter } from './softGround.js';

// Flat things lie just above the ground, under everything that is y-sorted.
const FLAT_DEPTH = -0.3;

const mirrored = ([x0, y0, x1, y1], width) => [width - 1 - x1, y0, width - 1 - x0, y1];

// The plants on the grid's `f` tiles, listed like DECOR: each a little off the middle of
// its tile.
function wildPlants({ GRID, WILD_PLANTS }) {
  return GRID.flatMap((line, row) => [...line].flatMap((ch, col) => {
    if (ch.toLowerCase() !== 'f') return [];
    const n = scatter(col, row);
    const nudge = (k) => ((n >> k) % 9 - 4) / 16; // up to a quarter of a tile
    return [[WILD_PLANTS[n % WILD_PLANTS.length], col + 0.5 + nudge(2), row + 0.75 + nudge(5)]];
  }));
}

// Every piece of decor on the map: { id, spec, left, top, flip, depth, solids }.
export function decorPieces(map, spec) {
  const byId = {};
  spec.decor.list.forEach((item) => { byId[item.id] = item; });

  return [...Object.values(map.DECOR).flat(), ...wildPlants(map)].map(([id, x, y, { flip = false } = {}]) => {
    const item = byId[id];
    if (!item) throw new Error(`There is no decor called '${id}' in assets/town.json`);
    const [width, height] = item.size;
    const left = Math.round(x * TILE - width / 2);
    const top = Math.round(y * TILE - height);
    return {
      id,
      spec: item,
      left,
      top,
      flip,
      depth: item.flat ? FLAT_DEPTH : top + item.ySortLineY,
      solids: (item.solidsPx || []).map((rect) => boxFromRect(flip ? mirrored(rect, width) : rect, 1, left, top)),
    };
  });
}

// Every tile of fence: { kind, frame, left, top, depth, solids }. Tiles of the same kind
// that touch are joined, so runs that cross or meet make corners.
export function fencePieces(map, spec) {
  const tiles = new Map();
  map.FENCES.forEach(({ kind, at: [col, row], across = 1, down = 1 }) => {
    for (let r = 0; r < down; r++) {
      for (let c = 0; c < across; c++) tiles.set(`${kind},${col + c},${row + r}`, { kind, col: col + c, row: row + r });
    }
  });

  return [...tiles.values()].map(({ kind, col, row }) => {
    const joined = (dc, dr) => tiles.has(`${kind},${col + dc},${row + dr}`);
    const [up, right, down, left] = [joined(0, -1), joined(1, 0), joined(0, 1), joined(-1, 0)];
    const [x0, y0, x1, y1] = spec.fences.kinds[kind].postPx;
    const x = col * TILE;
    const y = row * TILE;
    const solids = [];
    if (left || right || !(up || down)) solids.push([left ? 0 : x0, y0, right ? TILE - 1 : x1, y1]);
    if (up || down) solids.push([x0, up ? 0 : y0, x1, down ? TILE - 1 : y1]);
    return {
      kind,
      frame: up + 2 * right + 4 * down + 8 * left,
      left: x,
      top: y,
      depth: y + y1,
      solids: solids.map((rect) => boxFromRect(rect, 1, x, y)),
    };
  });
}
