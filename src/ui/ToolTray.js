// The tool tray at the bottom of the screen: the hoe, the watering can, the shears and a pouch
// for each crop in season with the seeds the rancher has of it, then any seeds left over from
// another season, followed by what has been picked or shorn and not yet sold. Pick one up with
// the number keys or a click. The wooden label on top says what is in hand or, when the rancher
// is about to work on a crop or is with an alpaca, how that one is doing.
//
// Laid out in its own pixels inside a container, like the time and weather board it is cut
// from; the HUD scene scales it by a whole number and pins it to the bottom of the screen.

import { CROPS } from '../config.js';
import { isRipe, nightsToRipe, seedsInSeason } from '../state/FarmState.js';
import { pickedCrops } from '../state/trade.js';
import { TOOLS } from '../state/tools.js';
import { PANEL, panelHeight, panelTexture, panelWidthFor, slotTexture } from './boardArt.js';
import { addItemIcon } from './itemIcon.js';
import { days, ripeIn } from './cropText.js';
import { woolText } from './alpacaText.js';
import { toolName, toolUse } from './toolText.js';
import { ShadowText, hexColor, textWidth } from './pixelText.js';
import TagLabel, { LABEL_H } from './TagLabel.js';

const SLOT = 26; // a 24px icon and its frame
const GAP = 1;
const ROWS = 28; // room for the slots, and a count that suits the frame (see panelRowsFor)
const HEIGHT = panelHeight(ROWS);
const PICKED = { left: 5, step: 19, countTop: 15 }; // what there is to sell, after the slots
const LABEL_TOP = 1 - LABEL_H; // the label overlaps the top log a little
const MARGIN = 6; // from the bottom of the screen, as the time board is from the top
const SEE_THROUGH = 0.3;
const NO_USE = 0.4; // how faint seeds are that can't be planted: none left, or out of season

const FONT = 'kantu_small';
const INK = { color: '#4a2e18', shadow: '#d6bb8c' };
const KEY_INK = { color: '#7a5a3a', shadow: '#d6bb8c' };
const COUNT = { color: '#4a2e18', outline: '#fbf0d8', right: 2, top: 14 }; // the seeds in a pouch

function aboutItem({ tool, level, seeds, count, inSeason }) {
  if (tool) return `${toolName(tool, level)} · ${toolUse(tool, level)}`;
  const { name, seasons } = CROPS[seeds];
  if (!inSeason) return `${name} seeds · for planting in ${seasons.join(' or ')}`;
  return `${name} seeds · ${count > 0 ? ripeIn(seeds) : 'none left, buy more in town'}`;
}

function aboutCrop({ wet, crop }) {
  const { name } = CROPS[crop.id];
  if (crop.dead === 'season') return `${name} · withered, out of season`;
  if (crop.dead) return `${name} · died of thirst`;
  if (isRipe(crop)) return `${name} · ready to pick!`;
  if (crop.dryNights > 0 && !wet) return `${name} · wilting, water it today!`;
  return `${name} · ${days(nightsToRipe(crop))} to go${wet ? '' : ', needs water'}`;
}

// The seeds that have a pouch in the tray. Those in season always do, so that running out
// of one moves nothing.
function pouches({ time, bag }) {
  const inSeason = seedsInSeason(time);
  const leftOver = Object.keys(CROPS).filter((id) => bag.seedsOf(id) > 0 && !inSeason.includes(id));
  return [...inSeason, ...leftOver]
    .map((id) => ({ seeds: id, count: bag.seedsOf(id), inSeason: inSeason.includes(id) }));
}

export default class ToolTray {
  constructor(scene, state) {
    this.scene = scene;
    this.state = state;
    this.items = [];
    this.index = 0;
    this.subject = ''; // what the label says of a crop or an alpaca, if there is one at hand
    this.view = { width: 0, height: 0, scale: 1 };

    this.root = scene.add.container(0, 0);
    this.refresh();

    scene.input.keyboard.on('keydown', ({ code }) => {
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(code);
      if (digit && this.root.visible && !scene.busy) this.select((Number(digit[1]) + 9) % 10); // 0 is the tenth
    });
  }

  // What the rancher is holding: { tool } or { seeds: cropId }.
  get held() { return this.state.player.held; }

  select(i) {
    if (!this.items[i]) return;
    const { tool, seeds } = this.items[i];
    this.state.player.held = tool ? { tool } : { seeds };
  }

  // What the rancher is about to turn to: an alpaca (as lookAt() in state/alpacas.js gives it)
  // or a plot of soil, or null for either.
  lookAt({ plot, alpaca }) {
    if (alpaca) this.subject = `${alpaca.name} · ${woolText(alpaca)}`;
    else this.subject = plot && plot.crop ? aboutCrop(plot) : '';
  }

