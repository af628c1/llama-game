// The ranch: its ground straight from the tile grid, the farm, which the rancher can work
// here, and the pen, where the alpacas are by day. Buildings, doors, roads, fences and the
// camera are OutdoorScene's.

import { TILE } from '../config.js';
import * as ranchMap from '../world/ranchMap.js';
import Field from '../world/Field.js';
import FieldCursor from '../world/FieldCursor.js';
import Gate from '../world/Gate.js';
import Herd from '../world/Herd.js';
import AlpacaTag from '../world/AlpacaTag.js';
import { isHerdIn } from '../state/alpacas.js';
import OutdoorScene from './OutdoorScene.js';

const HERD_HOME = 'run_in_shelter';

export default class RanchScene extends OutdoorScene {
  constructor() {
    super('Ranch', ranchMap);
    this.howTo = '1-9 to switch tools · Click or E to farm and to pet'; // for the controls hint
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
    const { penGround, isGrassAt } = this.map;
    this.herd = new Herd(this, this.state, { size: 'outdoors', roam: penGround(), isGrassAt });
    this.herdIsIn = isHerdIn(this.state);
    if (!this.herdIsIn) this.herd.settle();
    this.gate = new Gate(this, this.map.PEN.gate, !this.herdIsIn);
    this.tag = new AlpacaTag(this);

    this.field = new Field(this, this.state, this.coveredTiles());
    this.fieldCursor = new FieldCursor(this, this.field, this.player, this.herd);
  }

  // The tiles that can't be dug up, as 'col,row': those something stands on, and the pen's.
  coveredTiles() {
    const covered = new Set(this.map.SIGNS.map(({ tile: [col, row] }) => `${col},${row}`));
    const cover = ([firstCol, lastCol], [firstRow, lastRow]) => {
      for (let row = firstRow; row <= lastRow; row++) {
        for (let col = firstCol; col <= lastCol; col++) covered.add(`${col},${row}`);
      }
    };
    const tiles = (from, size) => [Math.floor(from / TILE), Math.ceil((from + size) / TILE) - 1];
    Object.values(this.placed).forEach(({ left, top, width, height }) => cover(tiles(left, width), tiles(top, height)));
    cover(this.map.PEN.cols, this.map.PEN.rows);
    return covered;
  }

  tend(delta, hud) {
    this.tendHerd(delta);
    this.gate.update(delta, this.player, this.herd.members.length > 0);
    const animal = this.fieldCursor.update(delta, hud.tray, hud.busy, (member) => this.handle(member, hud));
    this.tag.update(delta, hud.busy ? null : animal);
    if (hud.busy) return;
    const { worldView, zoom } = this.cameras.main;
    hud.tray.makeWayFor((this.player.x - worldView.x) * zoom, (this.player.y - worldView.y) * zoom);
  }

  // The herd's day, and at dusk its way home into the shelter.
  tendHerd(delta) {
    this.herd.update(delta, this.player);
    if (this.herdIsIn || !isHerdIn(this.state)) return;
    this.herdIsIn = true;
    const { trigger, exit } = this.doors.find(({ building }) => building === HERD_HOME);
    this.herd.goIn([{ x: exit.x, y: exit.y - 4 }, { x: exit.x, y: trigger.y + trigger.h - 2 }]);
  }

  // The rancher has turned to an alpaca: shear it, pet it, or else have a look at it.
  handle(member, hud) {
    const { player, herd } = this;
    if (herd.canTouch(player, member)) {
      player.turnTowards(member.alpaca);
      const fleece = this.state.player.held.tool === 'shears' && herd.shear(member, player);
      if (fleece) hud.notice.show(`${fleece.grade} fleece · ${fleece.kg} kg`);
      if (fleece || herd.pet(member, player)) return;
    }
    hud.showAlpaca(member.id);
  }
}
