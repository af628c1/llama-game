// The ranch: the farm, which the rancher can work here, and the pen, where the alpacas are by
// day. Its ground is painted from the map, in soft shapes (see world/ground). Buildings, doors,
// roads, fences, decor and the camera are OutdoorScene's.

import { TILE } from '../config.js';
import * as ranchMap from '../world/ranchMap.js';
import { ranchGround } from '../world/ranchArt.js';
import { groundSolids } from '../world/ground/shapes.js';
import { coveredTiles } from '../world/farmland.js';
import Field from '../world/Field.js';
import FieldCursor from '../world/FieldCursor.js';
import Gate from '../world/Gate.js';
import Herd from '../world/Herd.js';
import AlpacaTag from '../world/AlpacaTag.js';
import OutdoorLife from '../world/OutdoorLife.js';
import PlaceTag from '../world/PlaceTag.js';
import { isHerdIn } from '../state/alpacas.js';
import OutdoorScene from './OutdoorScene.js';

const HERD_HOME = 'run_in_shelter';
const NEAR = 64; // how near a signpost the rancher has to be to read it (px)
const DEEP = 14; // how far from the bank the water glints (px)

export default class RanchScene extends OutdoorScene {
  constructor() {
    super('Ranch', ranchMap);
    this.howTo = '1-9 to switch tools · Click or E to farm and to pet'; // for the controls hint
  }

  buildGround() {
    const { tex, shapes } = ranchGround(this, this.map);
    this.shapes = shapes;
    this.add.image(0, 0, tex).setOrigin(0, 0).setDepth(-1); // below everything that is y-sorted
  }

  dress() {
    const { map, shapes, decor, fences } = this;
    const { penGround, isGrassAt, BODY_SIZE, PEN } = map;
    this.block(groundSolids(shapes, decor.flatMap(({ crossings }) => crossings)));

    this.herd = new Herd(this, this.state, { size: BODY_SIZE, roam: penGround(), isGrassAt });
    this.herdIsIn = isHerdIn(this.state);
    if (!this.herdIsIn) this.herd.settle();
    this.gate = new Gate(this, PEN.gate, !this.herdIsIn);
    this.tag = new AlpacaTag(this);
    this.signTag = new PlaceTag(this);

    this.field = new Field(this, this.state, {
      covered: coveredTiles({ map, shapes, buildings: Object.values(this.placed), decor, fences }),
      wildPlants: new Map(decor.filter(({ tile }) => tile).map(({ tile, picture }) => [tile, picture])),
    });
    this.fieldCursor = new FieldCursor(this, this.field, this.player, this.herd);

    this.life = new OutdoorLife(this, {
      size: BODY_SIZE,
      chimneys: this.chimneys,
      gardens: map.BUTTERFLIES,
      waterTiles: this.openWater(),
    });
  }

  // The tiles of water that is open and deep enough to glint.
  openWater() {
    const flat = this.decor.filter(({ spec }) => spec.flat);
    return this.tilesOf('w').filter(([col, row]) => {
      const [x, y] = [(col + 0.5) * TILE, (row + 0.5) * TILE];
      const isUnder = ({ spec: { size }, left, top }) => x > left && x < left + size[0] && y > top && y < top + size[1];
      return this.shapes.water.at(x, y) > DEEP && !flat.some(isUnder);
    });
  }

  tend(delta, hud) {
    this.life.update(delta);
    this.tendHerd(delta);
    this.gate.update(delta, this.player, this.herd.members.length > 0);
    const animal = this.fieldCursor.update(delta, hud.tray, hud.busy, (member) => this.handle(member, hud));
    this.tag.update(delta, hud.busy ? null : animal);
    const { name, x, y } = this.nearest(this.signs, NEAR) || {};
    this.signTag.update(delta, name, x, y);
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
