// The rancher's hands: which tile they are about to work on, marked with a cursor, and
// working it with whatever is held in the tool tray; or which alpaca they are about to turn
// to.
//
// Click (or hold and sweep) to work the tile under the mouse, if it is within reach; with
// the mouse elsewhere, or with E, it is the tile the rancher is facing. The cursor shows
// only where the held item would do something. An alpaca that is clicked on, or that the
// rancher is facing and can touch, comes first.

import { TILE, FARM } from '../config.js';
import { FARM_TEX } from './farmArt.js';

const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const tileAt = (x, y) => [Math.floor(x / TILE), Math.floor(y / TILE)];

export default class FieldCursor {
  constructor(scene, field, player, herd) {
    this.scene = scene;
    this.field = field;
    this.player = player;
    this.herd = herd;
    this.mark = scene.add.image(0, 0, FARM_TEX.cursor).setOrigin(0, 0).setDepth(9e4).setVisible(false);

    this.pointing = false; // was the mouse used more recently than E?
    this.pressed = false; // a click or a tap of E since the last frame, however short
    this.mouseHeld = false;
    this.keyHeld = false;
    this.wait = 0; // ms until a held button works again
    this.wasBusy = false;

    scene.input.on('pointermove', () => { this.pointing = true; });
    scene.input.on('pointerdown', (pointer) => {
      if (!pointer.leftButtonDown()) return;
      this.pointing = true;
      this.pressed = true;
      this.mouseHeld = true;
    });
    this.useKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.useKey.on('down', () => {
      this.pointing = false;
      this.pressed = true;
      this.keyHeld = true;
    });
  }

  // Where the mouse is on the map.
  get mouse() {
    const { x, y } = this.scene.input.activePointer;
    return this.scene.cameras.main.getWorldPoint(x, y);
  }

  // The [col, row] to work on, and whether it is the one under the mouse.
  target() {
    const [col, row] = tileAt(this.player.x, this.player.y - 1);
    if (this.pointing) {
      const { x, y } = this.mouse;
      const [c, r] = tileAt(x, y);
      if (Math.max(Math.abs(c - col), Math.abs(r - row)) <= FARM.reachTiles) return { tile: [c, r], isPointedAt: true };
    }
    const [dc, dr] = STEP[this.player.facing];
    return { tile: [col + dc, row + dr], isPointedAt: false };
  }

  // The alpaca to turn to, or null: one under the mouse, however far off, or the one in front
  // of the rancher, unless the mouse is on a tile there is something to do on.
  animal(isTilePointedAt) {
    const pointedAt = this.pointing && this.herd.under(this.mouse);
    if (pointedAt) return pointedAt;
    return isTilePointedAt ? null : this.herd.inReach(this.player);
  }

  // `tray` is the HUD's ToolTray; `busy` means the screen is faded out, or a question or
  // the menu is up. Nothing pressed during that counts, nor what is pressed or still held
  // at the moment it ends. `onAnimal` is run with the alpaca the rancher turns to. Returns the
  // one they would turn to, or null.
  update(delta, tray, busy, onAnimal) {
    const stopped = busy || this.wasBusy;
    this.wasBusy = busy;
    const pressed = this.pressed && !stopped;
    this.pressed = false;
    this.mouseHeld = this.mouseHeld && !stopped && this.scene.input.activePointer.isDown;
    this.keyHeld = this.keyHeld && !stopped && this.useKey.isDown;
    this.wait = Math.max(0, this.wait - delta);
    if (busy) {
      this.mark.setVisible(false);
      return null;
    }

    const { tile: [col, row], isPointedAt } = this.target();
    const canWork = Boolean(this.field.actionFor(tray.held, col, row));
    const animal = this.animal(isPointedAt && canWork);
    this.pointOut(this.pointing && animal !== null && animal === this.herd.under(this.mouse));
    if (animal && pressed) {
      this.mouseHeld = false; // what is held down now was meant for the alpaca
      this.keyHeld = false;
      onAnimal(animal);
      return animal;
    }

    const holding = this.mouseHeld || this.keyHeld;
    if (!animal && (pressed || (holding && this.wait === 0))) {
      if (canWork) this.wait = FARM.repeatMs;
      this.field.use(tray.held, col, row);
    }

    this.mark.setPosition(col * TILE, row * TILE);
    this.mark.setVisible(!animal && Boolean(this.field.actionFor(tray.held, col, row)));
    tray.lookAt({ plot: this.field.farm.plotAt(col, row), alpaca: animal && animal.look });
    return animal;
  }

  // The mouse becomes a hand over an alpaca.
  pointOut(isOver) {
    if (isOver === this.isOver) return;
    this.isOver = isOver;
    this.scene.input.setDefaultCursor(isOver ? 'pointer' : 'default');
  }
}
