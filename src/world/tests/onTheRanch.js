// The ranch put together the way its scene does it, for the tests: what stands where, everything
// that blocks the way, and a rancher to walk around in it.

import { readFileSync } from 'node:fs';

import * as ranchMap from '../ranchMap.js';
import { buildingList, placeBuildings } from '../buildings.js';
import { decorArt, decorPieces, fencePieces } from '../decor.js';
import { coveredTiles } from '../farmland.js';
import { groundSolids, shapesOf } from '../ground/shapes.js';
import { WALKERS, walkFrom } from './walking.js';

const root = new URL('../../../', import.meta.url);
export const read = (file) => readFileSync(new URL(file, root));
export const readJson = (file) => JSON.parse(read(file));

export const manifest = readJson('assets/manifest.json');
export const ranch = readJson('assets/ranch.json');
export const town = readJson('assets/town.json');

const art = decorArt(...ranchMap.ART.map((key) => readJson(`assets/${key}.json`)));
export const shapes = shapesOf(ranchMap);
export const buildings = placeBuildings(ranchMap, buildingList(manifest, town));
export const decor = decorPieces(ranchMap, art);
export const fences = fencePieces(ranchMap, art);
export const covered = coveredTiles({
  map: ranchMap, shapes, buildings: Object.values(buildings), decor, fences,
});

export const solids = [
  ...groundSolids(shapes, decor.flatMap(({ crossings }) => crossings)),
  ...Object.values(buildings).flatMap(({ left, top, solids: boxes }) => (
    boxes.map((box) => ({ ...box, x: left + box.x, y: top + box.y })))),
  ...[...decor, ...fences].flatMap((piece) => piece.solids),
];

export const walker = WALKERS[ranchMap.BODY_SIZE];

// Walk from somewhere, in px: see walking.js.
export const walk = (from, alsoSolid = []) => walkFrom(from, {
  width: ranchMap.WORLD_WIDTH, height: ranchMap.WORLD_HEIGHT, solids: [...solids, ...alsoSolid], ...walker,
});
