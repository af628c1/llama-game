// The tool tray at the bottom of the screen: the hoe, the watering can and a pouch of seeds
// for each crop in season, followed by what has been picked so far. Pick one up with the
// number keys or a click. The wooden label on top says what is in hand or, when the rancher
// is about to work on a crop, how that crop is doing.
//
// Laid out in its own pixels inside a container, like the time and weather board it is cut
// from; the HUD scene scales it by a whole number and pins it to the bottom of the screen.

import { CROPS } from '../config.js';
import { FARM_TEX } from '../world/farmArt.js';
import { isRipe, nightsToRipe } from '../state/FarmState.js';
import { makeBoard, makeTag, boardWidth, BOARD_TOP, BOARD_BOTTOM, TAG } from './board.js';
import { ShadowText, textWidth } from './pixelText.js';

const SLOT = 26; // a 24px icon and its frame
const GAP = 1;
const HEIGHT = BOARD_TOP + SLOT + BOARD_BOTTOM;
const PICKED = { left: 5, step: 19, countTop: 15 }; // the picked crops, after the slots
const LABEL_TOP = 2 - TAG.h; // the label overlaps the top log a little
const MARGIN = 6; // from the bottom of the screen, as the time board is from the top
const SEE_THROUGH = 0.3;

const FONT = 'kantu_small';
const INK = { color: '#4a2e18', shadow: '#d6bb8c' };
const KEY_INK = { color: '#7a5a3a', shadow: '#d6bb8c' };
const TAG_INK = { color: '#fbf0d8', shadow: '#3d2412' };

const TEX = { slot: 'ui:slot', held: 'ui:slot-held' };

const TOOLS = [
  { tool: 'hoe', about: 'Hoe · turns grass into soil' },
  { tool: 'watering_can', about: 'Watering can · every crop, every day' },
];

const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;

function aboutItem(item) {
  if (item.tool) return item.about;
  const { name, phases, regrow } = CROPS[item.seeds];
  const total = phases.reduce((sum, n) => sum + n, 0);
  return `${name} seeds · ${days(total)}${regrow ? `, then every ${regrow}` : ''}`;
}

function aboutCrop({ wet, crop }) {
  const { name } = CROPS[crop.id];
  if (crop.dead === 'season') return `${name} · withered, out of season`;
  if (crop.dead) return `${name} · died of thirst`;
  if (isRipe(crop)) return `${name} · ready to pick!`;
  if (crop.dryNights > 0 && !wet) return `${name} · wilting, water it today!`;
  return `${name} · ${days(nightsToRipe(crop))} to go${wet ? '' : ', needs water'}`;
}

// The slots' frames, drawn once in the board's colours: a sunken one, and a lit one with a
// yarn-yellow border for what is in hand.
function makeSlots(scene) {
  if (scene.textures.exists(TEX.slot)) return;
  const box = (key, rings, fill) => {
    const canvas = scene.textures.createCanvas(key, SLOT, SLOT);
    const ctx = canvas.getContext();
    [...rings, fill].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(i, i, SLOT - 2 * i, SLOT - 2 * i);
    });
    canvas.refresh();
  };
  box(TEX.slot, ['#c4a57a', '#dcc196'], '#e6cfa6');
  box(TEX.held, ['#3d2412', '#e8b84a'], '#fbf0d8');
}

export default class ToolTray {
  // `spec` is the farm's art spec, `farm` the FarmState.
  constructor(scene, spec, farm) {
    this.scene = scene;
    this.spec = spec;
    this.farm = farm;
    this.items = [];
    this.index = 0;
    this.subject = null; // the crop the rancher is about to work on, if any
    this.view = { width: 0, height: 0, scale: 1 };
    makeSlots(scene);

    this.root = scene.add.container(0, 0);
    this.refresh();

    scene.input.keyboard.on('keydown', ({ code }) => {
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
      if (digit && this.root.visible) this.select(Number(digit[1]) - 1);
    });
  }

  // What the rancher is holding: { tool } or { seeds: cropId }.
  get held() { return this.items[this.index]; }

  select(i) {
    if (!this.items[i]) return;
    this.index = i;
    this.showHeld();
  }

