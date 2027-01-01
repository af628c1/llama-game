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

// Which frame of a fence has its rails running on that way: add them up.
const WAYS = { up: 1, right: 2, down: 4, left: 8 };

// Every tile of fence: { kind, frame, left, top, depth, solids }. Tiles of the same kind
// that touch are joined, so runs that cross or meet make corners. A run that `meets`
// something that isn't a fence, at its 'up', 'right', 'down' or 'left' end, has its rails go on
// to the edge of its last tile there; and if that thing stands a little further, to the left
// or right, for as many pixels more. That bit is a piece by itself, of which only `crop`
// ({ x, w }, in the frame) is to be drawn.
export function fencePieces(map, spec) {
  const tiles = new Map();
  const keyOf = (kind, col, row) => `${kind},${col},${row}`;
  map.FENCES.forEach(({ kind, at: [col, row], across = 1, down = 1, meets = {} }) => {
    for (let r = 0; r < down; r++) {
      for (let c = 0; c < across; c++) {
        const key = keyOf(kind, col + c, row + r);
        const tile = tiles.get(key) || { kind, col: col + c, row: row + r, goesOn: {} };
        const isEnd = { up: r === 0, right: c === across - 1, down: r === down - 1, left: c === 0 };
        Object.entries(meets).forEach(([way, px]) => { if (isEnd[way]) tile.goesOn[way] = px; });
        tiles.set(key, tile);
      }
    }
  });

  return [...tiles.values()].flatMap(({ kind, col, row, goesOn }) => {
    const joined = (way, dc, dr) => goesOn[way] !== undefined || tiles.has(keyOf(kind, col + dc, row + dr));
    const [up, right, down, left] = [
      joined('up', 0, -1), joined('right', 1, 0), joined('down', 0, 1), joined('left', -1, 0),
    ];
    const [x0, y0, x1, y1] = spec.fences.kinds[kind].postPx;
    const x = col * TILE;
    const y = row * TILE;
    const solids = [];
    if (left || right || !(up || down)) solids.push([left ? 0 : x0, y0, right ? TILE - 1 : x1, y1]);
    if (up || down) solids.push([x0, up ? 0 : y0, x1, down ? TILE - 1 : y1]);

    const further = [['left', -TILE, (px) => TILE - px], ['right', TILE, () => 0]].filter(([way]) => goesOn[way] > 0);
    return [
      {
        kind,
        frame: up * WAYS.up + right * WAYS.right + down * WAYS.down + left * WAYS.left,
        left: x,
        top: y,
        depth: y + y1,
        solids: solids.map((rect) => boxFromRect(rect, 1, x, y)),
      },
      ...further.map(([way, dx, from]) => {
        const crop = { x: from(goesOn[way]), w: goesOn[way] };
        return {
          kind,
          frame: WAYS.left + WAYS.right,
          crop,
          left: x + dx,
          top: y,
          depth: y + y1,
          solids: [boxFromRect([crop.x, y0, crop.x + crop.w - 1, y1], 1, x + dx, y)],
        };
      }),
    ];
  });
}
