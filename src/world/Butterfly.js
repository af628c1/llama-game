// A butterfly that flies its rounds over some flowers.

import { TOWN_TEX } from './townArt.js';

// How far from the middle of its round it goes (px), and how fast.
const FLIGHT = { across: 46, up: 20, roundMs: 9000, wingMs: 110 };
const OVER_FLOWERS = 14;
const KINDS = 2; // two frames each: wings up, wings down
const APART_MS = 2300; // how far one butterfly is ahead of the next

export default class Butterfly {
  // (x, y) is the foot of the flowers. `i` tells several apart: each is of another kind and
  // at another point of its round.
  constructor(scene, x, y, i) {
    this.x = x;
    this.y = y - OVER_FLOWERS;
    this.kind = i % KINDS;
    this.elapsed = i * APART_MS;
    this.sprite = scene.add.image(x, y, TOWN_TEX.effect('butterflies'));
    this.update(0);
  }

  update(delta) {
    this.elapsed += delta;
    const t = (this.elapsed / FLIGHT.roundMs) * Math.PI * 2;
    const wing = Math.floor(this.elapsed / FLIGHT.wingMs) % 2;
    this.sprite.setFrame(this.kind * 2 + wing).setPosition(
      Math.round(this.x + Math.sin(t) * FLIGHT.across + Math.sin(t * 3.1) * 9),
      Math.round(this.y + Math.sin(t * 2) * FLIGHT.up + Math.sin(t * 5.3) * 5),
    );
  }
}
