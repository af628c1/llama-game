// A line of small text on a wooden tag that is as wide as the text needs, for things that
// stand on the world instead of on a panel: the label of the tool tray, and notices.

import { TAG, looseTagTexture } from './boardArt.js';
import { ShadowText, textWidth } from './pixelText.js';

const FONT = 'kantu_small';
const SIDE = 7; // wood to the left and right of the text
const INK = { color: '#fbf0d8', shadow: '#3d2412' };

export const LABEL_H = TAG.h - 1; // the clock tag's height, without its shadow

export default class TagLabel {
  // Everything is in `root`, a container to place, scale or put into another one.
  constructor(scene) {
    this.scene = scene;
    this.width = 0;
    this.root = scene.add.container(0, 0);
    this.tag = scene.add.image(0, 0, '__DEFAULT').setOrigin(0, 0);
    this.root.add(this.tag);
    this.text = new ShadowText(scene, this.root, FONT);
  }

  set(str) {
    this.width = textWidth(this.scene, FONT, str) + 2 * SIDE;
    this.tag.setTexture(looseTagTexture(this.scene, this.width, LABEL_H));
    this.text.setCentered(str, [0, this.width - 1], 0, INK.color, INK.shadow);
  }
}
