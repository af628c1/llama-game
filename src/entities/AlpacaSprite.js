// An alpaca as drawn: its sheet, in its own coat (world/alpacaArt.js), and the picture in it
// for what it is doing. The ones in the pen and the shed are this; so are the ones in the herd
// book.

import { ALPACA_TEX, alpacaSheet, kindOf } from '../world/alpacaArt.js';

const SHADOW = 0.25; // how dark

export default class AlpacaSprite {
  // `size` is 'outdoors' or 'indoors', and `look` what the screen knows of the animal (lookAt()
  // in state/alpacas.js). (x, y) is where its feet stand. Two that do the same thing don't do it
  // in step: they are `offset` milliseconds apart.
  constructor(scene, x, y, size, look, offset = 0) {
    this.scene = scene;
    this.size = size;
    this.sheets = scene.cache.json.get('alpacas').sheets;
    this.shadow = scene.add.image(x, y, '__DEFAULT').setOrigin(0.5, 1).setAlpha(SHADOW);
    this.art = scene.add.image(x, y, '__DEFAULT').setOrigin(0.5, 1);
    this.pose = null;
    this.offset = offset;
    this.sinceMs = offset;
    this.dress(look);
  }

  // Draw it as it looks now: shorn, perhaps, or grown up.
  dress(look) {
    const { isCria, color: { colorKey } } = look;
    const { criaHeight, height } = this.sheets.sizes[this.size];
    this.height = isCria ? criaHeight : height;
    this.art.setTexture(alpacaSheet(this.scene, this.size, colorKey, kindOf(look)), 0);
    this.shadow.setTexture(ALPACA_TEX.shadow(this.size, isCria));
  }

  // Called every frame. `facing` is 'up', 'down', 'left' or 'right', and `pose` 'idle', 'walk',
  // 'graze', 'lie' or 'sleep'.
  update(delta, { facing = 'down', pose = 'idle' } = {}) {
    this.sinceMs = pose === this.pose ? this.sinceMs + delta : this.offset;
    this.pose = pose;

    const { rows, columns, sleep } = this.sheets;
    let column = sleep;
    if (pose !== 'sleep') {
      const frames = this.sheets[pose];
      column = frames[Math.floor(this.sinceMs / this.sheets[`${pose}Ms`]) % frames.length];
    }
    const row = rows.indexOf(facing === 'left' || facing === 'right' ? 'side' : facing);
    this.art.setFrame(row * columns.length + column).setFlipX(facing === 'left');
  }

  // Put its feet at (x, y). Depth is the feet's y, as for the rancher.
  place(x, y) {
    this.art.setPosition(x, y).setDepth(y);
    this.shadow.setPosition(x, y + 1).setDepth(y - 0.1);
  }

  setAlpha(alpha) {
    this.art.setAlpha(alpha);
    this.shadow.setAlpha(SHADOW * alpha);
  }

  destroy() {
    this.art.destroy();
    this.shadow.destroy();
  }
}
