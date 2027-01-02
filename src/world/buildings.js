// Turns the art's building entries (assets/manifest.json, and assets/town.json in the same
// form) into what a scene needs to place them: size, depth-sort line, and solid boxes.
// Those files speak in image pixels — rectangles are [x0, y0, x1, y1], corners inclusive,
// origin at the PNG's top-left — and buildingSpecs() converts them to world pixels, at the
// entry's `scale` or else at BUILDING_SCALE.

import { BUILDING_SCALE, TILE } from '../config.js';
import { boxFromRect } from './rects.js';

// Every building there is art for: the art pack's, and the town's (assets/town.json). If
// both have one, the pack's is used, so finished art takes the place of a stand-in.
export function buildingList(manifest, town) {
  const { list } = manifest.buildings;
  return [...list, ...town.buildings.list.filter((b) => !list.some(({ id }) => id === b.id))];
}

export function buildingSpecs(list) {
  const specs = {};
  list.forEach((b) => {
    const { collision, scale: k = BUILDING_SCALE } = b;
    const solidsPx = collision.rectsPx || [collision.rectPx];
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
      hides: b.hidesPx && boxFromRect(b.hidesPx, k), // the part the rancher can get lost behind
      // One that can be walked into is drawn twice: all of it as a backdrop, sorted at the foot
      // of its back wall, and these parts again in front of whoever is inside.
      backSortY: b.backSortY && b.backSortY * k,
      frontPx: b.frontPx, // (image pixels: they are crops of the texture itself)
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
