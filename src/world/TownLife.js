// The things in town that move by themselves: smoke from the chimneys, glints on the
// water, butterflies over the flowers, and the hands of the town hall's clock, which tell
// the game's time. Only for show: nothing here is saved or gets in anyone's way.

import { TILE } from '../config.js';
import { TOWN_TEX } from './townArt.js';

const GLINT_DEPTH = -0.25; // on the water, over anything flat
const FLYING_DEPTH = 7e4;

// One glint for so many tiles of water, and how long each rests between two (ms).
const TILES_PER_GLINT = 5;
const GLINT_REST = { min: 900, max: 4200 };

// How a butterfly flies: how far from the middle of its round (px), and how fast.
const FLIGHT = { across: 46, up: 20, roundMs: 9000, wingMs: 110 };

const HOUR_FRAMES = 12; // the clock hands' sheet: the hours, then the minutes by tens

export default class TownLife {
  // `clockAt` is where on the map the clock's hands go, `chimneys` a list of { x, y, depth },
  // `gardens` the spots butterflies fly around, and `waterTiles` a list of [col, row].
  constructor(scene, { clockAt, chimneys, gardens, waterTiles }) {
    this.scene = scene;
    this.elapsed = 0;

    chimneys.forEach(({ x, y, depth }) => this.addSmoke(x, y, depth));
    this.addGlints(waterTiles);

    this.butterflies = gardens.map(([x, y], i) => ({
      x: x * TILE,
      y: y * TILE,
      start: i * 2300,
      kind: i % 2,
      sprite: scene.add.image(0, 0, TOWN_TEX.effect('butterflies')).setDepth(FLYING_DEPTH),
    }));

    if (clockAt) {
      this.hands = ['hour', 'minute'].map(() => scene.add.image(clockAt.x, clockAt.y, TOWN_TEX.clockHands)
        .setOrigin(0, 0)
        .setScale(clockAt.scale)
        .setDepth(clockAt.depth));
    }
    this.update(0);
  }

  // A puff every now and then, that drifts up, grows and fades.
  addSmoke(x, y, depth) {
    this.scene.add.particles(x, y, TOWN_TEX.effect('smoke'), {
      anim: { anims: [this.puffing()], cycle: false },
      lifespan: 3200,
      frequency: 620,
      speedY: { min: -17, max: -12 },
      speedX: { min: 2, max: 8 },
      alpha: { start: 0.75, end: 0 },
      advance: 3200, // already smoking when the rancher arrives
    }).setDepth(depth);
  }

  puffing() {
    const key = 'town:puff';
    if (!this.scene.anims.exists(key)) {
      const frames = this.scene.anims.generateFrameNumbers(TOWN_TEX.effect('smoke'), { start: 0, end: 3 });
      this.scene.anims.create({ key, frames, duration: 2400 });
    }
    return key;
  }

  addGlints(waterTiles) {
    const key = 'town:glint';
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
    this.elapsed += delta;

    this.butterflies.forEach(({ x, y, start, kind, sprite }) => {
      const t = ((this.elapsed + start) / FLIGHT.roundMs) * Math.PI * 2;
      const wing = Math.floor((this.elapsed + start) / FLIGHT.wingMs) % 2;
      sprite.setFrame(kind * 2 + wing);
      sprite.setPosition(
        Math.round(x + Math.sin(t) * FLIGHT.across + Math.sin(t * 3.1) * 9),
        Math.round(y - 14 + Math.sin(t * 2) * FLIGHT.up + Math.sin(t * 5.3) * 5),
      );
    });

    if (!this.hands) return;
    const { minutes } = this.scene.state.time;
    this.hands[0].setFrame(Math.floor(minutes / 60) % HOUR_FRAMES);
    this.hands[1].setFrame(HOUR_FRAMES + Math.floor((minutes % 60) / 10));
  }
}
