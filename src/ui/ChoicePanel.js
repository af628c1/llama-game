// A panel in the middle of the screen that asks the player to choose: a line of text, or
// someone talking, over a column of buttons, in the same look as the time and weather board
// (ui/boardArt.js). It shows one page at a time —
//
//   panel.show({
//     title: 'Do you want to sleep?',
//     buttons: [{ label: 'Yes', onPick: () => sleep() }, { label: 'No' }],
//   });
//
// — and picking a button closes the panel and then runs the button's onPick, which is
// free to show another page: that is how the menu goes from page to page.
//
// A page is:
//   title     the line of text at the top
//   speaker   someone talking there instead, on a wider panel: see ui/Speaker.js
//   alpaca    or an alpaca and what there is to say about it, also on a wider one: see
//             ui/AlpacaCard.js
//   coins     how many coins the rancher has, next to the speaker or the alpaca (optional)
//   logo      a picture at the top instead, by its texture key, and no panel behind the page:
//             the title screen's
//   rows      what the keys do, under the title, on a wider panel: see ui/keyRows.js (optional)
//   name      a name to type, under whatever is at the top: see ui/NameField.js (optional). The
//             letter keys are for that, then
//   wide      true for a wider panel whatever is on it (optional)
//   buttons   top to bottom, but for the ranchers, who stand next to each other. How one looks
//             is up to its `label`, `card`, `goods`, `sign`, `look` or `tryOn`: see
//             ui/panelButtons.js.
//             What it does:
//               onPick     runs when it is picked (optional)
//               disabled   true if it can't be
//               repeats    a name, for a button that is picked over and over while it is held
//                          down: for as long as the page then showing has it, in focus
//   note      a small line under the buttons (optional)
//   focus     which button starts focused (optional; otherwise the first that isn't disabled)
//   onCancel  what Esc does instead of just closing the panel (optional)
//   stay      true for a page that must be answered: it can't be closed, only picked from
//
// Pick with the mouse, or with the arrow keys or WASD and Enter or E. A click that misses the
// panel closes it. Everything is laid out in panel pixels inside a container that the HUD
// scene scales by a whole number and centers; the panel is made as tall as the page needs.

import {
  PANEL, ARROW, LOOSE_ARROW, panelRowsFor, panelHeight, panelTexture, panelWidthFor, arrowTexture,
  looseArrowTexture,
} from './boardArt.js';
import { ShadowText, fitText } from './pixelText.js';
import { ON_PANEL, drawButton, labelWidth } from './panelButtons.js';
import { drawKeyRows } from './keyRows.js';
import { onPress, onType, watchKeys } from './keys.js';
import { nextButton } from './nextButton.js';
import AlpacaCard from './AlpacaCard.js';
import NameField from './NameField.js';
import Speaker from './Speaker.js';
import TagLabel, { LABEL_H } from './TagLabel.js';

export const TALK_WIDTH = panelWidthFor(250); // of a page with someone talking, and other wide ones
const SIDE = 8; // the title and the note stay this far from the edges
const TITLE_TOP = 19;
const BUTTONS_TOP = 36; // under a title...
const FIGURE_GAP = 6; // ...or this far under a speaker, an alpaca or a name...
const LOGO_GAP = 9; // ...or under a logo
const ROWS_GAP = 4; // over and under the rows
const BUTTON_GAP = 3;
const ARROW_GAP = 3;
const NOTE = { gap: 2, h: 10 };
const HIGH = 0.2; // how much of the room around a page with a logo is above it: half is centered

const FONT = 'kantu';
const SMALL_FONT = 'kantu_small';
const UNFOCUSED_TINT = 0xd9d2c6;

const PICK_KEYS = ['ENTER', 'E'];
const HOLD = { afterMs: 400, everyMs: 90 }; // a held button repeats after a moment, then this often

export default class ChoicePanel {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.page = null;
    this.figure = null; // the Speaker or the AlpacaCard at its top, if there is one
    this.nameField = null;
    this.buttons = []; // the page's buttons as drawn: see drawButton()
    this.focus = 0;
    this.held = null; // the button that is being held down, if it repeats: { name, isDown, wait }
    this.view = { width: 0, height: 0, scale: 1 };
    this.width = PANEL.width;
    this.height = panelHeight(panelRowsFor(0));

    // Everything behind the panel: catches the clicks that miss it, so that they close
    // the panel and never land on the world.
    this.backdrop = scene.add.zone(0, 0, 1, 1).setOrigin(0, 0).setInteractive().setVisible(false);
    this.backdrop.on('pointerdown', (pointer, x, y, event) => {
      event.stopPropagation();
      this.dismiss();
    });

