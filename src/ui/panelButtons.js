// What the buttons on a ChoicePanel page look like. The kinds there are:
//
//   { label }                       a small wooden button with a word or two on it
//   { card: { caption, lines } }    a wide one with one or two lines of text on it and a
//                                   small caption above (a save slot)
//   { goods: { item, name, count, about, price, hearts, isLong } }
//                                   a row in a shop or a list: an item (see ui/itemIcon.js) in
//                                   a slot and its name, and then whatever there is to say of
//                                   how many the rancher has, a small line about it, its price,
//                                   and how happy it is, in hearts. The price is in the middle
//                                   at the end, or next to the name with `isLong`, if the small
//                                   line needs all the room there is
//   { sign: { name, about } }       a wide one that stands on the world instead of on a panel,
//                                   with a small line under the name (optional): the title
//                                   screen's
//   { look: id }                    a rancher to choose: their portrait over the rancher
//                                   themself, who smiles and sets off when in focus. The ones
//                                   on a page stand next to each other
//   { tryOn: poncho }               the same picture of the player's own rancher in a poncho (an
//                                   id of PONCHOS), to be looked at, not picked
//
// drawButton() draws whichever kind it is given.

import { ALPACA_TEX } from '../world/alpacaArt.js';
import { RANCHER_TEX, chosenRancher, outfitOf } from '../world/rancherArt.js';
import { TITLE_TEX } from '../world/titleArt.js';
import RancherSprite from '../entities/RancherSprite.js';
import { INK, TAG, frameTexture, goodsTexture, tagTexture } from './boardArt.js';
import { ShadowText, fitText, textWidth } from './pixelText.js';
import { HUD_TEX } from './TimePanel.js';
import { addItemIcon } from './itemIcon.js';

const FONT = 'kantu';
const SMALL_FONT = 'kantu_small';
export const ON_PANEL = { color: INK, shadow: '#d6bb8c' };
export const ON_WOOD = { color: '#fbf0d8', shadow: '#3d2412' };
const FAINT_ON_WOOD = { color: '#dcb988', shadow: '#3d2412' };
const ON_GREY = { color: '#cfc6bb', shadow: '#5d534a' };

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
  textRight: 4,
  count: { gap: 6, drop: 2 }, // after the name, and lower, so that both stand on one line
  coin: { w: 9, right: 6, gap: 3, drop: 3 },
  hearts: { of: 5, step: 10, right: 6, h: 8 },
};

const SIGN = { low: { nameTop: 2 }, tall: { nameTop: 1, aboutTop: 13 } };

const LOOK = {
  w: 76,
  gap: 6, // between one and the next
  top: 7,
  frame: 2, // of wood, around the portrait and the meadow under it
  between: 3,
  bottom: 8,
  feet: 4, // from the meadow's lower edge
  blink: { everyMs: 3600, forMs: 140 },
};

const DISABLED_ALPHA = 0.45;

// The width small buttons need so that all of `labels` fit: at least the clock tag's.
export const labelWidth = (scene, labels) => Math.max(
  TAG.w,
  ...labels.map((label) => textWidth(scene, FONT, label) + LABEL_ROOM),
);

// An image with its top-left corner at (x, top).
function addImage(scene, parent, texture, x, top) {
  const image = scene.add.image(x, top, texture).setOrigin(0, 0);
  parent.add(image);
  return image;
}

// How much room there is for the small line in a row of goods, on a page `pageW` wide: all there
// is, as with `isLong`.
export const aboutRoom = (pageW) => pageW - 2 * GOODS.side - GOODS.twoLines.h - GOODS.textLeft - GOODS.textRight;

// A line of text centered on wood that is w wide at x, exactly as the clock sits in its tag
// on the board.
function centeredLine(scene, parent, font, str, x, w, top, ink = ON_WOOD) {
  const fitted = fitText(scene, font, str, w - LABEL_ROOM);
  return new ShadowText(scene, parent, font).setCentered(fitted, [x + 1, x + w - 3], top, ink.color, ink.shadow);
}