  // The plot the rancher is about to work on, or null.
  lookAt(plot) {
    this.subject = plot && plot.crop ? plot : null;
  }

  // Called every frame: redraw only what has changed.
  refresh() {
    const seeds = this.farm.seedsInSeason;
    const picked = Object.keys(CROPS).filter((id) => this.farm.picked[id]).map((id) => [id, this.farm.picked[id]]);
    const contents = JSON.stringify([seeds, picked]);
    if (contents !== this.contents) {
      this.contents = contents;
      this.build(seeds, picked);
    }

    const label = this.subject ? aboutCrop(this.subject) : aboutItem(this.held);
    if (label !== this.labelText) {
      this.labelText = label;
      this.showLabel(label);
    }
  }

  build(seeds, picked) {
    // Keep hold of the same thing when the seasons' seeds change; if it's gone, the hoe.
    const { held } = this;
    this.items = [...TOOLS, ...seeds.map((id) => ({ seeds: id }))];
    this.index = Math.max(0, this.items.findIndex((it) => held && it.tool === held.tool && it.seeds === held.seeds));

    const { scene, root } = this;
    root.removeAll(true);
    const slotsWidth = this.items.length * (SLOT + GAP) - GAP;
    const pickedWidth = picked.length ? PICKED.left + picked.length * PICKED.step : 0;
    this.width = boardWidth(slotsWidth + pickedWidth + 16);
    let x = Math.floor((this.width - slotsWidth - pickedWidth) / 2);

    const boardKey = `ui:tray:${this.width}`;
    makeBoard(scene, boardKey, this.width, SLOT);
    this.board = scene.add.image(0, 0, boardKey).setOrigin(0, 0).setInteractive();
    this.board.on('pointerdown', (pointer, lx, ly, event) => event.stopPropagation());
    root.add(this.board);

    this.slots = this.items.map((item, i) => {
      const slot = scene.add.image(x, BOARD_TOP, TEX.slot).setOrigin(0, 0);
      slot.setInteractive({ useHandCursor: true });
      slot.on('pointerdown', (pointer, lx, ly, event) => {
        event.stopPropagation();
        this.select(i);
      });
      root.add(slot);
      this.drawItem(item, x + 1, BOARD_TOP + 1);
      new ShadowText(scene, root, FONT).set(String(i + 1), x + 2, BOARD_TOP - 1, KEY_INK.color, KEY_INK.shadow);
      x += SLOT + GAP;
      return slot;
    });

    x += PICKED.left - GAP;
    picked.forEach(([id, count]) => {
      root.add(scene.add.image(x + 1, BOARD_TOP, FARM_TEX.produce(id)).setOrigin(0, 0));
      new ShadowText(scene, root, FONT)
        .setCentered(String(count), [x, x + PICKED.step - 2], BOARD_TOP + PICKED.countTop, INK.color, INK.shadow);
      x += PICKED.step;
    });

    this.labelTag = scene.add.image(0, LABEL_TOP, TEX.slot).setOrigin(0, 0);
    root.add(this.labelTag);
    this.label = new ShadowText(scene, root, FONT);
    this.labelText = null;
    this.showHeld();
    this.pin();
  }

  // A tool, or the seed pouch with its crop on the front.
  drawItem(item, x, y) {
    const { scene, root, spec } = this;
    root.add(scene.add.image(x, y, FARM_TEX.icon(item.tool || 'seed_pouch')).setOrigin(0, 0));
    if (item.seeds) {
      const [dx, dy] = spec.icons.produceOnPouch;
      root.add(scene.add.image(x + dx, y + dy, FARM_TEX.produce(item.seeds)).setOrigin(0, 0));
    }
  }

  showHeld() {
    this.slots.forEach((slot, i) => slot.setTexture(i === this.index ? TEX.held : TEX.slot));
  }

  showLabel(str) {
    const width = textWidth(this.scene, FONT, str) + 15;
    const key = `ui:label:${width}`;
    makeTag(this.scene, key, { width, loose: true });
    const x = Math.floor((this.width - width) / 2);
    this.labelTag.setTexture(key).setX(x);
    this.label.setCentered(str, [x, x + width - 2], LABEL_TOP, TAG_INK.color, TAG_INK.shadow);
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
