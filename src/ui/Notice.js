// A few words on a wooden label that go away by themselves: "Autosaved".

import TagLabel from './TagLabel.js';

const STAY_MS = 1300;
const FADE_MS = 300;

export default class Notice {
  constructor(scene) {
    this.scene = scene;
    this.label = new TagLabel(scene);
    this.label.root.setVisible(false);
    this.fade = null;
  }

  show(str) {
    const { root } = this.label;
    this.hide();
    this.label.set(str);
    root.setVisible(true).setAlpha(1);
    this.fade = this.scene.tweens.add({
      targets: root,
      alpha: 0,
      delay: STAY_MS,
      duration: FADE_MS,
      onComplete: () => this.hide(),
    });
  }

  hide() {
    if (this.fade) this.fade.remove();
    this.fade = null;
    this.label.root.setVisible(false);
  }

  // Pin its top-left corner to (x, y), in screen pixels.
  place(x, y, scale) {
    this.label.root.setPosition(x, y).setScale(scale);
  }
}
