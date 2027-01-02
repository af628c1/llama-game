// Which tiles of the ranch can't be farmed, as a set of 'col,row': those where there is a path,
// water or rock, or some of it from next door, those that something stands on or hides, and the
// pen. (Wild plants are in nobody's way: see Field.js.)

import { TILE } from '../config.js';
import { isOpenMeadow } from './ground/shapes.js';

const SLACK = 4; // how far something may reach into a tile (px) without being in the way

export function coveredTiles({ map: { ROWS, COLS, PEN }, shapes, buildings, decor, fences }) {
  const covered = new Set();
  const cover = ({ x, y, w, h }, slack = SLACK) => {
    for (let row = Math.floor((y + slack) / TILE); row * TILE < y + h - slack; row++) {
      for (let col = Math.floor((x + slack) / TILE); col * TILE < x + w - slack; col++) covered.add(`${col},${row}`);
    }
  };
  const hide = (box) => cover(box, TILE / 2); // only those that are behind it for the most part

  buildings.forEach(({ left, top, solids, hides }) => {
    const placed = (box) => ({ ...box, x: left + box.x, y: top + box.y });
    solids.forEach((box) => cover(placed(box)));
    if (hides) hide(placed(hides));
  });
  decor.filter(({ tile }) => !tile).forEach(({ spec: { flat, size: [w, h] }, left, top, solids, hides }) => {
    solids.forEach((box) => cover(box));
    if (flat) cover({ x: left, y: top, w, h });
    if (hides) hide(hides);
  });
  fences.forEach(({ solids }) => solids.forEach((box) => cover(box)));

  const { cols, rows } = PEN;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const isInPen = col >= cols[0] && col <= cols[1] && row >= rows[0] && row <= rows[1];
      if (isInPen || !isOpenMeadow(shapes, col, row)) covered.add(`${col},${row}`);
    }
  }
  return covered;
}
