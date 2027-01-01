// Naming for the art of the ranchers the player can choose from (assets/ranchers.json).
// A rancher has a sheet for each size: 'outdoors' for the maps, 'indoors' for the rooms.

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
