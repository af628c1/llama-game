// A yes/no question in the middle of the screen, in the same look as the time and weather
// board: a taller board cut from the same art, with its wooden clock tag as the buttons
// (see board.js).
//
// Everything is laid out in panel pixels inside a container that the HUD scene scales by
// a whole number and centers. Yes sits above No; pick with the mouse, or with Up/Down
// and Enter (Esc answers No).

import { makeBoard, makeTag, BOARD_TOP, BOARD_BOTTOM, TAG } from './board.js';
import { ShadowText } from './pixelText.js';

// The dialog, top to bottom, in its own pixels.
const WIDTH = 180;
const BODY_ROWS = 58;
const HEIGHT = BOARD_TOP + BODY_ROWS + BOARD_BOTTOM;
const QUESTION_TOP = 19;
const BUTTON_X = Math.floor((WIDTH - TAG.w) / 2);
const BUTTON_TOPS = [36, 53]; // Yes, then No
const ARROW = { w: 4, h: 7, gap: 3 };

const FONT = 'kantu';
const INK = { color: '#4a2e18', shadow: '#d6bb8c' };
const TAG_INK = { color: '#fbf0d8', shadow: '#3d2412' };

const TEX = { panel: 'ui:dialog', button: 'ui:button', arrow: 'ui:arrow' };

// The dialog's pieces, made once.
function makeTextures(scene) {
  if (scene.textures.exists(TEX.arrow)) return;
  makeBoard(scene, TEX.panel, WIDTH, BODY_ROWS);
  makeTag(scene, TEX.button);

  // A small arrow that points at the focused button.
  const arrow = scene.textures.createCanvas(TEX.arrow, ARROW.w, ARROW.h);
  const ctx = arrow.getContext();
  ctx.fillStyle = INK.color;
  for (let x = 0; x < ARROW.w; x++) ctx.fillRect(x, x, 1, ARROW.h - 2 * x);
  arrow.refresh();
}

export default class ConfirmDialog {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.focus = 0;
    this.onYes = null;
    makeTextures(scene);

    this.root = scene.add.container(0, 0).setVisible(false);

    // The panel swallows clicks so they don't land on the world behind it.
    const panel = scene.add.image(0, 0, TEX.panel).setOrigin(0, 0).setInteractive();
    panel.on('pointerdown', (pointer, x, y, event) => event.stopPropagation());
    this.root.add(panel);

    this.question = new ShadowText(scene, this.root, FONT);

    this.buttons = ['Yes', 'No'].map((label, i) => {
      const top = BUTTON_TOPS[i];
      const button = scene.add.image(BUTTON_X, top, TEX.button).setOrigin(0, 0);
      button.setInteractive({ useHandCursor: true });
      button.on('pointerover', () => this.setFocus(i));
      button.on('pointerdown', (pointer, x, y, event) => {
        event.stopPropagation();
        this.choose(i);
      });
      this.root.add(button);
      // The label sits in the tag exactly as the clock does on the board.
      const box = [BUTTON_X + 1, BUTTON_X + TAG.w - 3];
      new ShadowText(scene, this.root, FONT)
        .setCentered(label, box, top - 1, TAG_INK.color, TAG_INK.shadow);
      return button;
    });

    this.arrow = scene.add.image(BUTTON_X - ARROW.gap - ARROW.w, 0, TEX.arrow).setOrigin(0, 0);
    this.root.add(this.arrow);

    const keys = scene.input.keyboard;
    ['keydown-UP', 'keydown-W'].forEach((k) => keys.on(k, () => this.isOpen && this.setFocus(0)));
    ['keydown-DOWN', 'keydown-S'].forEach((k) => keys.on(k, () => this.isOpen && this.setFocus(1)));
    keys.on('keydown-ENTER', () => this.isOpen && this.choose(this.focus));
    keys.on('keydown-ESC', () => this.isOpen && this.choose(1));
  }

  // Ask `question`; `onYes` runs if the answer is Yes. Starts on Yes.
  open(question, onYes) {
    this.onYes = onYes;
    this.isOpen = true;
    this.question.setCentered(question, [8, WIDTH - 9], QUESTION_TOP, INK.color, INK.shadow);
    this.setFocus(0);
    this.root.setVisible(true);
  }

  setFocus(i) {
    this.focus = i;
    this.arrow.setY(BUTTON_TOPS[i] + Math.floor((TAG.h - 1 - ARROW.h) / 2));
    this.buttons.forEach((button, b) => button.setTint(b === i ? 0xffffff : 0xd9d2c6));
  }

  choose(i) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.setVisible(false);
    this.scene.input.setDefaultCursor('default');
    const { onYes } = this;
    this.onYes = null;
    if (i === 0 && onYes) onYes();
  }

  // Center in a view of the given size, in screen pixels.
  place(viewWidth, viewHeight, scale) {
    this.root.setScale(scale);
    this.root.setPosition(
      Math.round((viewWidth - WIDTH * scale) / 2),
      Math.round((viewHeight - HEIGHT * scale) / 2),
    );
  }
}
