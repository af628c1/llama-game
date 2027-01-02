// The picture of something the rancher can hold, buy or sell: a tool, a pouch of seeds, a bale
// of hay, a meal, a poncho or a bouquet (24px), or a picked crop or a fleece (16px); or the face
// of an alpaca (24px), or what the time board shows for a festival or a birthday.

import { TOOL_LEVELS } from '../config.js';
import { alpacaSheet, fleeceTexture, kindOf } from '../world/alpacaArt.js';
import { FARM_TEX } from '../world/farmArt.js';
import { HUD_TEX } from './TimePanel.js';

const BIG = 24;
const SMALL = 16;
const EVENT_SCALE = 2; // the time board's icons are tiny

// Draw { tool, level } (which of TOOL_LEVELS, if it isn't the first), { seeds }, { crop },
// { wool: <the colorKey of its coat> }, { hay: true }, { meal }, { poncho }, { bouquet: true },
// { event: <its type> } or { alpaca: <what lookAt() in state/alpacas.js says of it> } into
// `parent` with its top-left corner at (x, y). Seeds come in a pouch with their crop on the
// front. A small one goes in the middle of a slot with `room` pixels inside. Returns the images
// it is made of.
export function addItemIcon(scene, parent, item, x, y, room = SMALL) {
  const { tool, level = 0, seeds, crop, wool, hay, meal, poncho, bouquet, event, alpaca } = item;
  const add = (tex, dx = 0, dy = 0) => {
    const image = scene.add.image(x + dx, y + dy, tex).setOrigin(0, 0);
    parent.add(image);
    return image;
  };
  const middle = Math.floor((room - SMALL) / 2);
  if (crop) return [add(FARM_TEX.produce(crop), middle, middle)];
  if (wool) return [add(fleeceTexture(scene, wool), middle, middle)];
  if (hay) return [add(FARM_TEX.icon('hay_bale'))];
  if (meal) return [add(FARM_TEX.icon(meal))];
  if (poncho) return [add(FARM_TEX.icon(`poncho_${poncho}`))];
  if (bouquet) return [add(FARM_TEX.icon('bouquet'))];
  if (event) {
    const image = add(HUD_TEX.event(event)).setScale(EVENT_SCALE);
    return [image.setPosition(x + Math.floor((BIG - image.displayWidth) / 2), y + Math.floor((BIG - image.displayHeight) / 2))];
  }
  if (alpaca) {
    const { faces, rows, columns } = scene.cache.json.get('alpacas').sheets;
    const [left, top] = faces[alpaca.isCria ? 'cria' : 'grown'];
    const above = Math.max(0, -top); // how much of the picture is over its ears, where the sheet ends
    const image = add(alpacaSheet(scene, 'indoors', alpaca.color.colorKey, kindOf(alpaca)), -left, -top);
    return [image.setFrame(rows.indexOf('down') * columns.length).setCrop(left, top + above, BIG, BIG - above)];
  }
  if (tool) return [add(FARM_TEX.icon(level > 0 ? `${tool}_${TOOL_LEVELS[level].id}` : tool))];
  const pouch = add(FARM_TEX.icon('seed_pouch'));
  return [pouch, add(FARM_TEX.produce(seeds), ...scene.cache.json.get('farm').icons.produceOnPouch)];
}
