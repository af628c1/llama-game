// The rows of the controls page: what the rancher can do, and the keys for it. The keys are
// written out in words, with each key itself in square brackets, which is drawn as a small
// wooden key: '[W] [A] [S] [D] or arrows'.

import { looseTagTexture } from './boardArt.js';
import { ShadowText, textWidth } from './pixelText.js';
import { ON_PANEL, ON_WOOD } from './panelButtons.js';

const FONT = 'kantu';
const SMALL_FONT = 'kantu_small';

const ROW = 17; // from one row to the next
const KEY = { h: 13, sides: 5, minW: 13, gap: 2 };
const WORDS = { top: 1, gap: 4 }; // a small line beside keys, and the space around it
const SIDE = { left: 16, keys: 121 }; // where the two columns start

// Draw the rows into `parent`, from `top` down. Returns where they end.
export function drawKeyRows(scene, parent, rows, top) {
  rows.forEach(([what, keys], i) => {
    const y = top + i * ROW;
    new ShadowText(scene, parent, FONT).set(what, SIDE.left, y - 1, ON_PANEL.color, ON_PANEL.shadow);

    let x = SIDE.keys;
    keys.match(/\[[^\]]+\]|[^[\]]*[^[\]\s]/g).forEach((part) => {
      const isKey = part.startsWith('[');
      const str = isKey ? part.slice(1, -1) : part.trim();
      const textW = textWidth(scene, SMALL_FONT, str);
      if (!isKey) {
        x += WORDS.gap - KEY.gap;
        new ShadowText(scene, parent, SMALL_FONT).set(str, x, y + WORDS.top, ON_PANEL.color, ON_PANEL.shadow);
        x += textW + WORDS.gap;
        return;
      }
      const w = Math.max(KEY.minW, textW + 2 * KEY.sides);
      parent.add(scene.add.image(x, y, looseTagTexture(scene, w, KEY.h)).setOrigin(0, 0));
      new ShadowText(scene, parent, SMALL_FONT)
        .setCentered(str, [x, x + w - 1], y + WORDS.top, ON_WOOD.color, ON_WOOD.shadow);
      x += w + KEY.gap;
    });
  });
  return top + rows.length * ROW;
}
