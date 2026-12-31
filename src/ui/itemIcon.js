// The picture of something the rancher can hold, buy or sell: a tool or a pouch of seeds
// (24px), or a picked crop (16px).

import { FARM_TEX } from '../world/farmArt.js';

// Draw { tool }, { seeds } or { crop } into `parent` with its top-left corner at (x, y).
// Seeds come in a pouch with their crop on the front. Returns the images it is made of.
export function addItemIcon(scene, parent, { tool, seeds, crop }, x, y) {
  const add = (tex, dx = 0, dy = 0) => {
    const image = scene.add.image(x + dx, y + dy, tex).setOrigin(0, 0);
    parent.add(image);
    return image;
  };
  if (crop) return [add(FARM_TEX.produce(crop))];
  if (tool) return [add(FARM_TEX.icon(tool))];
  const pouch = add(FARM_TEX.icon('seed_pouch'));
  return [pouch, add(FARM_TEX.produce(seeds), ...scene.cache.json.get('farm').icons.produceOnPouch)];
}
