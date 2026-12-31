// Turns the art's building entries (assets/manifest.json, and assets/town.json in the same
// form) into what a scene needs to place them: size, depth-sort line, and solid boxes.
// Those files (and TUNING below) speak in image pixels — rectangles are [x0, y0, x1, y1],
// corners inclusive, origin at the PNG's top-left — and buildingSpecs() converts them to
// world pixels at BUILDING_SCALE.
//
// The manifest is the source of truth; TUNING holds only in-engine adjustments (the pack
// calls its collision numbers "starting points — tune in-engine"), kept here so a fresh
// art drop can overwrite the manifest without losing them.

import { BUILDING_SCALE, TILE } from '../config.js';
import { boxFromRect } from './rects.js';

const TUNING = {
  run_in_shelter: {
    // Left post, right post, back wall. The posts are the manifest's. In the art the back
    // wall's face and the hay bales run down to y41 and the straw floor is the strip
    // below; the manifest's back strip ends at y21, which lets characters walk up the wall
    // and over the bales, so the back is extended down to the wall's base.
    solidsPx: [
      [8, 14, 18, 49],
      [54, 14, 64, 49],
      [8, 14, 64, 41],
    ],
    // The shelter is one PNG, but characters need to stand *inside* it. So it is drawn
    // twice: the whole sprite as a backdrop sorted at `backSortY` (the wall's base, so
    // anyone on the straw floor is in front of it), plus these cut-outs — the roof, then
    // the two front posts — drawn over them at the normal sort line.
    backSortY: 42,
    frontPx: [
      [0, 0, 71, 17],
      [8, 18, 16, 49],
      [56, 18, 63, 49],
    ],
  },
};

// Every building there is art for: the art pack's, and the town's (assets/town.json). If
// both have one, the pack's is used, so finished art takes the place of a stand-in.
export function buildingList(manifest, town) {
  const { list } = manifest.buildings;
  return [...list, ...town.buildings.list.filter((b) => !list.some(({ id }) => id === b.id))];
}

export function buildingSpecs(list) {
  const k = BUILDING_SCALE;
  const specs = {};
  list.forEach((b) => {
    const { collision } = b;
    const tune = TUNING[b.id] || {};
    const solidsPx = tune.solidsPx || collision.rectsPx || [collision.rectPx];
    specs[b.id] = {
      id: b.id,
      scale: k,
      // World pixels, relative to the placed sprite's top-left:
      width: b.size[0] * k,
      height: b.size[1] * k,
      sortY: b.ySortLineY * k,
      solids: solidsPx.map((rect) => boxFromRect(rect, k)),
      door: b.doorRect && boxFromRect(b.doorRect, k),
      smokeFrom: b.smokeFrom && { x: b.smokeFrom[0] * k, y: b.smokeFrom[1] * k },
      clockAt: b.clockAt && { x: b.clockAt[0] * k, y: b.clockAt[1] * k },
      backSortY: tune.backSortY === undefined ? undefined : tune.backSortY * k,
      // Image pixels (these are crops of the texture itself):
      frontPx: tune.frontPx,
    };
  });
  return specs;
}

// The buildings of a map (its BUILDINGS list), each with its spec and the world position of
// its sprite's top-left corner, by id. A building stands with its bottom-center on the
// bottom-center of its anchor tile.
export function placeBuildings(map, list) {
  const specs = buildingSpecs(list);
  const placed = {};
  map.BUILDINGS.forEach(({ id, anchorTile: [col, row] }) => {
    const spec = specs[id];
    if (!spec) throw new Error(`There is no art for a building called '${id}'`);
    placed[id] = {
      ...spec,
      left: Math.round((col + 0.5) * TILE - spec.width / 2),
      top: (row + 1) * TILE - spec.height,
    };
  });
  return placed;
}
