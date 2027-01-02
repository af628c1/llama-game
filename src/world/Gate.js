// The gate of the alpaca pen. Its two leaves stand open by day, and are shut for as long as the
// herd is in the shelter; then they swing open by themselves when the rancher comes up to them.
// It never stops anyone: the alpacas keep to the pen of their own accord.

import { TILE } from '../config.js';
import { ALPACA_TEX } from './alpacaArt.js';

const NEAR = 44; // how near the rancher is when it opens (px)
const SWING_MS = 70; // for each of its frames

export default class Gate {
  // `gate` is where it is, in tiles: { col, rows: [first, last] }. `isOpen` is how it stands at
  // first.
  constructor(scene, { col, rows }, isOpen) {
    const { frames, foot } = scene.cache.json.get('alpacas').gate;
    const x = (col + 0.5) * TILE - 1; // in line with the posts of the fence
    const top = rows[0] * TILE;
    const bottom = (rows[1] + 1) * TILE;
    this.middle = { x, y: (top + bottom) / 2 };
    this.last = frames.length - 1;
    this.open = isOpen ? this.last : 0; // how far: 0 to `last`
    this.leaves = [['upper', top + 6, 0], ['lower', bottom - 2, frames.length]].map(([which, y, first]) => {
      const [footX, footY] = foot[which];
      const art = scene.add.image(x - footX, y - footY, ALPACA_TEX.gate, first).setOrigin(0, 0).setDepth(y);
      return { art, first };
    });
  }

  // Called every frame. `standsOpen` is whether it does without the rancher, whose feet are at
  // `rancher`.
  update(delta, rancher, standsOpen) {
    const isNear = Math.hypot(rancher.x - this.middle.x, rancher.y - this.middle.y) < NEAR;
    const step = (standsOpen || isNear ? 1 : -1) * (delta / SWING_MS);
    this.open = Math.min(this.last, Math.max(0, this.open + step));
    this.leaves.forEach(({ art, first }) => art.setFrame(first + Math.round(this.open)));
  }
}