function drawLabel(scene, parent, { label }, { pageW, top, labelW: w }) {
  const x = Math.floor((pageW - w) / 2);
  const wood = addImage(scene, parent, tagTexture(scene, w, TAG.h), x, top);
  return { wood, parts: [centeredLine(scene, parent, FONT, label, x, w, top - 1)], x, top, w, h: TAG.h };
}

function drawCard(scene, parent, { card: { caption, lines } }, { pageW, top: captionTop }) {
  const { w, h, captionH, oneLineTop, twoLineTops } = CARD;
  const x = Math.floor((pageW - w) / 2);
  const top = captionTop + captionH;
  const parts = [new ShadowText(scene, parent, SMALL_FONT).set(caption, x + 1, captionTop, ON_PANEL.color, ON_PANEL.shadow)];
  const wood = addImage(scene, parent, tagTexture(scene, w, h), x, top);
  if (lines.length === 1) {
    parts.push(centeredLine(scene, parent, FONT, lines[0], x, w, top + oneLineTop));
  } else {
    parts.push(centeredLine(scene, parent, FONT, lines[0], x, w, top + twoLineTops[0]));
    parts.push(centeredLine(scene, parent, SMALL_FONT, lines[1], x, w, top + twoLineTops[1]));
  }
  return { wood, parts, x, top, w, h };
}

function drawGoods(scene, parent, { goods: { item, name, count, about, price, hearts, isLong } }, { pageW, top }) {
  const { h, nameTop, aboutTop } = about ? GOODS.twoLines : GOODS.oneLine;
  const { side, textLeft, coin } = GOODS;
  const w = pageW - 2 * side;
  const x = side;
  const wood = addImage(scene, parent, goodsTexture(scene, w, h), x, top);

  const parts = addItemIcon(scene, parent, item, x + 1, top + 1, h - 3);
  const write = (font) => new ShadowText(scene, parent, font);
  const textX = x + h + textLeft; // the slot is as wide as the row is high
  parts.push(write(FONT).set(name, textX, top + nameTop, ON_WOOD.color, ON_WOOD.shadow));
  if (count > 0) {
    const countX = textX + textWidth(scene, FONT, name) + GOODS.count.gap;
    parts.push(write(SMALL_FONT)
      .set(`you have ${count}`, countX, top + nameTop + GOODS.count.drop, FAINT_ON_WOOD.color, FAINT_ON_WOOD.shadow));
  }
  if (about) parts.push(write(SMALL_FONT).set(about, textX, top + aboutTop, ON_WOOD.color, ON_WOOD.shadow));

  if (price !== undefined) {
    const coinX = x + w - coin.right - coin.w;
    const priceTop = isLong ? top + nameTop : top + Math.floor((h - GOODS.oneLine.h) / 2) + GOODS.oneLine.nameTop;
    parts.push(addImage(scene, parent, HUD_TEX.coin, coinX, priceTop + coin.drop));
    parts.push(write(FONT).setRight(String(price), coinX - coin.gap, priceTop, ON_WOOD.color, ON_WOOD.shadow));
  }
  if (hearts !== undefined) parts.push(...drawHearts(scene, parent, hearts, x + w, top + nameTop));
  return { wood, parts, x, top, w, h };
}

// How happy one is, out of five hearts, on the line that starts at `lineTop` and up to `right`.
function drawHearts(scene, parent, hearts, right, lineTop) {
  const { of, step, right: gap, h } = GOODS.hearts;
  return Array.from({ length: of }, (_, i) => {
    const full = Math.min(1, Math.max(0, hearts - i)); // 0, 0.5 or 1
    const heart = addImage(scene, parent, ALPACA_TEX.hearts, right - gap - (of - i) * step, lineTop + Math.ceil(h / 2));
    return heart.setFrame(full * 2);
  });
}

