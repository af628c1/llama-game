// The picture of something the rancher can hold, buy or sell: a tool, a pouch of seeds or a
// bale of hay (24px), or a picked crop or a fleece (16px); or the face of an alpaca (24px).

import { alpacaSheet, fleeceTexture, kindOf } from '../world/alpacaArt.js';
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
  if (hay) return [add(FARM_TEX.icon('hay_bale'))];
  if (alpaca) {
    const { faces, rows, columns } = scene.cache.json.get('alpacas').sheets;
    const [left, top] = faces[alpaca.isCria ? 'cria' : 'grown'];
    const above = Math.max(0, -top); // how much of the picture is over its ears, where the sheet ends
    const image = add(alpacaSheet(scene, 'indoors', alpaca.color.colorKey, kindOf(alpaca)), -left, -top);
    return [image.setFrame(rows.indexOf('down') * columns.length).setCrop(left, top + above, BIG, BIG - above)];
  }
  if (tool) return [add(FARM_TEX.icon(tool))];
  const pouch = add(FARM_TEX.icon('seed_pouch'));
  return [pouch, add(FARM_TEX.produce(seeds), ...scene.cache.json.get('farm').icons.produceOnPouch)];
}
