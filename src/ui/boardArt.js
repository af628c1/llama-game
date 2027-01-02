// Pieces of the time and weather board, cut up and reused for the rest of the UI. The
// pack has no dialog or button art of its own yet, so: the board's log frame and woven
// band make a panel's frame, its cream rows and its woven pattern are repeated to make the
// panel as tall and as wide as it needs to be, and its wooden clock tag is stretched into
// buttons and labels of any size.
//
// Each function makes its texture the first time it is asked for and returns the key.

import { HUD_TEX } from './TimePanel.js';

// Where things are in time_weather_panel.png (180x64).
const SRC = {
  width: 180,
  top: { y: 0, h: 14 }, // frame, woven band and its lower edge
  body: { y: 14, h: 24 }, // plain cream rows; 24 keeps the side logs' 6-row pattern in step
  bottom: { y: 54, h: 10 }, // two cream rows, then the bottom log
  end: { x: 170, w: 10 }, // the right-hand end: log, corners and the band's last stitches
  pattern: 12, // the woven pattern repeats every 12 columns
  tag: { x: 115, y: 43, w: 59, h: 14 }, // the wooden clock tag with its right/bottom shadow
  clean: { x: 50 }, // where to copy tag-free pixels from, to paint the tag out of `bottom`
};

// The tag's edges, kept as they are when it is resized (the top corners have the nails,
// the right and bottom edges the shadow). The plain wood in between is what stretches.
const TAG_EDGE = { left: 4, right: 5, top: 4, bottom: 4 };

export const PANEL = { width: SRC.width, top: SRC.top.h, bottom: SRC.bottom.h };
export const TAG = { w: SRC.tag.w, h: SRC.tag.h };
export const ARROW = { w: 4, h: 7 };
export const LOOSE_ARROW = { w: 6, h: 11 };
export const INK = '#4a2e18';

const board = (scene) => scene.textures.get(HUD_TEX.panel).getSourceImage();

// How many cream rows a panel needs for its contents to end at `contentBottom` (in panel
// pixels) with a little room below. The side logs' grain repeats every 6 rows and only
// meets the bottom corners when the count is 4 more than a multiple of 6, as on the
// board itself, so the count is rounded up to the next one that is.
export function panelRowsFor(contentBottom) {
  const needed = Math.max(0, contentBottom + 5 - SRC.top.h);
  return needed + ((((4 - needed) % 6) + 6) % 6);
}

export const panelHeight = (bodyRows) => SRC.top.h + bodyRows + SRC.bottom.h;

// The nearest width, at least `min`, at which the woven band meets the right-hand end the
// way it does on the board itself: a whole number of patterns more or less.
export function panelWidthFor(min) {
  return SRC.width + Math.ceil((min - SRC.width) / SRC.pattern) * SRC.pattern;
}

// The board with its clock tag (and the tag's shadow) covered by the same rows taken from
// further left, where the board is plain.
function blankBoard(scene) {
  const { tag, clean } = SRC;
  const blank = document.createElement('canvas');
  blank.width = SRC.width;
  blank.height = SRC.bottom.y + SRC.bottom.h;
  const ctx = blank.getContext('2d');
  ctx.drawImage(board(scene), 0, 0);
  ctx.drawImage(board(scene), clean.x, tag.y, tag.w, tag.h, tag.x, tag.y, tag.w, tag.h);
  return blank;
}

// A panel: the board's frame around `bodyRows` rows of plain cream. `width` is the
// board's own, or another from panelWidthFor().
export function panelTexture(scene, bodyRows, width = SRC.width) {
  const key = `ui:panel:${width}x${bodyRows}`;
  if (scene.textures.exists(key)) return key;
  const { top, body, bottom, end, pattern } = SRC;
  const source = blankBoard(scene);

  const panel = scene.textures.createCanvas(key, width, panelHeight(bodyRows));
  const ctx = panel.getContext();
  const inner = width - end.w; // everything left of the right-hand end
  const repeat = (Math.floor(end.x / pattern) - 1) * pattern; // as much of the middle as repeats evenly
  const copyRows = (srcY, rows, destY) => {
    const copy = (srcX, w, destX) => ctx.drawImage(source, srcX, srcY, w, rows, destX, destY, w, rows);
    copy(0, Math.min(inner, end.x), 0);
    for (let x = end.x; x < inner; x += repeat) copy(end.x - repeat, Math.min(repeat, inner - x), x);
    copy(end.x, end.w, inner);
  };
  copyRows(top.y, top.h, 0);
  for (let done = 0; done < bodyRows; done += body.h) {
    copyRows(body.y, Math.min(body.h, bodyRows - done), top.h + done);
  }
  copyRows(bottom.y, bottom.h, top.h + bodyRows);
  panel.refresh();
  return key;
}

