// Naming for the art of the ranchers the player can choose from (assets/ranchers.json).
// A rancher has a sheet for each size: 'outdoors' for the maps, 'indoors' for the rooms. In each,
// and in their portrait, there is a part for every outfit: their own clothes, then the ponchos.

export const RANCHER_TEX = {
  sheet: (id, size) => `rancher:${id}:${size}`,
  portrait: (id) => `rancher:${id}:portrait`,
  shadow: (size) => `rancher:shadow:${size}`,
};

// The ranchers there are, by id.
export const ranchers = (scene) => Object.keys(scene.cache.json.get('ranchers').ranchers);

// Which of them the player is. The first, if the game doesn't say, or names one that this
// version doesn't have.
export function chosenRancher(scene) {
  const { look } = scene.registry.get('state').player;
  const ids = ranchers(scene);
  return ids.includes(look) ? look : ids[0];
}

// Which outfit a poncho is (an id of PONCHOS in config.js): 0, their own clothes, for null.
export function outfitOf(scene, poncho) {
  return Math.max(0, scene.cache.json.get('ranchers').sheets.outfits.indexOf(poncho));
}

// What the player has on.
export const wornOutfit = (scene) => outfitOf(scene, scene.registry.get('state').player.poncho);
