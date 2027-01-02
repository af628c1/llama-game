// What the outdoor maps have in common. It places the buildings as depth-sorted sprites
// with the collision their art describes, wires up the doors that lead indoors and the
// roads that lead to the other maps, puts up the fences and signposts, and follows the
// rancher with an integer-zoomed camera.
//
// A map is a module like world/ranchMap.js. The scene for one extends this class, lays its
// ground in buildGround(), adds whatever else it has in dress(), and does what needs doing
// every frame in tend().

import { TILE, TEX, INTERIORS, HOME_INTERIOR, FADE, pickZoom } from '../config.js';
import { buildingList, placeBuildings } from '../world/buildings.js';
import { interiorKey } from '../world/interiors.js';
import { boxFromRect, bodyOverlaps } from '../world/rects.js';
import { fencePieces } from '../world/decor.js';
import { TOWN_TEX } from '../world/townArt.js';
import Player from '../entities/Player.js';

// Sign label size in world pixels (it is rendered at screen resolution — see applyZoom).
const LABEL_FONT_PX = 6;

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

    this.buildGround();
    this.buildBuildings();
    this.buildDoors();
    this.buildRoads();
    this.buildFences();
    this.buildSigns();

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const { x, y, facing } = this.arrival(fromBuilding, fromMap);
    this.player = new Player(this, x, y, { facing });
    this.dress();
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
      const draw = (sortY) => this.add.image(left, top, id)
        .setOrigin(0, 0)
        .setScale(spec.scale)
        .setDepth(top + sortY);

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
    });
  }

  // Fences are the town's art (assets/town.json), wherever they stand.
  buildFences() {
    fencePieces(this.map, this.cache.json.get('town')).forEach(({ kind, frame, crop, left, top, depth, solids }) => {
      const image = this.add.image(left, top, TOWN_TEX.fence(kind), frame).setOrigin(0, 0).setDepth(depth);
      if (crop) image.setCrop(crop.x, 0, crop.w, image.height);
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

  // Wooden signposts at the road exits, each with a floating label.
  buildSigns() {
    this.labels = this.map.SIGNS.map(({ tile: [col, row], label }) => {
      const x = (col + 0.5) * TILE;
      const y = (row + 1) * TILE - 4;
      this.add.image(x, y, TEX.sign).setOrigin(0.5, 1).setDepth(y);

      const text = this.add.text(x, y - 25, label, {
        fontFamily: 'monospace',
        color: '#3b2a17',
        backgroundColor: '#f3ead6',
      });
      text.setOrigin(0.5, 1);
      text.setDepth(y + 1);
      return text;
    });
  }

  // With ?debug in the URL, show where a trigger is.
  outline({ x, y, w, h }) {
    if (!this.physics.world.drawDebug) return;
    this.add.rectangle(x + w / 2, y + h / 2, w, h).setStrokeStyle(1, 0x00ff66).setDepth(1e6);
  }

  // Keep the camera on a whole-number zoom so the pixel art stays crisp. Text is the one
  // thing that shouldn't be blown up as chunky pixels, so labels are typeset at screen
  // resolution and scaled back down by the zoom.
  applyZoom() {
    const { width, height } = this.scale.gameSize;
    const zoom = pickZoom(width, height, this.map.WORLD_WIDTH, this.map.WORLD_HEIGHT);
    this.cameras.main.setZoom(zoom);

    this.labels.forEach((text) => {
      text.setFontSize(LABEL_FONT_PX * zoom);
      text.setPadding(3 * zoom, 2 * zoom);
      text.setScale(1 / zoom);
    });
  }

  update(time, delta) {
    const hud = this.scene.get('Hud');
    this.player.update(delta, hud.busy);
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