// Draw the wooden tag, resized to w x h (shadow included), at the canvas's top-left.
export function drawTag(scene, ctx, w, h) {
  const { tag } = SRC;
  const e = TAG_EDGE;
  // [from, size in the tag, to, size in the drawing] for the three columns and rows.
  const cols = [
    [0, e.left, 0, e.left],
    [e.left, tag.w - e.left - e.right, e.left, w - e.left - e.right],
    [tag.w - e.right, e.right, w - e.right, e.right],
  ];
  const rows = [
    [0, e.top, 0, e.top],
    [e.top, tag.h - e.top - e.bottom, e.top, h - e.top - e.bottom],
    [tag.h - e.bottom, e.bottom, h - e.bottom, e.bottom],
  ];
  const source = board(scene);
  ctx.imageSmoothingEnabled = false;
  rows.forEach(([sy, sh, dy, dh]) => {
    cols.forEach(([sx, sw, dx, dw]) => {
      ctx.drawImage(source, tag.x + sx, tag.y + sy, sw, sh, dx, dy, dw, dh);
    });
  });
  // Leave only the tag and its shadow: drop the two corner pixels of board behind it.
  ctx.clearRect(w - 1, 0, 1, 1);
  ctx.clearRect(0, h - 1, 1, 1);
}

// A wooden button, w x h pixels with its shadow.
export function tagTexture(scene, w = TAG.w, h = TAG.h) {
  const key = `ui:tag:${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, w, h);
  drawTag(scene, canvas.getContext(), w, h);
  canvas.refresh();
  return key;
}

// Draw the tag for something that stands on the world instead of on a panel: w x h pixels,
// without the shadow (it is the board's cream, darkened), and with the four corner pixels,
// cream where the tag's corners are rounded off, cleared.
export function drawLooseTag(scene, ctx, w, h) {
  drawTag(scene, ctx, w + 1, h + 1); // a pixel too big, which leaves the shadow off the edge
  [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].forEach(([x, y]) => ctx.clearRect(x, y, 1, 1));
}

export function looseTagTexture(scene, w, h) {
  const key = `ui:looseTag:${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, w, h);
  drawLooseTag(scene, canvas.getContext(), w, h);
  canvas.refresh();
  return key;
}

// Nested boxes on a canvas, from the outside in: one colour per ring, the last fills.
function rings(ctx, x, y, w, colors, h = w) {
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + i, y + i, w - 2 * i, h - 2 * i);
  });
}

const SLOT_COLORS = {
  plain: ['#c4a57a', '#dcc196', '#e6cfa6'], // sunken into the board
  held: ['#3d2412', '#e8b84a', '#fbf0d8'], // lit, with a border in yarn yellow
};

// A square slot for an item to lie in: 'plain', or 'held' for what is in hand.
export function slotTexture(scene, size, look = 'plain') {
  const key = `ui:slot:${look}:${size}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, size, size);
  rings(canvas.getContext(), 0, 0, size, SLOT_COLORS[look]);
  canvas.refresh();
  return key;
}

// A field to type in, w x h pixels, lit like the slot of what is in hand.
export function fieldTexture(scene, w, h) {
  const key = `ui:field:${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, w, h);
  rings(canvas.getContext(), 0, 0, w, SLOT_COLORS.held, h);
  canvas.refresh();
  return key;
}

// A row in a shop: a slot at the left end of a wooden button, w x h pixels in all, with the
// button's shadow. The slot is as high as the wood: h - 1.
export function goodsTexture(scene, w, h) {
  const key = `ui:goods:${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const wood = document.createElement('canvas');
  [wood.width, wood.height] = [w - h, h];
  drawTag(scene, wood.getContext('2d'), w - h, h);
  const canvas = scene.textures.createCanvas(key, w, h);
  const ctx = canvas.getContext();
  rings(ctx, 0, 0, h - 1, ['#3d2412', '#dcc196', '#e6cfa6']);
  ctx.drawImage(wood, h, 0);
  canvas.refresh();
  return key;
}

// A frame for something w x h pixels inside, 2 pixels all around: 'wood' for a picture, or
// 'lit' for what is in focus.
const FRAME_COLORS = { wood: ['#3d2412', '#b98a52'], lit: ['#7a4d28', '#e8b84a'] };

export function frameTexture(scene, w, h = w, look = 'wood') {
  const key = `ui:frame:${look}:${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, w + 4, h + 4);
  const ctx = canvas.getContext();
  rings(ctx, 0, 0, w + 4, FRAME_COLORS[look], h + 4);
  ctx.clearRect(2, 2, w, h);
  canvas.refresh();
  return key;
}

// A triangle that points to the right, its left edge at (left, top) and h pixels high.
function triangle(ctx, color, left, top, h) {
  ctx.fillStyle = color;
  for (let x = 0; 2 * x < h; x++) ctx.fillRect(left + x, top + x, 1, h - 2 * x);
}

// A small arrow that points at the focused button.
export function arrowTexture(scene) {
  const key = 'ui:arrow';
  if (scene.textures.exists(key)) return key;
  const arrow = scene.textures.createCanvas(key, ARROW.w, ARROW.h);
  triangle(arrow.getContext(), INK, 0, 0, ARROW.h);
  arrow.refresh();
  return key;
}

// The same for a button that stands on the world instead of on a panel: light, with a dark
// edge.
export function looseArrowTexture(scene) {
  const key = 'ui:looseArrow';
  if (scene.textures.exists(key)) return key;
  const arrow = scene.textures.createCanvas(key, LOOSE_ARROW.w, LOOSE_ARROW.h);
  triangle(arrow.getContext(), '#3d2412', 0, 0, LOOSE_ARROW.h);
  triangle(arrow.getContext(), '#fbf0d8', 1, 2, ARROW.h);
  arrow.refresh();
  return key;
}
