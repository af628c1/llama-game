// The town: soft-edged paths and water on terraces, the crops on the planting terraces, names
// over the doors, and the notice board to read. The layout is world/townMap.js and the art is
// described by assets/town.json. Buildings, doors, roads, decor and the camera are
// OutdoorScene's.

import { TILE, CROPS } from '../config.js';
import * as townMap from '../world/townMap.js';
import { groundTexture, groundSolids } from '../world/softGround.js';
import { TOWN_TEX } from '../world/townArt.js';
import { FARM_TEX, cropFrame } from '../world/farmArt.js';
import { bodyOverlaps } from '../world/rects.js';
import OutdoorLife from '../world/OutdoorLife.js';
import PlaceTag from '../world/PlaceTag.js';
import UseKey from '../world/UseKey.js';
import OutdoorScene from './OutdoorScene.js';

// How near a building the rancher has to be to see its name, and how deep the strip in
// front of a door is that counts as trying it (px).
const NEAR = 44;
const DOORSTEP = 5;

// A piece of decor: the notice board.
const BOARD = { decor: 'board', name: 'Notice board' };

// What a door says until there is a room behind it.
const SHUT = 'Not open yet';
const NOBODY = 'Nobody home';
const SHUT_MS = 1500;

// The crops in the town's beds are ripe by this day of the season, and stand this far apart
// (px).
const BEDS = { ripeByDay: 20, spacing: 29 };

export default class TownScene extends OutdoorScene {
  constructor() {
    super('Town', townMap);
  }

  buildGround() {
    this.art = this.cache.json.get('town');
    this.add.image(0, 0, groundTexture(this, 'town', this.map, this.art.ground))
      .setOrigin(0, 0)
      .setDepth(-1); // below everything that is y-sorted
    this.block(groundSolids(this.map, this.art.ground));
  }

  dress() {
    this.buildPlaces();
    this.decor.forEach((piece) => {
      const { id, spec, left, top } = piece;
      if (id === BOARD.decor) this.addBoard(piece);
      (spec.bedsPx || []).forEach(([x0, x1, y], i) => this.plantRow(left + x0, left + x1, top + y, i));
    });
    this.map.CROP_ROWS.forEach(([x0, x1, y, which]) => this.plantRow(x0 * TILE, x1 * TILE, y * TILE, which));

    this.useKey = new UseKey(this);
    this.howTo = 'Click or E to read the notice board'; // for the controls hint
    this.tag = new PlaceTag(this);
    this.tried = { place: null, ms: 0 }; // the shut door the rancher last tried, and how long ago

    this.life = new OutdoorLife(this, {
      size: this.map.BODY_SIZE,
      clockAt: this.clockAt(),
      chimneys: this.chimneys,
      gardens: this.map.BUTTERFLIES,
      waterTiles: this.tilesOf('w'),
    });
  }

  // A notice board: read by clicking on it, or with E from close by.
  addBoard({ picture, left, top, solids: [foot] }) {
    const use = () => this.scene.get('Hud').readNotices();
    picture.setInteractive({ pixelPerfect: true, useHandCursor: true }).on('pointerdown', use);
    this.places.push({ name: BOARD.name, bounds: foot, x: left + picture.width / 2, y: top, use });
  }

  // The town farms too: its beds hold what is in season, further along as it goes by. A row
  // runs from x0 to x1 and stands on y.
  plantRow(x0, x1, y, which) {
    const { season, day } = this.state.time.date;
    const { frameSize: [frameW, frameH], ySortLineY } = this.cache.json.get('farm').crops;
    const crop = this.map.SEASON_CROPS[season][which];
    const ripe = CROPS[crop].phases.length;
    const phase = Math.min(ripe, Math.max(1, Math.floor((day / BEDS.ripeByDay) * ripe)));
    const gaps = Math.floor((x1 - x0) / BEDS.spacing);
    for (let n = 0; n <= gaps; n++) {
      const x = x0 + ((x1 - x0) * n) / gaps;
      this.add.image(Math.round(x - frameW / 2), y - ySortLineY, FARM_TEX.crop(crop), cropFrame(crop, phase, 'healthy'))
        .setOrigin(0, 0)
        .setDepth(y);
    }
  }

  clockAt() {
    const hall = Object.values(this.placed).find((b) => b.clockAt);
    return hall && {
      x: hall.left + hall.clockAt.x, y: hall.top + hall.clockAt.y, scale: hall.scale, depth: hall.top + hall.sortY + 0.1,
    };
  }

  // Each building as a place: what it is called, where its name goes, and its doorstep. (Signposts
  // are places too, and so is the notice board, which can be used: see addBoard().)
  buildPlaces() {
    const buildings = this.map.BUILDINGS.map(({ id, name }) => {
      const { left, top, width, height, door, solids: [walls] } = this.placed[id];
      const bounds = { x: left + walls.x, y: top + walls.y, w: walls.w, h: walls.h };
      const place = { name, bounds, x: left + width / 2, y: top + height / 2 };
      if (door) {
        place.x = left + door.x + door.w / 2;
        place.y = top + door.y - 8;
        const opens = this.doors.some((d) => d.building === id);
        if (!opens) {
          place.doorstep = { x: left + door.x, y: bounds.y + bounds.h, w: door.w, h: DOORSTEP };
          this.outline(place.doorstep);
        }
      }
      return place;
    });
    this.places = [...buildings, ...this.signs];
  }

  tend(delta, hud) {
    this.life.update(delta);

    const { player, tried } = this;
    const pressedUse = this.useKey.pressed(hud.busy);
    tried.ms += delta;
    if (!hud.busy && player.vy < 0) {
      const shut = this.places.find((p) => p.doorstep && bodyOverlaps(player.feet.body, p.doorstep));
      if (shut) Object.assign(tried, { place: shut, ms: 0 });
    }
    if (tried.place && tried.ms < SHUT_MS) {
      this.tag.update(delta, tried.place.name ? SHUT : NOBODY, tried.place.x, tried.place.y);
      return;
    }

    const near = this.nearest(this.places.filter((p) => p.name), NEAR);
    if (!near) {
      this.tag.update(delta, null);
      return;
    }
    this.tag.update(delta, near.name, near.x, near.y);
    if (pressedUse && near.use) near.use();
  }
}
