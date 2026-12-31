// The rancher's hands: which tile they are about to work on, marked with a cursor, and
// working it with whatever is held in the tool tray.
//
// Click (or hold and sweep) to work the tile under the mouse, if it is within reach; with
// the mouse elsewhere, or with E, it is the tile the rancher is facing. The cursor shows
// only where the held item would do something.

import { TILE, FARM } from '../config.js';
import { FARM_TEX } from './farmArt.js';

const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const tileAt = (x, y) => [Math.floor(x / TILE), Math.floor(y / TILE)];

export default class FieldCursor {
  constructor(scene, field, player) {
    this.scene = scene;
    this.field = field;
    this.player = player;
    this.mark = scene.add.image(0, 0, FARM_TEX.cursor).setOrigin(0, 0).setDepth(9e4).setVisible(false);

    this.pointing = false; // was the mouse used more recently than E?
    this.pressed = false; // a click or a tap of E since the last frame, however short
    this.mouseHeld = false;
    this.wait = 0; // ms until a held button works again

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
    });
  }

  // The [col, row] to work on.
  target() {
    const [col, row] = tileAt(this.player.x, this.player.y - 1);
    if (this.pointing) {
      const { x, y } = this.scene.input.activePointer;
      const under = this.scene.cameras.main.getWorldPoint(x, y);
      const [c, r] = tileAt(under.x, under.y);
      if (Math.max(Math.abs(c - col), Math.abs(r - row)) <= FARM.reachTiles) return [c, r];
    }
    const [dc, dr] = STEP[this.player.facing];
    return [col + dc, row + dr];
  }

  // `tray` is the HUD's ToolTray; `busy` means the screen is faded out or a question is up.
  update(delta, tray, busy) {
    const pressed = this.pressed;
    this.pressed = false;
    this.wait = Math.max(0, this.wait - delta);
    this.mouseHeld = this.mouseHeld && this.scene.input.activePointer.isDown && !busy;
    if (busy) {
      this.mark.setVisible(false);
      return;
    }

    const [col, row] = this.target();
    const holding = this.mouseHeld || this.useKey.isDown;
    if (pressed || (holding && this.wait === 0)) {
      if (this.field.actionFor(tray.held, col, row)) this.wait = FARM.repeatMs;
      this.field.use(tray.held, col, row);
    }

    this.mark.setPosition(col * TILE, row * TILE);
    this.mark.setVisible(Boolean(this.field.actionFor(tray.held, col, row)));
    tray.lookAt(this.field.farm.plotAt(col, row));
  }
}
