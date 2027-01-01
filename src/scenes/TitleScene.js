// The title screen: the ranch in the Andes, with the two ranchers and two of their alpacas in
// front of it. It is only a picture, put together from assets/title.json, in which things
// move a little. The game's name and the main menu on top of it are the HUD's
// (ui/GameMenu.js), which outlives this scene as it does the world's.
//
// Everything is in one container, in the art's own pixels, with its origin in the middle of
// the window's bottom edge. Like the HUD it is scaled by a whole number.

import { pickUiScale } from '../config.js';
import { RANCHER_TEX } from '../world/rancherArt.js';
import { TITLE_TEX } from '../world/titleArt.js';
import { addSmoke } from '../world/smoke.js';
import Butterfly from '../world/Butterfly.js';
import RancherSprite from '../entities/RancherSprite.js';

const COPIES = [-2, -1, 0, 1, 2]; // of each layer, side by side: enough for any window
const SKY = 'sky'; // the layer that the clouds and the condor are in front of

// What flies across comes back in on the other side once it is this far past the middle.
// Wider than most windows, so it stays away for a while.
const ROUND = { clouds: 560, condor: 900 };

// The condor glides, and now and then beats its wings a few times.
const WINGS = { everyMs: 6400, beats: 3, beatMs: 420 };
const BOB = { up: 5, everyMs: 7000 };

const SWAY_MS = 350; // how slowly the picture follows the mouse
const OUT_OF_STEP_MS = 2900; // so that no two of the cast breathe and blink together
const SHADOW_ALPHA = 0.25;

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const spec = this.cache.json.get('title');
    this.cameras.main.setBackgroundColor(spec.skyColor); // and so the sky never ends
    this.root = this.add.container(0, 0);
    this.sway = 0; // -1 to 1: with the mouse all the way to the right, or to the left
    this.movers = []; // called every frame with (delta)

    this.layers = {};
    spec.layers.list.forEach(({ id, size: [width], up, sway }) => {
      const layer = this.add.container(0, 0, COPIES.map((i) => (
        this.add.image(i * width, -up, TITLE_TEX.layer(id)).setOrigin(0.5, 1)
      )));
      this.root.add(layer);
      this.layers[id] = { layer, sway };
    });

    this.addClouds(spec.clouds);
    this.addCondor(spec.condor);
    this.addCast(spec.cast, spec.alpacas);

    const { smoke, butterflies } = spec;
    this.layers[smoke.layer].layer.add(addSmoke(this, smoke.at[0], -smoke.at[1]));
    butterflies.at.forEach(([x, up], i) => {
      const butterfly = new Butterfly(this, x, -up, i);
      this.layers[butterflies.layer].layer.add(butterfly.sprite);
      this.movers.push((delta) => butterfly.update(delta));
    });

    this.fit();
    this.scale.on('resize', this.fit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fit, this));
  }

  // Move `sprite` across the sky at `speed` pixels a second, round and round.
  drift(sprite, speed, round) {
    let { x } = sprite;
    this.movers.push((delta) => {
      x = Phaser.Math.Wrap(x + (speed * delta) / 1000, -round, round);
      sprite.x = this.onPixel(x);
    });
  }

  addClouds({ list }) {
    list.forEach(({ cloud, at: [x, up], speed }) => {
      const image = this.add.image(x, -up, TITLE_TEX.cloud(cloud)).setOrigin(0.5, 1);
      this.layers[SKY].layer.add(image);
      this.drift(image, speed, ROUND.clouds);
    });
  }

  addCondor({ at: [x, up], speed }) {
    const condor = this.add.image(x, -up, TITLE_TEX.condor);
    this.layers[SKY].layer.add(condor);
    this.drift(condor, speed, ROUND.condor);

    let elapsed = 0;
    this.movers.push((delta) => {
      elapsed += delta;
      const beat = (elapsed % WINGS.everyMs) / WINGS.beatMs;
      condor.setFrame(beat < WINGS.beats && beat % 1 < 0.5 ? 1 : 0);
      condor.y = this.onPixel(-up - Math.sin((elapsed / BOB.everyMs) * Math.PI * 2) * BOB.up);
    });
  }

  addCast({ layer, list }, { rows, columns, idle, idleMs }) {
    const stage = this.layers[layer].layer;
    const addShadow = (x, y, texture) => stage.add(this.add.image(x, y + 2, texture).setOrigin(0.5, 1).setAlpha(SHADOW_ALPHA));

    list.forEach(({ rancher, alpaca, at: [x, up], flip = false }, i) => {
      if (rancher) {
        addShadow(x, -up, RANCHER_TEX.shadow('indoors'));
        const sprite = new RancherSprite(this, x, -up, rancher, 'indoors');
        stage.add(sprite.art);
        sprite.update(i * OUT_OF_STEP_MS);
        this.movers.push((delta) => sprite.update(delta));
        return;
      }
      addShadow(x, -up, TITLE_TEX.alpacaShadow);
      const art = this.add.image(x, -up, TITLE_TEX.alpacas).setOrigin(0.5, 1).setFlipX(flip);
      stage.add(art);
      const first = rows.indexOf(alpaca) * columns.length;
      let elapsed = i * OUT_OF_STEP_MS;
      this.movers.push((delta) => {
        elapsed += delta;
        art.setFrame(first + idle[Math.floor(elapsed / idleMs) % idle.length]);
      });
    });
  }

  // Put the picture's middle in the middle of the window, standing on its bottom edge.
  fit() {
    const { width, height } = this.scale.gameSize;
    this.root.setScale(pickUiScale(width, height)).setPosition(Math.round(width / 2), height);
  }

  // The nearest place to x that is a whole pixel on the screen.
  onPixel(x) {
    return Math.round(x * this.root.scaleX) / this.root.scaleX;
  }

  update(time, delta) {
    this.movers.forEach((move) => move(delta));

    // The nearer a layer is, the further it moves as the mouse goes from side to side.
    const { x, moveTime } = this.input.activePointer;
    const aim = moveTime > 0 ? Phaser.Math.Clamp(1 - (2 * x) / this.scale.gameSize.width, -1, 1) : 0;
    this.sway += (aim - this.sway) * (1 - Math.exp(-delta / SWAY_MS));
    Object.values(this.layers).forEach(({ layer, sway }) => { layer.x = this.onPixel(this.sway * sway); });
  }
}
