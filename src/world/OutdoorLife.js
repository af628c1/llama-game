// The things outdoors that move by themselves: smoke from the chimneys, glints on the
// water, butterflies over the flowers, and the hands of the town hall's clock, which tell
// the game's time. Only for show: nothing here is saved or gets in anyone's way.

import { TILE } from '../config.js';
import { TOWN_TEX } from './townArt.js';
import { addSmoke } from './smoke.js';
import Butterfly from './Butterfly.js';

const GLINT_DEPTH = -0.25; // on the water, over anything flat
const FLYING_DEPTH = 7e4;

// One glint for so many tiles of water, and how long each rests between two (ms).
const TILES_PER_GLINT = 5;
const GLINT_REST = { min: 900, max: 4200 };

const HOUR_FRAMES = 12; // the clock hands' sheet: the hours, then the minutes by tens

export default class OutdoorLife {
  // `clockAt` is where on the map the clock's hands go, if there is a clock, `chimneys` a list of
  // { x, y, depth }, `gardens` the spots butterflies fly around, and `waterTiles` a list of
  // [col, row]. `size` is how large the rancher is there: one of BODY_SIZES.
  constructor(scene, { size, clockAt, chimneys, gardens, waterTiles }) {
    this.scene = scene;

    chimneys.forEach(({ x, y, depth }) => addSmoke(scene, x, y, size).setDepth(depth));
    this.addGlints(waterTiles);

    this.butterflies = gardens.map(([x, y], i) => new Butterfly(scene, x * TILE, y * TILE, i));
    this.butterflies.forEach(({ sprite }) => sprite.setDepth(FLYING_DEPTH));

    if (clockAt) {
      this.hands = ['hour', 'minute'].map(() => scene.add.image(clockAt.x, clockAt.y, TOWN_TEX.clockHands)
        .setOrigin(0, 0)
        .setScale(clockAt.scale)
        .setDepth(clockAt.depth));
    }
    this.update(0);
  }

  addGlints(waterTiles) {
    const key = TOWN_TEX.effect('glint');
    const { anims, add } = this.scene;
    if (!anims.exists(key)) {
      anims.create({
        key,
        frames: anims.generateFrameNumbers(TOWN_TEX.effect('glint'), { frames: [0, 1, 2, 1, 3] }),
        duration: 700,
        hideOnComplete: true,
      });
    }
    const between = Phaser.Math.Between;
    waterTiles.filter((tile, i) => i % TILES_PER_GLINT === 0).forEach(([col, row]) => {
      const glint = add.sprite(0, 0, TOWN_TEX.effect('glint')).setDepth(GLINT_DEPTH);
      const again = () => {
        glint.setPosition(col * TILE + between(8, 24), row * TILE + between(8, 24)).setVisible(false);
        glint.playAfterDelay(key, between(GLINT_REST.min, GLINT_REST.max));
      };
      glint.on('animationstart', () => glint.setVisible(true));
      glint.on('animationcomplete', again);
      again();
    });
  }

  update(delta) {
    this.butterflies.forEach((butterfly) => butterfly.update(delta));

    if (!this.hands) return;
    const { minutes } = this.scene.state.time;
    this.hands[0].setFrame(Math.floor(minutes / 60) % HOUR_FRAMES);
    this.hands[1].setFrame(HOUR_FRAMES + Math.floor((minutes % 60) / 10));
  }
}
