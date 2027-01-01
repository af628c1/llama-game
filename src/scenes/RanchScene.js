// The ranch: its ground straight from the tile grid, and the farm, which the rancher can
// work here. Buildings, doors, roads and the camera are OutdoorScene's. This is where
// future ranch systems (alpacas, chores) will plug in.

import { TILE } from '../config.js';
import * as ranchMap from '../world/ranchMap.js';
import Field from '../world/Field.js';
import FieldCursor from '../world/FieldCursor.js';
import OutdoorScene from './OutdoorScene.js';

export default class RanchScene extends OutdoorScene {
  constructor() {
    super('Ranch', ranchMap);
    this.howTo = '1-9 to switch tools · Click or E to hoe, plant, water'; // for the controls hint
  }

  // Stamp the whole ground into one texture (the tiles are seamless, so they simply
  // butt together), and block every non-walkable tile.
  buildGround() {
    const { GRID, LEGEND, ROWS, COLS, WORLD_WIDTH, WORLD_HEIGHT } = this.map;
    const walkable = {};
    this.cache.json.get('manifest').terrain.tiles.forEach((t) => { walkable[t.id] = t.walkable; });

    const rt = this.add.renderTexture(0, 0, WORLD_WIDTH, WORLD_HEIGHT).setOrigin(0, 0);
    rt.setDepth(-1); // below everything that is y-sorted

    rt.beginDraw();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        rt.batchDrawFrame(LEGEND[GRID[r][c]], undefined, c * TILE, r * TILE);
      }
    }
    rt.endDraw();

    // One body per horizontal run of blocked tiles rather than one per tile.
    for (let r = 0; r < ROWS; r++) {
      let runStart = -1;
      for (let c = 0; c <= COLS; c++) {
        const blocked = c < COLS && !walkable[LEGEND[GRID[r][c]]];
        if (blocked && runStart < 0) runStart = c;
        if (!blocked && runStart >= 0) {
          this.addSolid(runStart * TILE, r * TILE, (c - runStart) * TILE, TILE);
          runStart = -1;
        }
      }
    }
  }

  dress() {
    this.field = new Field(this, this.state, this.coveredTiles());
    this.fieldCursor = new FieldCursor(this, this.field, this.player);
  }

  // The tiles something stands on, as 'col,row': they can't be dug up.
  coveredTiles() {
    const covered = new Set(this.map.SIGNS.map(({ tile: [col, row] }) => `${col},${row}`));
    Object.values(this.placed).forEach(({ left, top, width, height }) => {
      for (let row = Math.floor(top / TILE); row * TILE < top + height; row++) {
        for (let col = Math.floor(left / TILE); col * TILE < left + width; col++) covered.add(`${col},${row}`);
      }
    });
    return covered;
  }

  tend(delta, hud) {
    this.fieldCursor.update(delta, hud.tray, hud.busy);
    if (hud.busy) return;
    const { worldView, zoom } = this.cameras.main;
    hud.tray.makeWayFor((this.player.x - worldView.x) * zoom, (this.player.y - worldView.y) * zoom);
  }
}
