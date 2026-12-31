// The ground of a map with soft-edged paths and water, and terraces: how its text grid
// (see townMap.js) turns into tiles, and what of it blocks the way. The art and how its
// sheets are laid out are in assets/town.json, under `ground`.
//
// In the grid a capital letter is the same ground one terrace up. Higher ground ends in a
// wall ('#'), stairs ('=') or a waterfall ('~') on the row below it.

import { TILE } from '../config.js';
import { TOWN_TEX } from './townArt.js';

export const WALL = '#';
export const STAIRS = '=';
export const FALLS = '~';

const FACES = [WALL, STAIRS, FALLS]; // what higher ground can end in
const WALL_FRAME = { middles: 4, left: 4, right: 5, shadow: 6 };
const STAIRS_FRAME = { middle: 0, left: 1, right: 2 };

// Asking a map's grid about a tile. Off the map, it is as the nearest tile on it, so that
// roads and water run off the edge.
function reader({ GRID, LEGEND, ROWS, COLS }) {
  const inside = (n, count) => Math.min(count - 1, Math.max(0, n));
  const charAt = (col, row) => GRID[inside(row, ROWS)][inside(col, COLS)];
  return {
    charAt,
    kindAt: (col, row) => LEGEND[charAt(col, row).toLowerCase()],
    isHigh: (col, row) => /[A-Z]/.test(charAt(col, row)),
  };
}

// Catch layout typos early, with a pointed message instead of a strange picture.
export function checkGrid({ GRID, LEGEND, COLS }, name) {
  const fail = (col, row, what) => { throw new Error(`${name}: ${what} at col ${col}, row ${row}`); };
  GRID.forEach((line, row) => {
    if (line.length !== COLS) throw new Error(`${name}: row ${row} is ${line.length} tiles wide, expected ${COLS}`);
    [...line].forEach((ch, col) => {
      if (!LEGEND[ch.toLowerCase()]) fail(col, row, `unknown tile '${ch}'`);
      const above = row > 0 ? GRID[row - 1][col] : null;
      const high = /[A-Z]/.test(ch);
      if (above && /[A-Z]/.test(above) && !high && !FACES.includes(ch)) {
        fail(col, row, `higher ground ends without a wall, stairs or a waterfall (found '${ch}')`);
      }
      if (above && high && !/[A-Z]/.test(above)) fail(col, row, 'higher ground has to reach the top of the map');
    });
  });
}

// Is this tile `layer`, for the purpose of that layer's edges?
function joins({ kindAt, charAt }, order, layer, col, row) {
  const kind = kindAt(col, row);
  if (kind === layer) return true;
  if (charAt(col, row) === STAIRS) {
    // A path carries on under the stairs it leads up to.
    let top = row;
    let bottom = row;
    while (charAt(col, top) === STAIRS) top -= 1;
    while (charAt(col, bottom) === STAIRS) bottom += 1;
    return kindAt(col, top) === layer || kindAt(col, bottom) === layer;
  }
  // Ground also carries on under what lies on top of it next door: where the edge of the
  // paving is rounded off, that shows the path beside it instead of grass.
  if (order.indexOf(kind) <= order.indexOf(layer)) return false;
  return [-1, 0, 1].some((dc) => [-1, 0, 1].some((dr) => kindAt(col + dc, row + dr) === layer));
}

// A number that looks random but is always the same for a tile, to mix up variations.
export const scatter = (col, row) => ((col * 7919) ^ (row * 104729) ^ (col * row * 31)) >>> 3;

