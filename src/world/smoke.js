// Smoke from a chimney: a puff every now and then, that drifts up, grows and fades. Returns
// the emitter, for the caller to put where it belongs. (x, y) is the top of the chimney.

import { TOWN_TEX } from './townArt.js';

const PUFFING = 'town:puff';
const LIFE_MS = 3200;

export function addSmoke(scene, x, y) {
  const { anims } = scene;
  if (!anims.exists(PUFFING)) {
    const frames = anims.generateFrameNumbers(TOWN_TEX.effect('smoke'), { start: 0, end: 3 });
    anims.create({ key: PUFFING, frames, duration: 2400 });
  }
  return scene.add.particles(x, y, TOWN_TEX.effect('smoke'), {
    anim: { anims: [PUFFING], cycle: false },
    lifespan: LIFE_MS,
    frequency: 620,
    speedY: { min: -17, max: -12 },
    speedX: { min: 2, max: 8 },
    alpha: { start: 0.75, end: 0 },
    advance: LIFE_MS, // already smoking when it comes into view
  });
}
