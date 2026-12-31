// Naming for the town's art (assets/town.json): texture keys. Its buildings are keyed by
// their ids, like the ones in manifest.json. What each picture holds is described in
// that file.

export const TOWN_TEX = {
  ground: (id) => `town:ground:${id}`, // 'grass', a soft-edged ground, 'wall', 'wallSide' or 'stairs'
  decor: (id) => `town:decor:${id}`,
  fence: (kind) => `town:fence:${kind}`,
  effect: (id) => `town:effect:${id}`, // 'smoke', 'glint' or 'butterflies'
  clockHands: 'town:clockHands',
};
