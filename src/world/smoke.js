// Smoke from a chimney: a puff every now and then, that drifts up, grows and fades. Returns
// the emitter, for the caller to put where it belongs. (x, y) is the top of the chimney.

import { RANCH_TEX } from './ranchArt.js';
import { TOWN_TEX } from './townArt.js';

// By the size the people by the house are drawn in (BODY_SIZES in config.js): the puffs, and how
// much faster they go than the small ones.
const KINDS = {
  small: { tex: TOWN_TEX.effect('smoke'), pace: 1 },
  big: { tex: RANCH_TEX.effect('smoke'), pace: 1.6 },
};
const LIFE_MS = 3200;

export function addSmoke(scene, x, y, size = 'small') {
  const { anims } = scene;
  const { tex, pace } = KINDS[size];
  if (!anims.exists(tex)) {
    const frames = anims.generateFrameNumbers(tex, { start: 0, end: 3 });
    anims.create({ key: tex, frames, duration: 2400 });
  }
  return scene.add.particles(x, y, tex, {
    anim: { anims: [tex], cycle: false },
    lifespan: LIFE_MS,
    frequency: 620,
    speedY: { min: -17 * pace, max: -12 * pace },
    speedX: { min: 2 * pace, max: 8 * pace },
    alpha: { start: 0.75, end: 0 },
    advance: LIFE_MS, // already smoking when it comes into view
  });
}
