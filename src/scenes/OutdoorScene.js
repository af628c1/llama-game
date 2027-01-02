// What the outdoor maps have in common. It places the buildings as depth-sorted sprites
// with the collision their art describes, wires up the doors that lead indoors and the
// roads that lead to the other maps, puts up the fences and the decor, and follows the
// rancher with an integer-zoomed camera.
//
// A map is a module like world/ranchMap.js. The scene for one extends this class, lays its
// ground in buildGround(), adds whatever else it has in dress(), and does what needs doing
// every frame in tend().

import { TILE, INTERIORS, HOME_INTERIOR, FADE, pickZoom } from '../config.js';
import { buildingList, placeBuildings } from '../world/buildings.js';
import { interiorKey } from '../world/interiors.js';
import { boxFromRect, bodyOverlaps } from '../world/rects.js';
import { decorArt, decorPieces, decorTexture, fencePieces } from '../world/decor.js';
import SeeThrough from '../world/SeeThrough.js';
import Player from '../entities/Player.js';

// A road is left within this many pixels of the edge of the map, and arrived on this far
// inside it.
const ROAD_END = 6;
const ROAD_ARRIVAL = 28;

export default class OutdoorScene extends Phaser.Scene {
  constructor(key, map) {
    super(key);
    this.map = map;
  }

  // `fromBuilding` is set when the rancher has just walked out of that building's door,
  // `fromMap` when they have come by road from that scene's map, and `rancher` when a
  // saved game is being loaded: the rancher as Player.save() gave them.
  create({ fromBuilding, fromMap, rancher } = {}) {
    const { WORLD_WIDTH, WORLD_HEIGHT } = this.map;
    this.state = this.registry.get('state');

    // Everything the rancher bumps into: water, walls, buildings...
    this.solids = this.physics.add.staticGroup();
    this.canHide = []; // and what they could get lost behind: see SeeThrough.js

    this.buildGround();
    this.buildBuildings();
    this.buildDoors();
    this.buildRoads();
    this.buildFences();
    this.buildDecor();

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const { x, y, facing } = this.arrival(fromBuilding, fromMap);
    this.player = new Player(this, x, y, { size: this.map.BODY_SIZE, facing });
    this.dress();
    this.seeThrough = new SeeThrough(this.canHide);
    if (rancher) this.player.load(rancher, this.solids);
    this.physics.add.collider(this.player.feet, this.solids);

    // The camera follows the feet, so it doesn't bob when the rancher hops.
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player.feet, true, 0.1, 0.1);
    this.cameras.main.roundPixels = true;

