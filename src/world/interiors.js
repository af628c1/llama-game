// Naming for interior data, and reading it. Each interior (see INTERIORS in config.js) is
// described by a JSON spec; its room and object textures are keyed under its id so that two
// interiors can both have, say, a 'bed'.

import { boxFromRect } from './rects.js';

export const interiorKey = (id) => `interior:${id}`; // the spec, in the JSON cache
export const interiorTex = (id, part) => `interior:${id}:${part}`; // 'room' or an object id

// An object that looks different by state (a trough that is empty or full) has one image
// per state.
export const interiorStateTex = (id, objectId, state) => interiorTex(id, `${objectId}:${state}`);

// Everything solid in a room, as boxes: what its objects block, and the spec's `collision`
// block, where each entry is one rect or a list of them (plus notes).
export function roomSolids({ objects, collision }) {
  const entries = [...objects.map((o) => o.collision), ...Object.values(collision)].filter(Array.isArray);
  return entries
    .flatMap((entry) => (Array.isArray(entry[0]) ? entry : [entry]))
    .map((rect) => boxFromRect(rect));
}
