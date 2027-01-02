// A rancher as drawn: picks the picture from their sheet (assets/ranchers.json) for what
// they are doing. The player's rancher is one; so are the ones shown in menus.

import { RANCHER_TEX } from '../world/rancherArt.js';

export default class RancherSprite {
  // `id` is which rancher, `size` 'outdoors' or 'indoors', and `outfit` what they have on: see
  // world/rancherArt.js. (x, y) is where the feet stand.
  constructor(scene, x, y, id, size, outfit = 0) {
    this.outfit = outfit;
    this.sheets = scene.cache.json.get('ranchers').sheets;
    this.art = scene.add.image(x, y, RANCHER_TEX.sheet(id, size)).setOrigin(0.5, 1);
    this.walking = false;
    this.sinceMs = 0; // since they last set off or stopped
  }

  // Called every frame: `facing` is 'up', 'down', 'left' or 'right'.
  update(delta, { facing = 'down', walking = false, airborne = false } = {}) {
    this.sinceMs = walking === this.walking ? this.sinceMs + delta : 0;
    this.walking = walking;

    const { rows, columns, idle, idleMs, walk, walkMs, hop } = this.sheets;
    const turn = (frames, ms) => frames[Math.floor(this.sinceMs / ms) % frames.length];
    const standing = walking ? turn(walk, walkMs) : turn(idle, idleMs);
    const row = this.outfit * rows.length + rows.indexOf(facing === 'left' || facing === 'right' ? 'side' : facing);
    this.art.setFrame(row * columns.length + (airborne ? hop : standing)).setFlipX(facing === 'left');
  }
}
