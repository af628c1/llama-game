// The farm as it looks on the ranch: tilled soil, the crops standing in it, and a small
// flourish for each thing done to them. What is true lives in FarmState; this draws it, and
// passes work on to it through use().

import { TILE, FARM, TEX } from '../config.js';
import { GRID, LEGEND, ROWS, COLS } from './ranchMap.js';
import { FARM_TEX, soilFrame, cropFrame } from './farmArt.js';
import { pickedOneMore } from '../state/meals.js';
import { tilesWorked, toolLevel } from '../state/tools.js';

// Soil lies on the ground (depth -1) and seeds on the soil, under everything that is
// y-sorted. Once a crop is up, it is sorted against the rancher like anything else.
const SOIL_DEPTH = -0.5;
const SEED_DEPTH = -0.4;
const EFFECT_DEPTH = 1e5;
const PRIZE_STEP = 14; // px between two crops picked at once

// What a tool is for. Better ones do that on several tiles at once; anything else they can do,
// like picking, goes one tile at a time.
const WORK = { hoe: 'till', watering_can: 'water' };

// The bits that fly when a tile is worked: how many, in colours from the soil, the leaves
// and the pond.
const BITS = {
  till: { count: 10, tint: [0xa6885c, 0x846740, 0x60482c] },
  plant: { count: 5, tint: [0xa6885c, 0x846740] },
  pick: { count: 10, tint: [0x72a558, 0x4a7a3c] },
  clear: { count: 10, tint: [0xd6c394, 0x8f7650, 0x46331f] },
  water: { count: 14, tint: [0xd6f1f5, 0x7ebdc9, 0x539bab] },
};

// Most are thrown up and fall back to the tile; drops of water only fall. `from` is the
// patch they start in, measured from the middle of the tile: [x, y, width, height].
const THROWN = {
  from: [-8, 3, 16, 5],
  lifespan: 360,
  speed: { min: 20, max: 55 },
  angle: { min: 215, max: 325 },
  gravityY: 240,
};
const FALLING = {
  from: [-11, -16, 22, 14],
  lifespan: 240,
  speedY: { min: 50, max: 90 },
};

export default class Field {
  // `covered` is a set of 'col,row' tiles that something stands on, so they can't be dug, and
  // `wildPlants` a map from others to the pictures of what grows there, which goes when they are.
  constructor(scene, state, { covered, wildPlants }) {
    this.scene = scene;
    this.state = state;
    this.covered = covered;
    this.wildPlants = wildPlants;
    this.art = scene.cache.json.get('farm').crops;
    this.soil = {}; // 'col,row' -> image
    this.crops = {};

    this.bits = {}; // action -> particle emitter
    Object.entries(BITS).forEach(([action, { tint }]) => {
      const { from, ...motion } = action === 'water' ? FALLING : THROWN;
      this.bits[action] = scene.add.particles(0, 0, TEX.speck, {
        ...motion,
        emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(...from) },
        tint,
        scale: [1, 1, 2],
        emitting: false,
      }).setDepth(EFFECT_DEPTH);
    });

    // The map may have changed since the game was saved, and put something on the soil.
    this.farm.fitTo({ cols: COLS, rows: ROWS, canStay: (col, row) => this.isTillable(col, row) });
    this.farm.eachPlot((plot, col, row) => this.draw(col, row));
  }

  get farm() { return this.state.farm; }

  isTillable(col, row) {
    return row >= 0 && row < ROWS && col >= 0 && col < COLS
      && FARM.tillable.includes(LEGEND[GRID[row][col]])
      && !this.covered.has(`${col},${row}`);
  }

  // What the rules need to know besides the farm itself.
  circumstances(col, row) {
    const { time, bag } = this.state;
    return { time, bag, tillable: this.isTillable(col, row) };
  }

  actionFor(item, col, row) {
    return this.farm.actionFor(item, col, row, this.circumstances(col, row));
  }

  // The tiles that something would be done on by using an item on one: that one and, with a better
  // tool, those around it that it has work on too. `ahead` is the way the rancher is working, as
  // a step: [0, -1] for up.
  tilesFor(item, [col, row], ahead) {
    const action = this.actionFor(item, col, row);
    const work = WORK[item.tool];
    if (!work || (action && action !== work)) return action ? [[col, row]] : [];
    return tilesWorked(toolLevel(this.state, item.tool), [col, row], ahead)
      .filter((tile) => this.actionFor(item, ...tile) === work);
  }

  // Use an item on a tile, then redraw it (and its neighbours, whose edges may now join).
  use(item, [col, row]) {
    const before = this.farm.plotAt(col, row);
    const cropId = before && before.crop && before.crop.id;
    const action = this.farm.use(item, col, row, this.circumstances(col, row));
    if (!action) return;
    this.draw(col, row);
    if (action === 'till') {
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dc, dr]) => this.draw(col + dc, row + dr));
    }
    const count = action === 'pick' && pickedOneMore(this.state, cropId) ? 2 : 1;
    this.flourish(action, (col + 0.5) * TILE, (row + 0.5) * TILE, cropId, count);
  }

  draw(col, row) {
    const plot = this.farm.plotAt(col, row);
    if (!plot) return;
    const key = `${col},${row}`;
    const tilled = (c, r) => Boolean(this.farm.plotAt(c, r));
    if (this.wildPlants.has(key)) this.wildPlants.get(key).setVisible(false);

    if (!this.soil[key]) {
      this.soil[key] = this.scene.add.image(col * TILE, row * TILE, FARM_TEX.soil)
        .setOrigin(0, 0)
        .setDepth(SOIL_DEPTH);
    }
    this.soil[key].setFrame(soilFrame({
      up: tilled(col, row - 1),
      right: tilled(col + 1, row),
      down: tilled(col, row + 1),
      left: tilled(col - 1, row),
    }, plot.wet));

    const { crop } = plot;
    if (!crop) {
      if (this.crops[key]) this.crops[key].setVisible(false);
      return;
    }
    // A frame's bottom 32px is its tile; what sticks out above belongs to tall crops.
    const top = (row + 1) * TILE - this.art.frameSize[1];
    if (!this.crops[key]) {
      this.crops[key] = this.scene.add.image(col * TILE, top, FARM_TEX.crop(crop.id)).setOrigin(0, 0);
    }
    let look = 'healthy';
    if (crop.dead) look = 'dead';
    else if (crop.dryNights > 0 && !plot.wet) look = 'thirsty';
    this.crops[key]
      .setTexture(FARM_TEX.crop(crop.id), cropFrame(crop.id, crop.phase, look))
      .setDepth(crop.phase === 0 ? SEED_DEPTH : top + this.art.ySortLineY)
      .setVisible(true);
  }

  // (x, y) is the middle of the tile. `count` is how many there are to pick.
  flourish(action, x, y, cropId, count) {
    this.bits[action].explode(BITS[action].count, x, y);
    if (action !== 'pick') return;

    // What was picked hops up out of the plant, hangs a moment and fades.
    for (let i = 0; i < count; i++) {
      const prize = this.scene.add.image(x + (i - (count - 1) / 2) * PRIZE_STEP, y, FARM_TEX.produce(cropId));
      prize.setDepth(EFFECT_DEPTH);
      this.scene.tweens.chain({
        targets: prize,
        tweens: [
          { y: y - 22, duration: 260, ease: 'Back.easeOut' },
          { alpha: 0, duration: 220, delay: 260 },
        ],
        onComplete: () => prize.destroy(),
      });
    }
  }
}
