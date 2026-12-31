// New HUD pieces cut out of the pack's time and weather board, so that every panel matches
// it: its log frame and woven band make a board of any size, and its wooden clock tag makes
// buttons and labels.

import { HUD_TEX } from './TimePanel.js';

// Where things are in time_weather_panel.png (180x64).
const SRC = {
  width: 180,
  top: { y: 0, h: 14 }, // frame, woven band and its lower edge
  body: { y: 14, h: 24 }, // plain cream rows; 24 keeps the side logs' 6-row pattern in step
  bottom: { y: 54, h: 10 }, // two cream rows, then the bottom log
  right: { x: 170, w: 10 }, // the right-hand end: log, corner and the band's last stitches
  band: 12, // the woven pattern repeats every 12 columns
  tag: { x: 115, y: 43, w: 59, h: 14 }, // the clock tag with its right/bottom shadow
  clean: { x: 50 }, // where to copy tag-free pixels from, to paint the tag out of the board
};

// Rows of a board taken up by its frame, above and below the body.
export const BOARD_TOP = SRC.top.h;
export const BOARD_BOTTOM = SRC.bottom.h;
export const TAG = { w: SRC.tag.w, h: SRC.tag.h };

const boardImage = (scene) => scene.textures.get(HUD_TEX.panel).getSourceImage();

// The nearest width, at least `min`, at which the woven band's pattern meets the frame the
// way it does on the original.
export function boardWidth(min) {
  return SRC.width + Math.ceil((min - SRC.width) / SRC.band) * SRC.band;
}

// Make a blank board as texture `key`: `width` pixels wide, with `bodyRows` rows of cream
// between the top and bottom of its frame.
export function makeBoard(scene, key, width, bodyRows) {
  if (scene.textures.exists(key)) return;
  const { top, body, bottom, right, tag, clean } = SRC;

  // The board with its clock tag painted over by the same rows from further left.
  const blank = document.createElement('canvas');
  blank.width = SRC.width;
  blank.height = bottom.y + bottom.h;
  const bctx = blank.getContext('2d');
  bctx.drawImage(boardImage(scene), 0, 0);
  bctx.drawImage(boardImage(scene), clean.x, tag.y, tag.w, tag.h, tag.x, tag.y, tag.w, tag.h);

  const canvas = scene.textures.createCanvas(key, width, top.h + bodyRows + bottom.h);
  const ctx = canvas.getContext();
  const inner = width - right.w; // everything left of the right-hand end
  const period = Math.floor(right.x / SRC.band - 1) * SRC.band;
  const copyRows = (srcY, rows, y) => {
    ctx.drawImage(blank, 0, srcY, Math.min(inner, right.x), rows, 0, y, Math.min(inner, right.x), rows);
    // A board wider than the original repeats its middle, a whole number of patterns on.
    for (let x = right.x; x < inner; x += period) {
      const w = Math.min(period, inner - x);
      ctx.drawImage(blank, right.x - period, srcY, w, rows, x, y, w, rows);
    }
    ctx.drawImage(blank, right.x, srcY, right.w, rows, inner, y, right.w, rows);
  };
  copyRows(top.y, top.h, 0);
  for (let done = 0; done < bodyRows; done += body.h) {
    copyRows(body.y, Math.min(body.h, bodyRows - done), top.h + done);
  }
  copyRows(bottom.y, bottom.h, top.h + bodyRows);
  canvas.refresh();
}

// Make a wooden tag as texture `key`, `width` pixels wide (its middle is plain wood, so it
// stretches cleanly). It comes with the shadow it casts on the board to its right and
// below; `loose` leaves that off, for a tag that isn't lying on a board.
export function makeTag(scene, key, { width = SRC.tag.w, loose = false } = {}) {
  if (scene.textures.exists(key)) return;
  const { tag } = SRC;
  const cap = 8; // an end of the tag, with its corner and nail
  const board = boardImage(scene);
  const canvas = scene.textures.createCanvas(key, width, tag.h);
  const ctx = canvas.getContext();
  ctx.drawImage(board, tag.x, tag.y, cap, tag.h, 0, 0, cap, tag.h);
  for (let x = cap; x < width - cap; x++) ctx.drawImage(board, tag.x + cap, tag.y, 1, tag.h, x, 0, 1, tag.h);
  ctx.drawImage(board, tag.x + tag.w - cap, tag.y, cap, tag.h, width - cap, 0, cap, tag.h);

  // Drop the pixels of board that show behind the tag: two past the ends of its shadow or,
  // without the shadow, one at each of its own corners.
  const right = width - 1;
  const bottom = tag.h - 1;
  if (loose) {
    ctx.clearRect(right, 0, 1, tag.h);
    ctx.clearRect(0, bottom, width, 1);
    [[0, 0], [right - 1, 0], [0, bottom - 1], [right - 1, bottom - 1]].forEach(([x, y]) => ctx.clearRect(x, y, 1, 1));
  } else {
    ctx.clearRect(right, 0, 1, 1);
    ctx.clearRect(0, bottom, 1, 1);
  }
  canvas.refresh();
}
