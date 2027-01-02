// Works out where a map's decor and fences go: from what a map lists (see DECOR and
// FENCES in townMap.js and ranchMap.js) and what the art says about each thing
// (assets/town.json and assets/ranch.json), to pictures with a place and a depth, and to the
// boxes that block the way.

import { TILE } from '../config.js';
import { boxFromRect } from './rects.js';
import { scatter } from './softGround.js';

// The texture key of a picture, given as the art describes it. (It isn't made from the id: the
// town and the ranch each have a bench.)
export const decorTexture = ({ file }) => `decor:${file}`;

// Flat things lie just above the ground, under everything that is y-sorted.
const FLAT_DEPTH = -0.3;

// The art a map uses, from one or more of those files: decor by its id and fences by their kind.
// Where two have something of the same name, it is that of the first.
export function decorArt(...specs) {
  const art = { decor: {}, fences: {} };
  specs.forEach(({ decor, fences }) => {
    const { kinds, frameSize, rise = 0 } = fences;
    decor.list.forEach((item) => { art.decor[item.id] ||= item; });
    Object.entries(kinds).forEach(([kind, item]) => {
      art.fences[kind] ||= { columns: 16, variants: 1, ...item, frameSize, rise };
    });
  });
  return art;
}

const mirrored = ([x0, y0, x1, y1], width) => [width - 1 - x1, y0, width - 1 - x0, y1];

// The plants on the grid's `f` tiles, listed like DECOR: each a little off the middle of
// its tile.
function wildPlants({ GRID, WILD_PLANTS }) {
  return GRID.flatMap((line, row) => [...line].flatMap((ch, col) => {
    if (ch.toLowerCase() !== 'f') return [];
    const n = scatter(col, row);
    const nudge = (k) => ((n >> k) % 9 - 4) / 16; // up to a quarter of a tile
    const wild = { tile: `${col},${row}` };
    return [[WILD_PLANTS[n % WILD_PLANTS.length], col + 0.5 + nudge(2), row + 0.75 + nudge(5), wild]];
  }));
}

// Every piece of decor on the map: { id, spec, left, top, flip, depth, solids }, and
//   sign       what it says, if it is a signpost
//   tile       for a wild plant, the 'col,row' it is on
//   crossings  where it leads over the water, as boxes
//   hides      the part that is big enough to lose the rancher behind, as a box
export function decorPieces(map, art) {
  const list = [...Object.values(map.DECOR).flat(), ...wildPlants(map)];
  return list.map(([id, x, y, { flip = false, sign, tile } = {}]) => {
    const item = art.decor[id];
    if (!item) throw new Error(`There is no decor called '${id}' in the art the map uses`);
    const [width, height] = item.size;
    const left = Math.round(x * TILE - width / 2);
    const top = Math.round(y * TILE - height);
    const placed = (rect) => boxFromRect(flip ? mirrored(rect, width) : rect, 1, left, top);
    return {
      id,
      spec: item,
      left,
      top,
      flip,
      sign,
      tile,
      depth: item.flat ? FLAT_DEPTH : top + item.ySortLineY,
      solids: (item.solidsPx || []).map(placed),
      crossings: item.crossingPx ? [placed(item.crossingPx)] : [],
      hides: item.hidesPx && placed(item.hidesPx),
    };
  });
}

// Which column of a fence's pictures has it running on that way: add them up.
const WAYS = { up: 1, right: 2, down: 4, left: 8 };
const ACROSS = WAYS.left + WAYS.right;
const DOWN = WAYS.up + WAYS.down;

// Every tile of fence: { kind, spec, frame, left, top, depth, solids }. Tiles of the same kind
// that touch are joined, so runs that cross or meet make corners. A run that `meets` something
// that isn't a fence at its 'up', 'right', 'down' or 'left' end has its rails go on to the edge
// of its last tile there.
export function fencePieces(map, art) {
  const tiles = new Map();
  const keyOf = (kind, col, row) => `${kind},${col},${row}`;
  map.FENCES.forEach(({ kind, at: [col, row], across = 1, down = 1, meets = [] }) => {
    for (let r = 0; r < down; r++) {
      for (let c = 0; c < across; c++) {
        const key = keyOf(kind, col + c, row + r);
        const isEnd = { up: r === 0, right: c === across - 1, down: r === down - 1, left: c === 0 };
        const { goesOn = [] } = tiles.get(key) || {};
        tiles.set(key, { kind, col: col + c, row: row + r, goesOn: [...goesOn, ...meets.filter((way) => isEnd[way])] });
      }
    }
  });

  return [...tiles.values()].map(({ kind, col, row, goesOn }) => {
    const spec = art.fences[kind];
    const { columns, variants, plain = {}, postPx: [x0, y0, x1, y1], rise } = spec;
    const joined = (way, dc, dr) => goesOn.includes(way) || tiles.has(keyOf(kind, col + dc, row + dr));
    const [up, right, down, left] = [
      joined('up', 0, -1), joined('right', 1, 0), joined('down', 0, 1), joined('left', -1, 0),
    ];

    const ways = up * WAYS.up + right * WAYS.right + down * WAYS.down + left * WAYS.left;
    let column = ways;
    // Where it runs straight on only every other tile has a post, if there are pictures without.
    if (ways === ACROSS && col % 2) column = plain.across ?? ways;
    if (ways === DOWN && row % 2) column = plain.down ?? ways;

    const x = col * TILE;
    const y = row * TILE;
    const solids = [];
    if (left || right || !(up || down)) solids.push([left ? 0 : x0, y0, right ? TILE - 1 : x1, y1]);
    if (up || down) solids.push([x0, up ? 0 : y0, x1, down ? TILE - 1 : y1]);
    return {
      kind,
      spec,
      frame: (scatter(col, row) % variants) * columns + column,
      left: x,
      top: y - rise,
      depth: y + y1,
      solids: solids.map((rect) => boxFromRect(rect, 1, x, y)),
    };
  });
}