// Draw the whole ground into a texture of its own, once, and return its key. It is painted
// on a canvas and not with a render texture, because the engine rounds what it draws there
// to the pixels of the window, and that lets slivers of neighbouring tiles in.
export function groundTexture(scene, name, map, spec) {
  const key = `ground:${name}`;
  const { textures } = scene;
  if (textures.exists(key)) return key;

  const { ROWS, COLS } = map;
  const grid = reader(map);
  const { charAt, isHigh } = grid;
  const { order, variants } = spec.soft;

  const texture = textures.createCanvas(key, COLS * TILE, ROWS * TILE);
  const stamp = (tex, frame, x, y) => {
    const { source, cutX, cutY } = textures.getFrame(tex, frame);
    texture.context.drawImage(source.image, cutX, cutY, TILE, TILE, x, y, TILE, TILE);
  };
  const draw = (id, frame, x, y) => stamp(TOWN_TEX.ground(id), frame, x, y);
  const eachTile = (visit) => {
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) visit(col, row, charAt(col, row));
  };

  eachTile((col, row) => draw('grass', scatter(col, row) % spec.grass.frames, col * TILE, row * TILE));

  // The soft layers' tiles sit half a tile up and to the left, on the corners of the grid.
  order.forEach((layer) => {
    const is = (col, row) => (joins(grid, order, layer, col, row) ? 1 : 0);
    for (let row = 0; row <= ROWS; row++) {
      for (let col = 0; col <= COLS; col++) {
        const mix = is(col - 1, row - 1) + 2 * is(col, row - 1) + 4 * is(col - 1, row) + 8 * is(col, row);
        if (mix) draw(layer, (scatter(col, row) % variants) * 16 + mix, (col - 0.5) * TILE, (row - 0.5) * TILE);
      }
    }
  });

  eachTile((col, row, ch) => {
    const x = col * TILE;
    const y = row * TILE;
    const faceOn = (c) => FACES.includes(charAt(c, row)) || isHigh(c, row);
    if (ch === WALL || ch === FALLS) {
      let frame = scatter(col, row) % WALL_FRAME.middles;
      if (!faceOn(col - 1)) frame = WALL_FRAME.left;
      if (!faceOn(col + 1)) frame = WALL_FRAME.right;
      draw('wall', frame, x, y);
      if (row + 1 < ROWS && charAt(col, row + 1) !== STAIRS) draw('wall', WALL_FRAME.shadow, x, y + TILE);
    } else if (ch === STAIRS) {
      let frame = STAIRS_FRAME.middle;
      if (charAt(col - 1, row) !== STAIRS) frame = STAIRS_FRAME.left;
      if (charAt(col + 1, row) !== STAIRS) frame = STAIRS_FRAME.right;
      draw('stairs', frame, x, y);
    } else if (isHigh(col, row)) {
      if (!isHigh(col - 1, row)) draw('wallSide', 0, x, y);
      if (!isHigh(col + 1, row)) draw('wallSide', 1, x, y);
    }
  });

  texture.refresh();
  return key;
}

// What of the ground can't be walked on, as {x, y, w, h} boxes in world pixels: water,
// walls, the capped edges of higher ground and the cheeks of the stairs.
export function groundSolids(map, spec) {
  const { ROWS, COLS, BLOCKED } = map;
  const { charAt, isHigh } = reader(map);
  const boxes = [];
  const strip = (col, row, width, atRight) => {
    boxes.push({ x: atRight ? (col + 1) * TILE - width : col * TILE, y: row * TILE, w: width, h: TILE });
  };
  for (let row = 0; row < ROWS; row++) {
    let runStart = -1; // one box per run of blocked tiles rather than one per tile
    for (let col = 0; col <= COLS; col++) {
      const blocked = col < COLS && BLOCKED.includes(charAt(col, row).toLowerCase());
      if (blocked && runStart < 0) runStart = col;
      if (!blocked && runStart >= 0) {
        boxes.push({ x: runStart * TILE, y: row * TILE, w: (col - runStart) * TILE, h: TILE });
        runStart = -1;
      }
      if (col === COLS) break;
      if (charAt(col, row) === STAIRS) {
        if (charAt(col - 1, row) !== STAIRS) strip(col, row, spec.stairs.solidWidth, false);
        if (charAt(col + 1, row) !== STAIRS) strip(col, row, spec.stairs.solidWidth, true);
      } else if (isHigh(col, row)) {
        if (!isHigh(col - 1, row)) strip(col, row, spec.wallSide.solidWidth, false);
        if (!isHigh(col + 1, row)) strip(col, row, spec.wallSide.solidWidth, true);
      }
    }
  }
  return boxes;
}
