// The name of the place the rancher has come to, on a wooden tag that fades in over its
// door. It is part of the world, so it stays where it is while the camera moves. (What it is
// over may move too: an alpaca does.)

import TagLabel, { LABEL_H } from '../ui/TagLabel.js';

const FADE_MS = 160;
const DEPTH = 9e5; // over everything there is, a room's night included
const STEP = 4; // how far something can move in a frame (px) and still be the same thing

export default class PlaceTag {
  constructor(scene) {
    this.label = new TagLabel(scene);
    this.label.root.setDepth(DEPTH).setAlpha(0);
    this.text = '';
  }

  // Show `text` with the middle of the tag's lower edge at (x, y); with no text, fade out.
  // Called every frame.
  update(delta, text, x, y) {
    const { root } = this.label;
    const step = delta / FADE_MS;
    if (!text || (this.text !== text && root.alpha > 0 && !this.isNear(x, y))) {
      root.setAlpha(Math.max(0, root.alpha - step)); // out, also before moving to another door
      return;
    }
    if (this.text !== text) this.label.set(text);
    this.text = text;
    this.at = { x, y };
    root.setPosition(Math.round(x - this.label.width / 2), Math.round(y - LABEL_H));
    root.setAlpha(Math.min(1, root.alpha + step));
  }

  // Is (x, y) where the tag is, or a step from there?
  isNear(x, y) {
    return Boolean(this.at) && Math.hypot(this.at.x - x, this.at.y - y) < STEP;
  }
}
