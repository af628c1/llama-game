// A number of coins on a wooden tag that is as wide as it needs to be: what the rancher has.

import { HUD_TEX } from './TimePanel.js';
import { looseTagTexture } from './boardArt.js';
import { ShadowText, textWidth } from './pixelText.js';
import { LABEL_H } from './TagLabel.js';

const FONT = 'kantu';
const INK = { color: '#fbf0d8', shadow: '#3d2412' };
const SIDE = 6; // wood to the left and right
const COIN = { w: 9, top: 2, gap: 4 };
const COUNT_MS = 400; // how long the number takes to get to where it is going

export default class CoinTag {
  // Everything is in `root`, a container to place, scale or put into another one.
  constructor(scene) {
    this.scene = scene;
    this.shown = 0; // the number on the tag now...
    this.goal = null; // ...and the one it is counting to, if it is
    this.width = 0;
    this.root = scene.add.container(0, 0);
    this.tag = scene.add.image(0, 0, '__DEFAULT').setOrigin(0, 0);
    this.root.add([this.tag, scene.add.image(SIDE, COIN.top, HUD_TEX.coin).setOrigin(0, 0)]);
    this.text = new ShadowText(scene, this.root, FONT);
  }

  set(coins) {
    this.shown = coins;
    const str = String(coins);
    const textX = SIDE + COIN.w + COIN.gap;
    this.width = textX + textWidth(this.scene, FONT, str) + SIDE;
    this.tag.setTexture(looseTagTexture(this.scene, this.width, LABEL_H));
    this.text.set(str, textX, -1, INK.color, INK.shadow);
  }

  // Count up or down to `coins`: called every frame until it is there.
  countTo(coins, delta) {
    if (this.goal !== coins) {
      this.goal = coins;
      this.speed = Math.abs(coins - this.shown) / COUNT_MS;
    }
    const step = Math.max(1, Math.round(this.speed * delta));
    this.set(coins > this.shown ? Math.min(coins, this.shown + step) : Math.max(coins, this.shown - step));
    if (this.shown === coins) this.goal = null;
  }
}