    this.root = scene.add.container(0, 0).setVisible(false);
    this.frame = scene.add.image(0, 0, panelTexture(scene, panelRowsFor(0))).setOrigin(0, 0);
    this.frame.setInteractive();
    this.frame.on('pointerdown', (pointer, x, y, event) => event.stopPropagation());
    this.contents = scene.add.container(0, 0); // the page: rebuilt each time one is shown
    this.arrow = scene.add.image(0, 0, arrowTexture(scene)).setOrigin(0, 0);
    this.root.add([this.frame, this.contents, this.arrow]);

    [
      [['UP', 'W'], 'up'], [['DOWN', 'S'], 'down'], [['LEFT', 'A'], 'left'], [['RIGHT', 'D'], 'right'],
    ].forEach(([keys, way]) => onPress(scene, keys, (key) => this.isFor(key) && this.moveFocus(way)));
    const isDown = watchKeys(scene, PICK_KEYS);
    onPress(scene, PICK_KEYS, (key) => this.isFor(key) && this.press(this.focus, () => isDown(key)));
    onType(scene, (event) => { if (this.nameField) this.nameField.type(event); });
    // A key let go while another window has the keyboard is never reported, so nothing stays
    // held then. (Phaser means to see to that itself, but forgets it for every scene still
    // running once any other scene has shut down.)
    scene.game.events.on('blur', () => { this.held = null; });
  }

  show(page) {
    this.page = page;
    this.isOpen = true;
    this.contents.removeAll(true);
    this.width = page.speaker || page.alpaca || page.rows || page.wide ? TALK_WIDTH : PANEL.width;

    const { scene, contents, width } = this;
    const box = [SIDE, width - SIDE - 1]; // where the title and the note are centered
    let y = BUTTONS_TOP;
    this.figure = null;
    if (page.speaker) this.figure = new Speaker(scene, contents, page.speaker, page.coins, width);
    if (page.alpaca) this.figure = new AlpacaCard(scene, contents, page.alpaca, page.coins, width);
    if (this.figure) {
      y = this.figure.bottom + FIGURE_GAP;
    } else if (page.logo) {
      const logo = scene.add.image(0, 0, page.logo).setOrigin(0, 0);
      contents.add(logo.setX(Math.floor((width - logo.width) / 2)));
      y = logo.height + LOGO_GAP;
    } else {
      new ShadowText(scene, contents, FONT)
        .setCentered(page.title, box, TITLE_TOP, ON_PANEL.color, ON_PANEL.shadow);
    }
    if (page.rows) y = drawKeyRows(scene, contents, page.rows, y + ROWS_GAP) + ROWS_GAP;
    this.nameField = page.name ? new NameField(scene, contents, page.name, y, width) : null;
    if (page.name) y = this.nameField.bottom + FIGURE_GAP;

    const labelW = labelWidth(scene, page.buttons.filter(({ label }) => label).map(({ label }) => label));
    const looks = page.buttons.filter(({ look }) => look);
    this.buttons = page.buttons.map((button, i) => {
      const inRow = button.look ? [looks.indexOf(button), looks.length] : [0, 1];
      const drawn = drawButton(scene, contents, button, { pageW: width, top: y, i, labelW, inRow });
      if (inRow[0] === inRow[1] - 1) y = drawn.top + drawn.h + BUTTON_GAP;
      const { wood } = drawn;
      if (!button.disabled) {
        wood.setInteractive({ useHandCursor: true });
        wood.on('pointerover', () => this.setFocus(i));
        wood.on('pointerdown', (pointer, px, py, event) => {
          event.stopPropagation();
          this.press(i, () => pointer.isDown && this.isOnFocus(pointer));
        });
      }
      return drawn;
    });

    let bottom = y - BUTTON_GAP;
    if (page.note) {
      const note = fitText(scene, SMALL_FONT, page.note, box[1] - box[0] + 1);
      if (page.logo) {
        const label = new TagLabel(scene);
        label.set(note);
        label.root.setPosition(Math.floor((width - label.width) / 2), y);
        contents.add(label.root);
        bottom = y + LABEL_H;
      } else {
        new ShadowText(scene, contents, SMALL_FONT)
          .setCentered(note, box, bottom + NOTE.gap, ON_PANEL.color, ON_PANEL.shadow);
        bottom += NOTE.gap + NOTE.h;
      }
    }

    // The panel, as tall as the page needs.
    this.frame.setVisible(!page.logo);
    if (page.logo) {
      this.height = bottom;
    } else {
      const rows = panelRowsFor(bottom);
      this.height = panelHeight(rows);
      this.frame.setTexture(panelTexture(scene, rows, width));
      this.frame.input.hitArea.setSize(width, this.height);
    }
    this.arrow.setTexture(page.logo ? looseArrowTexture(scene) : arrowTexture(scene));

    const firstEnabled = page.buttons.findIndex((button) => !button.disabled);
    this.setFocus(this.canFocus(page.focus) ? page.focus : firstEnabled);
    this.backdrop.setVisible(true);
    this.root.setVisible(true);
    this.place();

    // A button that comes up under the mouse: the cursor would only change once it moves.
    if (this.isOnFocus(scene.input.activePointer)) scene.input.manager.setCursor(this.buttons[this.focus].wood.input);
  }

  // Called every frame: whoever is on the page moves, and a button held down is picked again.
  update(delta) {
    if (!this.isOpen) {
      this.held = null;
      return;
    }
    if (this.figure) this.figure.update(delta);
    if (this.nameField) this.nameField.update(delta);
    this.buttons.forEach((button, i) => button.update && button.update(delta, i === this.focus));

    const { held } = this;
    if (!held) return;
    const same = this.canFocus(this.focus) && this.page.buttons[this.focus].repeats === held.name;
    if (!same || !held.isDown()) {
      this.held = null;
      return;
    }
    held.wait -= delta;
    if (held.wait > 0) return;
    held.wait = HOLD.everyMs;
    this.pick(this.focus);
  }

  // Is a key that has been pressed meant for picking a button? Not if it is a letter, and there
  // is a name to type.
  isFor(key) { return this.isOpen && !(this.nameField && key.length === 1); }

  canFocus(i) {
    return Number.isInteger(i) && Boolean(this.page.buttons[i]) && !this.page.buttons[i].disabled;
  }

  setFocus(i) {
    this.focus = i;
    const focused = this.buttons[i];
    this.arrow.setVisible(Boolean(focused) && !focused.lit);
    if (focused) {
      const { w, h } = this.page.logo ? LOOSE_ARROW : ARROW;
      this.arrow.setPosition(
        focused.x - ARROW_GAP - w,
        focused.top + Math.floor((focused.h - 1 - h) / 2),
      );
    }
    this.buttons.forEach(({ wood }, b) => wood.setTint(b === i ? 0xffffff : UNFOCUSED_TINT));
  }

  // To the next button that way ('up', 'down', 'left' or 'right'), if there is one.
  moveFocus(way) {
    const i = nextButton(this.buttons, this.focus, way, (b) => this.canFocus(b));
    if (i >= 0) this.setFocus(i);
  }

  // Is the pointer on the focused button?
  isOnFocus(pointer) {
    if (!this.buttons[this.focus]) return false;
    const { x, top, w, h } = this.buttons[this.focus];
    const px = (pointer.x - this.root.x) / this.view.scale - x;
    const py = (pointer.y - this.root.y) / this.view.scale - top;
    return px >= 0 && px < w && py >= 0 && py < h;
  }

  // A button is pressed, with the mouse or a key; `isDown` says whether it still is.
  press(i, isDown) {
    if (!this.isOpen || !this.canFocus(i)) return;
    const { repeats } = this.page.buttons[i];
    this.held = repeats ? { name: repeats, isDown, wait: HOLD.afterMs } : null;
    this.pick(i);
  }

  pick(i) {
    const { onPick } = this.page.buttons[i];
    this.close();
    if (onPick) onPick();
  }

  // Esc: back out of the page.
  cancel() {
    if (!this.isOpen) return;
    const { onCancel, stay } = this.page;
    if (stay && !onCancel) return;
    this.close();
    if (onCancel) onCancel();
  }

  // A click that misses the panel, or the menu button: put it away, if it may be.
  dismiss() {
    if (this.isOpen && !this.page.stay) this.close();
  }

  close() {
    this.isOpen = false;
    this.page = null;
    this.figure = null;
    this.nameField = null;
    this.root.setVisible(false);
    this.backdrop.setVisible(false);
    this.scene.input.setDefaultCursor('default');
  }

  // Center in a view of the given size, in screen pixels; a page with a logo goes higher up.
  // Called with nothing, it centers again in the same view (the panel's size changes from
  // page to page).
  place(viewWidth = this.view.width, viewHeight = this.view.height, scale = this.view.scale) {
    this.view = { width: viewWidth, height: viewHeight, scale };
    this.backdrop.setSize(viewWidth, viewHeight);
    this.root.setScale(scale);
    this.root.setPosition(
      Math.round((viewWidth - this.width * scale) / 2),
      Math.round((viewHeight - this.height * scale) * (this.page && this.page.logo ? HIGH : 0.5)),
    );
  }
}
