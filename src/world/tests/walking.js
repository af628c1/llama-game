// Walking for real, for the tests: where the rancher's own hitbox can get to among solid
// boxes, and how long it takes them.

import { INTERIOR_CHARACTER, PLAYER_SPEED } from '../../config.js';

const STEP = 4; // px between the spots tried

// The rancher's feet (entities/Player.js) and speed, outdoors and in a room.
export const OUTDOORS = { feet: { w: 8, h: 4 }, speed: PLAYER_SPEED };
export const INDOORS = {
  feet: { w: 8 * INTERIOR_CHARACTER.scale, h: 4 * INTERIOR_CHARACTER.scale },
  speed: PLAYER_SPEED * INTERIOR_CHARACTER.speedScale,
};

// Walk everywhere there is a way to from (x, y), where the feet stand, in a place of the
// given size with these `solids` ({ x, y, w, h } boxes). Returns
//   seconds([x, y])   how long it takes to get there, or undefined if there is no way
//   touches(box)      whether the feet can get to overlap a box
export function walkFrom([x, y], { width, height, solids, feet, speed }) {
  const across = Math.ceil(width / STEP);
  const down = Math.ceil(height / STEP);
  const spot = (sx, sy) => Math.round(sy / STEP) * across + Math.round(sx / STEP);

  // Run `fn` for every spot at which the feet overlap a box.
  const eachSpotOn = (box, fn) => {
    for (let row = Math.ceil((box.y + 0.01) / STEP); row * STEP < box.y + box.h + feet.h; row++) {
      for (let col = Math.ceil((box.x - feet.w / 2 + 0.01) / STEP); col * STEP < box.x + box.w + feet.w / 2; col++) {
        if (row >= 0 && row < down && col >= 0 && col < across) fn(row * across + col);
      }
    }
  };
  const shut = new Uint8Array(across * down);
  solids.forEach((box) => eachSpotOn(box, (at) => { shut[at] = 1; }));

  const seconds = [];
  const queue = [[spot(x, y)]]; // spots by how many tenths of a step away they are
  for (let far = 0; far < queue.length; far++) {
    (queue[far] || []).forEach((at) => {
      if (seconds[at] !== undefined || shut[at]) return;
      seconds[at] = ((far / 10) * STEP) / speed;
      const col = at % across;
      const row = Math.floor(at / across);
      for (let dc = -1; dc <= 1; dc++) {
        for (let dr = -1; dr <= 1; dr++) {
          const inside = col + dc > 0 && col + dc < across - 1 && row + dr > 0 && row + dr < down;
          if (inside) (queue[far + (dc && dr ? 14 : 10)] ||= []).push(at + dc + dr * across);
        }
      }
    });
  }
  return {
    seconds: ([toX, toY]) => seconds[spot(toX, toY)],
    touches: (box) => {
      let can = false;
      eachSpotOn(box, (at) => { can ||= seconds[at] !== undefined; });
      return can;
    },
  };
}
