// A name that the player types on a panel's page: a lit field with the letters in it and a
// caret after them. A name that is there already is marked, and gives way to the first letter
// that is typed.

import { INK, fieldTexture } from './boardArt.js';
import { ShadowText, hexColor, textWidth } from './pixelText.js';

const FONT = 'kantu';
const SMALL_FONT = 'kantu_small';
const SHADOW = '#d6bb8c';
const FIELD = { w: 134, h: 19, textTop: 1 };
const CARET = { top: 4, h: 11, blinkMs: 530 };
const MARK = { color: 0xf0cf86, top: 3, h: 13 };

// How wide a name can be in the small font: its tag goes under the alpaca's picture.
export const NAME_WIDTH = 64;

// Could this letter be in a name? Only if it can be written in both of the game's fonts.
const canWrite = (scene, letter) => [FONT, SMALL_FONT]
  .every((font) => scene.cache.bitmapFont.get(font).data.chars[letter.codePointAt(0)]);

export default class NameField {
  // `name` is { text, max }: what there is to start with, and how many letters there can be (or
  // fewer, if they are wide ones). What the player makes of it is put into it. The parts go into
  // the container `parent`, at `top` on a page `width` wide; `bottom` is where they end.
  constructor(scene, parent, name, top, width) {
    this.scene = scene;
    this.name = name;
    this.isMarked = name.text.length > 0;
    this.openedAt = performance.now();
    this.sinceMs = 0;
    this.left = Math.floor((width - FIELD.w) / 2);
    this.top = top;
    this.bottom = top + FIELD.h;

    const add = (part) => {
      parent.add(part);
      return part;
    };
    add(scene.add.image(this.left, top, fieldTexture(scene, FIELD.w, FIELD.h)).setOrigin(0, 0));
    this.mark = add(scene.add.rectangle(0, top + MARK.top, 1, MARK.h, MARK.color).setOrigin(0, 0));
    this.letters = new ShadowText(scene, parent, FONT);
    this.caret = add(scene.add.rectangle(0, top + CARET.top, 1, CARET.h, hexColor(INK)).setOrigin(0, 0));
    this.draw();
  }

  draw() {
    const { scene, name: { text } } = this;
    const width = text ? textWidth(scene, FONT, text) : 0;
    const x = this.left + Math.floor((FIELD.w - width) / 2);
    this.letters.set(text, x, this.top + FIELD.textTop, INK, SHADOW);
    this.mark.setPosition(x - 2, this.mark.y).setSize(width + 4, MARK.h).setVisible(this.isMarked);
    this.caret.setX(x + width + 1);
  }

  // A key has gone down: the keyboard's own event. The one that brought up this page isn't
  // part of the name.
  type({ key, ctrlKey, altKey, metaKey, timeStamp }) {
    if (timeStamp <= this.openedAt) return;
    const { name } = this;
    const before = this.isMarked ? '' : name.text;
    if (key === 'Backspace') {
      name.text = [...before].slice(0, -1).join('');
    } else {
      const isLetter = [...key].length === 1 && !metaKey && ctrlKey === altKey; // both are AltGr
      if (!isLetter || !canWrite(this.scene, key) || [...before].length >= name.max) return;
      if (textWidth(this.scene, SMALL_FONT, before + key) > NAME_WIDTH) return;
      name.text = before + key;
    }
    this.isMarked = false;
    this.sinceMs = 0;
    this.draw();
  }

  // Called every frame.
  update(delta) {
    this.sinceMs += delta;
    this.caret.setVisible(!this.isMarked && this.sinceMs % (2 * CARET.blinkMs) < CARET.blinkMs);
  }
}
