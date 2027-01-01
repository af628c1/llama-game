// What the buttons on a ChoicePanel page look like. There are three kinds:
//
//   { label }                       a small wooden button with a word or two on it
//   { card: { caption, lines } }    a wide one with one or two lines of text on it and a
//                                   small caption above (a save slot)
//   { goods: { item, name, count, about, price } }
//                                   a row in a shop: an item (see ui/itemIcon.js) in a slot,
//                                   its name, how many the rancher has, a small line about it
//                                   (optional), and its price
//
// drawButton() draws whichever kind it is given.

import { INK, TAG, goodsTexture, tagTexture } from './boardArt.js';
import { ShadowText, fitText, textWidth } from './pixelText.js';
import { HUD_TEX } from './TimePanel.js';
import { addItemIcon } from './itemIcon.js';

const FONT = 'kantu';
const SMALL_FONT = 'kantu_small';
export const ON_PANEL = { color: INK, shadow: '#d6bb8c' };
const ON_WOOD = { color: '#fbf0d8', shadow: '#3d2412' };
const FAINT_ON_WOOD = { color: '#dcb988', shadow: '#3d2412' };

const LABEL_ROOM = 9; // how much wider a button is than the widest text that fits on it

const CARD = {
  w: 150,
  h: 27,
  captionH: 11,
  oneLineTop: 6, // where its text goes, from the card's top: a single line...
  twoLineTops: [1, 12], // ...or a line in each font
};

const GOODS = {
  side: 17, // from the page's edges
  oneLine: { h: 19, nameTop: 2 },
  twoLines: { h: 27, nameTop: 1, aboutTop: 12 },
  textLeft: 6,
  count: { gap: 6, drop: 2 }, // after the name, and lower, so that both stand on one line
  coin: { w: 9, right: 6, gap: 3 },
};

// The width small buttons need so that all of `labels` fit: at least the clock tag's.
export const labelWidth = (scene, labels) => Math.max(
  TAG.w,
  ...labels.map((label) => textWidth(scene, FONT, label) + LABEL_ROOM),
);

function addWood(scene, parent, texture, x, top) {
  const image = scene.add.image(x, top, texture).setOrigin(0, 0);
  parent.add(image);
  return image;
}

// A line of text centered on wood that is w wide at x, exactly as the clock sits in its tag
// on the board.
function centeredLine(scene, parent, font, str, x, w, top) {
  const fitted = fitText(scene, font, str, w - LABEL_ROOM);
  return new ShadowText(scene, parent, font)
    .setCentered(fitted, [x + 1, x + w - 3], top, ON_WOOD.color, ON_WOOD.shadow);
}

function drawLabel(scene, parent, { label }, { pageW, top, labelW: w }) {
  const x = Math.floor((pageW - w) / 2);
  const wood = addWood(scene, parent, tagTexture(scene, w, TAG.h), x, top);
  return { wood, parts: [centeredLine(scene, parent, FONT, label, x, w, top - 1)], x, top, w, h: TAG.h };
}

function drawCard(scene, parent, { card: { caption, lines } }, { pageW, top: captionTop }) {
  const { w, h, captionH, oneLineTop, twoLineTops } = CARD;
  const x = Math.floor((pageW - w) / 2);
  const top = captionTop + captionH;
  const parts = [new ShadowText(scene, parent, SMALL_FONT).set(caption, x + 1, captionTop, ON_PANEL.color, ON_PANEL.shadow)];
  const wood = addWood(scene, parent, tagTexture(scene, w, h), x, top);
  if (lines.length === 1) {
    parts.push(centeredLine(scene, parent, FONT, lines[0], x, w, top + oneLineTop));
  } else {
    parts.push(centeredLine(scene, parent, FONT, lines[0], x, w, top + twoLineTops[0]));
    parts.push(centeredLine(scene, parent, SMALL_FONT, lines[1], x, w, top + twoLineTops[1]));
  }
  return { wood, parts, x, top, w, h };
}

function drawGoods(scene, parent, { goods: { item, name, count, about, price } }, { pageW, top }) {
  const { h, nameTop, aboutTop } = about ? GOODS.twoLines : GOODS.oneLine;
  const { side, textLeft, coin } = GOODS;
  const w = pageW - 2 * side;
  const x = side;
  const wood = addWood(scene, parent, goodsTexture(scene, w, h), x, top);

  const parts = addItemIcon(scene, parent, item, x + 1, top + 1);
  const write = (font) => new ShadowText(scene, parent, font);
  const textX = x + h + textLeft; // the slot is as wide as the row is high
  parts.push(write(FONT).set(name, textX, top + nameTop, ON_WOOD.color, ON_WOOD.shadow));
  if (count > 0) {
    const countX = textX + textWidth(scene, FONT, name) + GOODS.count.gap;
    parts.push(write(SMALL_FONT)
      .set(`you have ${count}`, countX, top + nameTop + GOODS.count.drop, FAINT_ON_WOOD.color, FAINT_ON_WOOD.shadow));
  }
  if (about) parts.push(write(SMALL_FONT).set(about, textX, top + aboutTop, ON_WOOD.color, ON_WOOD.shadow));

  const coinX = x + w - coin.right - coin.w;
  const priceTop = top + Math.floor((h - GOODS.oneLine.h) / 2) + GOODS.oneLine.nameTop;
  parts.push(addWood(scene, parent, HUD_TEX.coin, coinX, top + Math.floor((h - 1 - coin.w) / 2)));
  parts.push(write(FONT).setRight(String(price), coinX - coin.gap, priceTop, ON_WOOD.color, ON_WOOD.shadow));
  return { wood, parts, x, top, w, h };
}

// Draw a button into the container `parent`, on a page `pageW` wide, with its upper edge
// (caption included) at `top`; `labelW` is how wide the small ones are. Returns the `wood`
// to click on, the `parts` that lie on it, and where the wood is: { x, top, w, h }.
export function drawButton(scene, parent, button, { pageW, top, labelW }) {
  let draw = drawLabel;
  if (button.card) draw = drawCard;
  else if (button.goods) draw = drawGoods;
  return draw(scene, parent, button, { pageW, top, labelW });
}
