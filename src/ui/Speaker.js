// Someone talking, at the top of a panel's page: their portrait in a frame with their name
// under it, what they say next to it and, in a shop, how many coins the rancher has.

import { PEOPLE_TEX } from '../world/peopleArt.js';
import { INK, PANEL, pictureFrameTexture } from './boardArt.js';
import { ShadowText, wrapText } from './pixelText.js';
import CoinTag from './CoinTag.js';
import TagLabel, { LABEL_H } from './TagLabel.js';

const FONT = 'kantu';
const SIDE = 10; // from the panel's edges
const TOP = PANEL.top + 4;
const FRAME = 2;
const NAME_OVERLAP = 5; // how far the name's tag comes up over the portrait
const WORDS = { gap: 9, top: TOP - 1, line: 14 };
const BLINK = { everyMs: 3600, forMs: 140 };

export const MAX_LINES = 3; // of words, above the coins

// How much room there is for words on a page `width` wide with a portrait of `size`.
export const wordsWidth = (width, size) => width - 2 * SIDE - size - 2 * FRAME - WORDS.gap;

export default class Speaker {
  // `speaker` is { id, name, mood, words }: `mood` is one of the portrait's, 'calm' if left
  // out. The parts go into the container `parent`; `bottom` is where they end.
  constructor(scene, parent, { id, name, mood = 'calm', words }, coins, width) {
    const { frameSize: [size], moods } = scene.cache.json.get('people').people[id].portrait;
    this.moods = moods;
    this.mood = mood;
    this.sinceBlink = 0;

    this.portrait = scene.add.image(SIDE + FRAME, TOP + FRAME, PEOPLE_TEX.portrait(id), moods[mood]).setOrigin(0, 0);
    const frame = scene.add.image(SIDE, TOP, pictureFrameTexture(scene, size)).setOrigin(0, 0);
    parent.add([this.portrait, frame]);

    const label = new TagLabel(scene);
    label.set(name);
    const framed = size + 2 * FRAME;
    const tagTop = TOP + framed - NAME_OVERLAP;
    label.root.setPosition(SIDE + Math.floor((framed - label.width) / 2), tagTop);
    parent.add(label.root);
    this.bottom = tagTop + LABEL_H;

    wrapText(scene, FONT, words, wordsWidth(width, size)).forEach((line, i) => {
      new ShadowText(scene, parent, FONT)
        .set(line, SIDE + framed + WORDS.gap, WORDS.top + i * WORDS.line, INK, '#d6bb8c');
    });

    if (coins !== undefined) {
      const purse = new CoinTag(scene);
      purse.set(coins);
      purse.root.setPosition(width - SIDE - purse.width, tagTop);
      parent.add(purse.root);
    }
  }

  // Called every frame: now and then they blink.
  update(delta) {
    if (this.mood !== 'calm') return;
    this.sinceBlink = (this.sinceBlink + delta) % BLINK.everyMs;
    this.portrait.setFrame(this.moods[this.sinceBlink > BLINK.everyMs - BLINK.forMs ? 'blink' : 'calm']);
  }
}
