// The picture of something the rancher can hold, buy or sell: a tool, a pouch of seeds or a
// bale of hay (24px), or a picked crop or a fleece (16px); or of an alpaca (24px).

import { ALPACA_TEX, alpacaSheet, fleeceTexture, kindOf } from '../world/alpacaArt.js';
import { FARM_TEX } from '../world/farmArt.js';

const BIG = 24;
const SMALL = 16;

// Draw { tool }, { seeds }, { crop }, { wool: <the colorKey of its coat> }, { hay: true } or
// { alpaca: <what lookAt() in state/alpacas.js says of it> } into `parent` with its top-left
// corner at (x, y). Seeds come in a pouch with their crop on the front. A small one goes in the
// middle of a slot with `room` pixels inside. Returns the images it is made of.
export function addItemIcon(scene, parent, { tool, seeds, crop, wool, hay, alpaca }, x, y, room = SMALL) {
  const add = (tex, dx = 0, dy = 0) => {
    const image = scene.add.image(x + dx, y + dy, tex).setOrigin(0, 0);
    parent.add(image);
    return image;
  };
  const middle = Math.floor((room - SMALL) / 2);
  if (crop) return [add(FARM_TEX.produce(crop), middle, middle)];
  if (wool) return [add(fleeceTexture(scene, wool), middle, middle)];
  if (hay) return [add(ALPACA_TEX.hay, -1, 4)];
  if (alpaca) {
    // As it stands in the pen, looking at the player: what of its frame has it in it.
    const { sizes: { outdoors: { frameSize: [w, h], height } }, rows, columns } = scene.cache.json.get('alpacas').sheets;
    const [left, top] = [Math.floor((w - BIG) / 2), h - height];
    const image = add(alpacaSheet(scene, 'outdoors', alpaca.color.colorKey, kindOf(alpaca)), -left, -top);
    return [image.setFrame(rows.indexOf('down') * columns.length).setCrop(left, top, BIG, BIG)];
  }
  if (tool) return [add(FARM_TEX.icon(tool))];
  const pouch = add(FARM_TEX.icon('seed_pouch'));
  return [pouch, add(FARM_TEX.produce(seeds), ...scene.cache.json.get('farm').icons.produceOnPouch)];
}