  // Called every frame while the tray is up: redraw only what has changed.
  refresh() {
    const { bag } = this.state;
    const items = [...TOOLS.map((tool) => ({ tool, level: bag.levelOf(tool) })), ...pouches(this.state)];
    const toSell = [
      ...pickedCrops(this.state).map(({ id, count }) => ({ item: { crop: id }, count })),
      ...this.wool(),
    ];
    const contents = JSON.stringify([items, toSell]);
    if (contents !== this.contents) {
      this.contents = contents;
      this.build(items, toSell);
    }

    // Seeds that no longer have a pouch are swapped for the hoe.
    let index = this.items.findIndex(({ tool, seeds: id }) => tool === this.held.tool && id === this.held.seeds);
    if (index < 0) {
      index = 0;
      this.select(0);
    }
    if (index !== this.index) {
      this.index = index;
      this.slots.forEach((slot, i) => slot.setTexture(slotTexture(this.scene, SLOT, i === index ? 'held' : 'plain')));
    }

    const label = this.subject || aboutItem(this.items[index]);
    if (label !== this.labelText) {
      this.labelText = label;
      this.showLabel(label);
    }
  }

  // The fleeces, in the colours of the last one shorn.
  wool() {
    const { wool } = this.state.herd;
    return wool.length > 0 ? [{ item: { wool: wool.at(-1).colorKey }, count: wool.length }] : [];
  }

  build(items, toSell) {
    this.items = items;
    const { scene, root } = this;
    root.removeAll(true);
    const slotsWidth = this.items.length * (SLOT + GAP) - GAP;
    const pickedWidth = toSell.length ? PICKED.left + toSell.length * PICKED.step : 0;
    this.width = panelWidthFor(slotsWidth + pickedWidth + 16);
    let x = Math.floor((this.width - slotsWidth - pickedWidth) / 2);

    this.board = scene.add.image(0, 0, panelTexture(scene, ROWS, this.width)).setOrigin(0, 0).setInteractive();
    this.board.on('pointerdown', (pointer, lx, ly, event) => event.stopPropagation());
    root.add(this.board);

    this.slots = this.items.map((item, i) => {
      const slot = scene.add.image(x, PANEL.top, slotTexture(scene, SLOT)).setOrigin(0, 0);
      slot.setInteractive({ useHandCursor: true });
      slot.on('pointerdown', (pointer, lx, ly, event) => {
        event.stopPropagation();
        this.select(i);
      });
      root.add(slot);
      const icon = addItemIcon(scene, root, item, x + 1, PANEL.top + 1);
      if (item.seeds) {
        this.writeCount(item.count, x + SLOT - COUNT.right, PANEL.top + COUNT.top);
        if (!item.count || !item.inSeason) icon.forEach((part) => part.setAlpha(NO_USE));
      }
      const key = String((i + 1) % 10);
      new ShadowText(scene, root, FONT).set(key, x + 2, PANEL.top - 1, KEY_INK.color, KEY_INK.shadow);
      x += SLOT + GAP;
      return slot;
    });

    x += PICKED.left - GAP;
    toSell.forEach(({ item, count }) => {
      addItemIcon(scene, root, item, x + 1, PANEL.top);
      new ShadowText(scene, root, FONT)
        .setCentered(String(count), [x, x + PICKED.step - 2], PANEL.top + PICKED.countTop, INK.color, INK.shadow);
      x += PICKED.step;
    });

    this.label = new TagLabel(scene);
    root.add(this.label.root);
    this.labelText = null; // the label and the lit slot are new too: refresh() sets them
    this.index = null;
    this.pin();
  }

  // A number with an outline, to be read on top of a pouch. `right` is its right edge.
  writeCount(count, right, top) {
    const str = String(count);
    const left = right - textWidth(this.scene, FONT, str);
    const write = (dx, dy, color) => {
      this.root.add(this.scene.add.bitmapText(left + dx, top + dy, FONT, str).setTint(hexColor(color)));
    };
    for (let i = 0; i < 9; i++) if (i !== 4) write((i % 3) - 1, Math.floor(i / 3) - 1, COUNT.outline);
    write(0, 0, COUNT.color);
  }

  showLabel(str) {
    this.label.set(str);
    this.label.root.setPosition(Math.floor((this.width - this.label.width) / 2), LABEL_TOP);
  }

  setVisible(visible) { this.root.setVisible(visible); }

  // Let the rancher show through when they walk behind the tray: (x, y) is where their feet
  // are on screen. Clicks go through it too; the number keys still work.
  makeWayFor(x, y) {
    const { scale } = this.view;
    const { x: left, y: top } = this.root;
    const behind = x > left && x < left + this.width * scale && y > top + LABEL_TOP * scale;
    if (behind === this.behind) return;
    this.behind = behind;
    this.root.setAlpha(behind ? SEE_THROUGH : 1);
    [this.board, ...this.slots].forEach((obj) => { obj.input.enabled = !behind; });
  }

  // Pin to the bottom of a view of the given size, in screen pixels, centered.
  place(width, height, scale) {
    this.view = { width, height, scale };
    this.pin();
  }

  pin() {
    const { width, height, scale } = this.view;
    this.root.setScale(scale);
    this.root.setPosition(
      Math.round((width - this.width * scale) / 2),
      height - (HEIGHT + MARGIN) * scale,
    );
    this.behind = undefined; // the slots may be new: work out again what is behind them
  }
}