// One that can't be picked is on weathered wood: it has the sky behind it, not a panel, so
// it can't just be made faint.
function drawSign(scene, parent, { sign: { name, about }, disabled }, { pageW, top, i }) {
  const height = about ? 'tall' : 'low';
  const { nameTop, aboutTop } = SIGN[height];
  const { frameSize: [w, h], grains } = scene.cache.json.get('title').planks[height];
  const x = Math.floor((pageW - w) / 2);
  const wood = addImage(scene, parent, TITLE_TEX.plank(height), x, top);
  wood.setFrame((i % grains) + (disabled ? grains : 0));
  const ink = disabled ? ON_GREY : ON_WOOD;
  centeredLine(scene, parent, FONT, name, x, w, top + nameTop, ink);
  if (about) centeredLine(scene, parent, SMALL_FONT, about, x, w, top + aboutTop, ink);
  return { wood, x, top, w, h };
}

function drawLook(scene, parent, { look, tryOn }, { pageW, top, inRow: [nth, of] }) {
  const { w, gap, frame, between, feet, blink } = LOOK;
  const { frameSize: [size], moods } = scene.cache.json.get('ranchers').portraits;
  const id = look || chosenRancher(scene);
  const outfit = tryOn ? outfitOf(scene, tryOn) : 0;
  const face = (mood) => outfit * Object.keys(moods).length + moods[mood];
  const { size: [, meadowH] } = scene.cache.json.get('title').backdrop; // as wide as the portrait
  const h = LOOK.top + size + between + meadowH + 4 * frame + LOOK.bottom;
  const x = Math.floor((pageW - of * w - (of - 1) * gap) / 2) + nth * (w + gap);
  const wood = addImage(scene, parent, tagTexture(scene, w, h), x, top);

  const left = x + Math.floor((w - 1 - size) / 2);
  const portraitTop = top + LOOK.top + frame;
  const portrait = addImage(scene, parent, RANCHER_TEX.portrait(id), left, portraitTop).setFrame(face('calm'));
  const meadowTop = portraitTop + size + 2 * frame + between;
  const meadow = addImage(scene, parent, TITLE_TEX.backdrop, left, meadowTop);
  const [footX, footY] = [left + size / 2, meadowTop + meadowH - feet];
  const shadow = scene.add.image(footX, footY + 2, RANCHER_TEX.shadow('indoors')).setOrigin(0.5, 1).setAlpha(0.25);
  const rancher = new RancherSprite(scene, footX, footY, id, 'indoors', outfit);
  parent.add([shadow, rancher.art]);
  const frames = [[size, portraitTop], [meadowH, meadowTop]].map(([height, y]) => (
    addImage(scene, parent, frameTexture(scene, size, height), left - frame, y - frame)
  ));
  const light = addImage(scene, parent, frameTexture(scene, w - 1, h - 1, 'lit'), x - 2, top - 2);

  let elapsed = 0;
  const update = (delta, inFocus) => {
    elapsed = (elapsed + delta) % blink.everyMs;
    const calm = elapsed > blink.everyMs - blink.forMs ? 'blink' : 'calm';
    const isLively = inFocus || Boolean(tryOn);
    portrait.setFrame(face(isLively ? 'happy' : calm));
    rancher.update(delta, { walking: isLively });
    light.setVisible(inFocus);
  };
  return { wood, parts: [portrait, meadow, rancher.art, ...frames], x, top, w, h, update, lit: true };
}

// Draw a button into the container `parent`, on a page `pageW` wide, with its upper edge
// (caption included) at `top`. It is the page's `i`th; `labelW` is how wide the small ones
// are, and `inRow` [which, of how many] for the ones that stand next to each other. Returns
//   wood            to click on
//   x, top, w, h    where the wood is
//   update          for a button that moves: call it every frame with (delta, inFocus)
//   lit             true if it shows by itself that it is in focus, with no arrow next to it
export function drawButton(scene, parent, button, place) {
  let draw = drawLabel;
  if (button.card) draw = drawCard;
  else if (button.goods) draw = drawGoods;
  else if (button.sign) draw = drawSign;
  else if (button.look || button.tryOn) draw = drawLook;
  const drawn = draw(scene, parent, button, place);
  if (button.disabled && drawn.parts && !button.tryOn) [drawn.wood, ...drawn.parts].forEach((part) => part.setAlpha(DISABLED_ALPHA));
  return drawn;
}
