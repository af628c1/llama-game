// Naming for the farm's art (assets/farm.json): texture keys, and which frame of a sheet
// shows what. How the sheets are laid out is described in that file.

import { CROPS } from '../config.js';

export const FARM_TEX = {
  soil: 'farm:soil',
  cursor: 'farm:cursor',
  crop: (id) => `farm:crop:${id}`,
  produce: (id) => `farm:produce:${id}`,
  icon: (id) => `farm:icon:${id}`, // 'hoe', 'hay_bale', 'seed_pouch'...: see farm.json
};

const SOIL_COLUMNS = 16;

// `joins` says which of a tile's neighbours are tilled too.
export function soilFrame({ up, right, down, left }, wet) {
  return (wet ? SOIL_COLUMNS : 0) + (up ? 1 : 0) + (right ? 2 : 0) + (down ? 4 : 0) + (left ? 8 : 0);
}

// How many looks a crop has: one per growing phase, then ripe.
export const cropColumns = (id) => CROPS[id].phases.length + 1;

// `look` is 'healthy', 'thirsty' or 'dead'.
export function cropFrame(id, phase, look) {
  return ['healthy', 'thirsty', 'dead'].indexOf(look) * cropColumns(id) + phase;
}