    this.applyZoom();
    this.scale.on('resize', this.applyZoom, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.applyZoom, this));
  }

  // For the maps to fill in. tend() is called every frame with (delta, hud), also while the
  // HUD is busy and the rancher is held still.
  buildGround() {}
  dress() {}
  tend() {}

  hasBuilding(id) {
    return this.map.BUILDINGS.some((building) => building.id === id);
  }

  // Where the rancher starts: at the door or the road they came by, or else at the map's
  // spawn tile.
  arrival(fromBuilding, fromMap) {
    const door = this.doors.find((d) => d.building === fromBuilding);
    if (door) return door.exit;
    const road = this.roads.find((r) => r.to === fromMap);
    if (road) return road.arrival;
    const [col, row] = this.map.SPAWN.tile;
    return { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE, facing: 'down' };
  }

  // Where the rancher is, for a save file (see state/PlayerState.js): starting this scene
  // again with `data` and `rancher` puts them right back.
  savePlace() {
    return { scene: this.scene.key, data: {}, name: this.map.NAME, rancher: this.player.save() };
  }

  // An invisible static body, given by its top-left corner and size in world pixels.
  addSolid(left, top, width, height) {
    const body = this.add.rectangle(left + width / 2, top + height / 2, width, height);
    body.setVisible(false);
    this.solids.add(body);
  }

  block(boxes) {
    boxes.forEach(({ x, y, w, h }) => this.addSolid(x, y, w, h));
  }

  // Draw the buildings and block their solid parts. Depth is a building's y-sort line in
  // world space, so the rancher (whose depth is their feet) passes behind it when standing
  // above that line and in front when below.
  buildBuildings() {
    const { json } = this.cache;
    this.placed = placeBuildings(this.map, buildingList(json.get('manifest'), json.get('town')));

    Object.values(this.placed).forEach((spec) => {
      const { id, left, top } = spec;
      const images = [];
      const draw = (sortY) => {
        const image = this.add.image(left, top, id)
          .setOrigin(0, 0)
          .setScale(spec.scale)
          .setDepth(top + sortY);
        images.push(image);
        return image;
      };

      if (spec.frontPx) {
        // Walk-in building: a backdrop that characters inside stand in front of, with
        // the roof and posts drawn again on top of them.
        draw(spec.backSortY);
        spec.frontPx.forEach(([x0, y0, x1, y1]) => {
          draw(spec.sortY).setCrop(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
        });
      } else {
        draw(spec.sortY);
      }

      spec.solids.forEach(({ x, y, w, h }) => this.addSolid(left + x, top + y, w, h));
      if (spec.hides) {
        const { x, y, w, h } = spec.hides;
        this.canHide.push({ images, hides: { x: left + x, y: top + y, w, h }, depth: top + spec.sortY });
      }
    });
  }

  // The art the map's decor and fences are in: see decorArt().
  get decorArt() {
    return decorArt(...this.map.ART.map((key) => this.cache.json.get(key)));
  }

  buildFences() {
    this.fences = fencePieces(this.map, this.decorArt);
    this.fences.forEach(({ spec, frame, left, top, depth, solids }) => {
      this.add.image(left, top, decorTexture(spec), frame).setOrigin(0, 0).setDepth(depth);
      this.block(solids);
    });
  }

  // Doors into interiors. Each interior's spec says which building it belongs to, where
  // on that building's PNG the doorway trigger is, and where the rancher reappears on the
  // way back out — all in the PNG's pixels, converted here to the placed building.
  buildDoors() {
    this.doors = [];
    Object.keys(INTERIORS).forEach((interior) => {
      const link = this.cache.json.get(interiorKey(interior)).exteriorLink;
      const at = this.placed[link.building];
      if (!at) return; // that building isn't on this map

      const [exitX, exitY] = link.exitSpawnFeet;
      const door = {
        interior,
        building: link.building,
        trigger: boxFromRect(link.entryTrigger, at.scale, at.left, at.top),
        exit: { x: at.left + exitX * at.scale, y: at.top + exitY * at.scale, facing: link.exitFacing },
      };
      this.doors.push(door);
      this.outline(door.trigger);
    });
  }

  // Roads to the other maps: where each is walked off the edge, and where someone coming
  // the other way arrives on it.
  buildRoads() {
    const { EXITS, WORLD_HEIGHT } = this.map;
    this.roads = EXITS.map(({ to, edge, cols: [first, last] }) => {
      const down = edge === 'bottom';
      const x = first * TILE;
      const w = (last + 1 - first) * TILE;
      const road = {
        to,
        out: down ? 1 : -1, // which way is out, as a direction of y
        trigger: { x, y: down ? WORLD_HEIGHT - ROAD_END : 0, w, h: ROAD_END },
        arrival: {
          x: x + w / 2,
          y: down ? WORLD_HEIGHT - ROAD_ARRIVAL : ROAD_ARRIVAL,
          facing: down ? 'up' : 'down',
        },
      };
      this.outline(road.trigger);
      return road;
    });
  }

  // Everything else that stands or lies about, as `this.decor`: each piece (see decorPieces())
  // with its picture. The signposts among it are `this.signs`: places with what they say for a
  // name.
  buildDecor() {
    this.decor = decorPieces(this.map, this.decorArt).map((piece) => ({ ...piece, picture: this.addDecor(piece) }));
    this.signs = this.decor.filter(({ sign }) => sign).map(({ sign, spec, left, top, solids: [foot] }) => ({
      name: sign, bounds: foot, x: left + spec.size[0] / 2, y: top,
    }));
  }

  addDecor({ spec, left, top, flip, depth, solids, hides }) {
    const { frames, frameMs } = spec;
    const tex = decorTexture(spec);
    const sprite = frames ? this.add.sprite(left, top, tex) : this.add.image(left, top, tex);
    sprite.setOrigin(0, 0).setFlipX(flip).setDepth(depth);
    if (frames) {
      if (!this.anims.exists(tex)) {
        this.anims.create({
          key: tex,
          frames: this.anims.generateFrameNumbers(tex, { start: 0, end: frames - 1 }),
          duration: frames * frameMs,
          repeat: -1,
        });
      }
      sprite.play(tex);
    }
    this.block(solids);
    if (hides) this.canHide.push({ images: [sprite], hides, depth });
    return sprite;
  }

  // Where smoke comes out of the chimneys: [{ x, y, depth }].
  get chimneys() {
    return Object.values(this.placed).filter((b) => b.smokeFrom).map((b) => ({
      x: b.left + b.smokeFrom.x, y: b.top + b.smokeFrom.y, depth: b.top + b.sortY + 0.5,
    }));
  }

  // The [col, row] of every tile with that letter on the map's grid.
  tilesOf(letter) {
    return this.map.GRID.flatMap((line, row) => (
      [...line].flatMap((ch, col) => (ch.toLowerCase() === letter ? [[col, row]] : []))
    ));
  }

  // The nearest of some places that is less than `within` px from the rancher's feet, or null. A
  // place has a name to show, over (x, y), and the `bounds` of what stands there.
  nearest(places, within) {
    const { body } = this.player.feet;
    const near = places.map((place) => {
      const { x, y, w, h } = place.bounds;
      const dx = Math.max(x - body.right, body.left - (x + w), 0);
      const dy = Math.max(y - body.bottom, body.top - (y + h), 0);
      return { place, away: Math.hypot(dx, dy) };
    }).filter(({ away }) => away < within).sort((a, b) => a.away - b.away);
    return near.length > 0 ? near[0].place : null;
  }

  // With ?debug in the URL, show where a trigger is.
  outline({ x, y, w, h }) {
    if (!this.physics.world.drawDebug) return;
    this.add.rectangle(x + w / 2, y + h / 2, w, h).setStrokeStyle(1, 0x00ff66).setDepth(1e6);
  }

  // Keep the camera on a whole-number zoom so the pixel art stays crisp.
  applyZoom() {
    const { width, height } = this.scale.gameSize;
    this.cameras.main.setZoom(pickZoom(width, height, this.map.WORLD_WIDTH, this.map.WORLD_HEIGHT));
  }

  update(time, delta) {
    const hud = this.scene.get('Hud');
    this.player.update(delta, hud.busy);
    this.seeThrough.update(delta, this.player);
    this.tend(delta, hud);
    if (hud.busy) return;

    // 2:00 am: the rancher passes out, and wakes up at home the next morning.
    if (this.state.time.mustSleep) {
      hud.fadeThrough(() => {
        this.state.nextDay();
        this.scene.start('Interior', { id: HOME_INTERIOR, wake: true });
      }, FADE.sleepHoldMs);
      return;
    }

    const { vy, feet } = this.player;

    // Walking up into a doorway goes inside.
    const door = vy < 0 && this.doors.find((d) => bodyOverlaps(feet.body, d.trigger));
    if (door) {
      hud.fadeThrough(() => this.scene.start('Interior', { id: door.interior }));
      return;
    }

    // Walking off the end of a road goes on to the next map.
    const road = this.roads.find((r) => vy * r.out > 0 && bodyOverlaps(feet.body, r.trigger));
    if (road) {
      hud.fadeThrough(() => this.scene.start(road.to, { fromMap: this.scene.key }));
    }
  }
}
