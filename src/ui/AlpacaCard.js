// An alpaca at the top of a panel's page: itself, in a piece of the meadow with its name under
// it, and next to that what there is to say about it, with its hearts if it is the player's.

import { TITLE_TEX } from '../world/titleArt.js';
import { ALPACA_TEX } from '../world/alpacaArt.js';
import AlpacaSprite from '../entities/AlpacaSprite.js';
import { INK, PANEL, frameTexture } from './boardArt.js';
import { ShadowText, wrapText } from './pixelText.js';
import CoinTag from './CoinTag.js';
import TagLabel, { LABEL_H } from './TagLabel.js';

const FONT = 'kantu';
const SMALL_FONT = 'kantu_small';
const SHADOW = '#d6bb8c';
const SIDE = 10; // from the panel's edges
const TOP = PANEL.top + 4;
const FRAME = 2;
const FEET = 4; // from the meadow's lower edge
const NAME_OVERLAP = 5; // how far the name's tag comes up over the picture
const TEXT = { gap: 9, top: TOP - 1, line: 14, small: 11 };
const HEARTS = { of: 5, step: 10, top: 2, h: 13 };
const NOTES = { gap: 3, line: 11 };

// How much room there is for text on a page `width` wide with a picture that is `size` wide.
export const textRoom = (width, size) => width - 2 * SIDE - size - 2 * FRAME - TEXT.gap;

export default class AlpacaCard {
  // `card` is { look, words, facts, notes }:
  //   look    what the screen knows of the animal: lookAt() in state/alpacas.js
  //   words   the first thing there is to say
  //   facts   more, in small letters, each starting a new line (optional)
  //   notes   lines under it all, in the middle (optional)
  // `coins` is how many the rancher has, if that matters. The parts go into the container
  // `parent`, on a page `width` wide; `bottom` is where they end.
  constructor(scene, parent, { look, words, facts = [], notes = [] }, coins, width) {
    const { size: [w, h] } = scene.cache.json.get('title').backdrop;
    const meadow = scene.add.image(SIDE + FRAME, TOP + FRAME, TITLE_TEX.backdrop).setOrigin(0, 0);
    this.sprite = new AlpacaSprite(scene, 0, 0, 'indoors', look);
    this.sprite.place(SIDE + FRAME + w / 2, TOP + FRAME + h - FEET);
    this.sprite.update(0);
    const frame = scene.add.image(SIDE, TOP, frameTexture(scene, w, h)).setOrigin(0, 0);
    parent.add([meadow, this.sprite.shadow, this.sprite.art, frame]);

    const label = new TagLabel(scene);
    label.set(look.name);
    const framed = w + 2 * FRAME;
    const tagTop = TOP + h + 2 * FRAME - NAME_OVERLAP;
    label.root.setPosition(SIDE + Math.floor((framed - label.width) / 2), tagTop);
    parent.add(label.root);

    const left = SIDE + framed + TEXT.gap;
    const room = textRoom(width, w);
    let y = TEXT.top;
    const write = (font, str, line) => wrapText(scene, font, str, room).forEach((part) => {
      new ShadowText(scene, parent, font).set(part, left, y, INK, SHADOW);
      y += line;
    });
    write(FONT, words, TEXT.line);
    if (look.hearts !== undefined) {
      for (let i = 0; i < HEARTS.of; i++) {
        const full = Math.min(1, Math.max(0, look.hearts - i)); // 0, 0.5 or 1
        parent.add(scene.add.image(left + i * HEARTS.step, y + HEARTS.top, ALPACA_TEX.hearts, full * 2).setOrigin(0, 0));
      }
      y += HEARTS.h;
    }
    facts.forEach((fact) => write(SMALL_FONT, fact, TEXT.small));
    this.bottom = Math.max(tagTop + LABEL_H, y + 1);

    if (coins !== undefined) {
      const purse = new CoinTag(scene);
      purse.set(coins);
      purse.root.setPosition(width - SIDE - purse.width, Math.max(tagTop, y + 1));
      parent.add(purse.root);
      this.bottom = Math.max(this.bottom, purse.root.y + LABEL_H);
    }

    notes.forEach((note, i) => {
      const noteTop = this.bottom + NOTES.gap + i * NOTES.line;
      new ShadowText(scene, parent, SMALL_FONT).setCentered(note, [SIDE, width - SIDE - 1], noteTop, INK, SHADOW);
    });
    if (notes.length > 0) this.bottom += NOTES.gap + notes.length * NOTES.line;
  }

  // Called every frame: it looks about.
  update(delta) { this.sprite.update(delta); }
}
