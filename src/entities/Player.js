// The rancher the player controls. Owns the feet hitbox that physics moves, the art and
// shadow drawn from it, and how input turns into movement. Keeping this in its own class
// means later entities (alpacas, NPCs) can follow the same shape, and player behaviour
// grows here rather than bloating the scenes.

import { INTERIOR_CHARACTER, PLAYER_SPEED, JUMP } from '../config.js';
import { RANCHER_TEX, chosenRancher, wornOutfit } from '../world/rancherArt.js';
import { paceToday } from '../state/meals.js';
import RancherSprite from './RancherSprite.js';

// The hitbox is a small box at the feet (size outdoors), so movement feels grounded and the
// upper body can overlap walls, roofs and shorelines.
const FEET = { w: 8, h: 4 };

const FACINGS = ['up', 'down', 'left', 'right'];

// Where to look for a free spot: in this many directions, every `step` pixels up to `most`.
const NEARBY = { step: 4, most: 160, turns: 16 };

export default class Player {
  // (x, y) is where the feet stand, in world pixels. Indoors the rancher is bigger.
  constructor(scene, x, y, { indoors = false, facing = 'down' } = {}) {
    const { scale, speedScale } = indoors ? INTERIOR_CHARACTER : { scale: 1, speedScale: 1 };
    this.scene = scene;
    this.scale = scale;
    this.speed = PLAYER_SPEED * speedScale;
    this.facing = facing;

    // Physics only ever moves the feet. Their position is the rancher's place on the
    // ground: what the camera follows, what collides, and what depth sorting compares.
    this.feet = scene.add.zone(x, y, FEET.w * scale, FEET.h * scale).setOrigin(0.5, 1);
    scene.physics.add.existing(this.feet);
    this.feet.body.setCollideWorldBounds(true);

    // The shadow stays on the ground; the rancher rises above it during a hop.
    const size = indoors ? 'indoors' : 'outdoors';
    this.shadow = scene.add.image(x, y, RANCHER_TEX.shadow(size)).setOrigin(0.5, 1).setAlpha(0.25);
    this.sprite = new RancherSprite(scene, x, y, chosenRancher(scene), size);

    // The ground velocity being asked for. Scenes read this for "walking up into a
    // door"; the body's own velocity is zeroed by whatever wall it is pressed against.
    this.vx = 0;
    this.vy = 0;

    // The hop: time in the air, and the resulting height above the ground. It is purely
    // vertical — nothing in it ever touches vx/vy.
    this.airborne = false;
    this.airTime = 0;
    this.z = 0;
    this.jumpBuffer = 0;

    // Input: arrow keys and WASD both drive movement; Space hops.
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keys = scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    // Caught as an event rather than polled, so even a tap shorter than a frame counts.
    this.cursors.space.on('down', () => { this.jumpBuffer = JUMP.bufferMs; });

    this.syncArt();
  }

  // Where the feet stand right now.
  get x() { return this.feet.body.center.x; }
  get y() { return this.feet.body.bottom; }

  // `frozen` stops the rancher and ignores input (used while the screen is faded out).
  update(delta, frozen = false) {
    let dx = 0;
    let dy = 0;
    if (!frozen) {
      if (this.cursors.left.isDown || this.keys.left.isDown) dx -= 1;
      if (this.cursors.right.isDown || this.keys.right.isDown) dx += 1;
      if (this.cursors.up.isDown || this.keys.up.isDown) dy -= 1;
      if (this.cursors.down.isDown || this.keys.down.isDown) dy += 1;
    }

    const walking = dx !== 0 || dy !== 0;
    if (walking) {
      // A held direction always steers at full speed, on the ground or in the air.
      // Normalized so moving diagonally isn't faster than moving straight.
      const len = Math.hypot(dx, dy);
      const speed = this.speed * paceToday(this.scene.registry.get('state'));
      this.vx = (dx / len) * speed;
      this.vy = (dy / len) * speed;

      this.facing = this.turnTo(dx, dy);
    } else if (!this.airborne || frozen) {
      this.vx = 0;
      this.vy = 0;
    }
    // Otherwise: in the air with nothing held. Momentum carries — vx/vy stay exactly as
    // they were at takeoff until the rancher lands or steers.
    this.feet.body.setVelocity(this.vx, this.vy);

    this.updateHop(delta, frozen);
    this.syncArt(delta, walking);
  }

  // Which way to face when going (dx, dy). On a diagonal that is one of two ways: the one
  // they are facing already, if it is one of them, so that they don't turn for a moment's
  // sidestep.
  turnTo(dx, dy) {
    const across = dx < 0 ? 'left' : 'right';
    const along = dy < 0 ? 'up' : 'down';
    if (dy === 0 || (dx !== 0 && this.facing === across)) return across;
    return along;
  }

  // Look at something that is at (x, y).
  turnTowards({ x, y }) {
    const [dx, dy] = [x - this.x, y - this.y];
    if (Math.abs(dx) >= Math.abs(dy)) this.facing = dx < 0 ? 'left' : 'right';
    else this.facing = dy < 0 ? 'up' : 'down';
  }

  // Taking off and landing are instant and never touch the ground velocity: no wind-up,
  // no slow-down in the air, no pause on landing.
  updateHop(delta, frozen) {
    if (frozen) this.jumpBuffer = 0;

    if (this.airborne) {
      this.airTime += delta;
      if (this.airTime >= JUMP.durationMs) {
        this.airborne = false;
        this.z = 0;
      } else {
        this.z = this.heightAt(this.airTime);
      }
    }

    if (!this.airborne && this.jumpBuffer > 0) {
      this.airborne = true;
      this.airTime = 0;
      this.jumpBuffer = 0;
    } else {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - delta);
    }
  }

  // How high the rancher is `airTime` milliseconds into a hop: a parabola from the
  // ground, up to full height at mid-air, back to the ground.
  heightAt(airTime) {
    const t = airTime / JUMP.durationMs;
    return 4 * JUMP.height * this.scale * t * (1 - t);
  }

  // Draw the rancher where physics has put the feet. Depth is the feet's y (not the
  // lifted art's), so a hop never changes what the rancher is in front of or behind.
  syncArt(delta = 0, walking = false) {
    const { x, y, facing, airborne } = this;
    this.sprite.outfit = wornOutfit(this.scene); // a new poncho is put on right there in the shop
    this.sprite.update(delta, { facing, walking, airborne });
    this.sprite.art.setPosition(x, y - this.z).setDepth(y);
    this.shadow.setPosition(x, y + this.scale).setDepth(y - 0.1);
  }

  // Put the rancher somewhere else, standing still.
  placeAt(x, y) {
    this.feet.body.reset(x, y);
    this.vx = 0;
    this.vy = 0;
    this.syncArt();
  }

  // The rancher as a save file keeps them: where the feet stand, which way they face,
  // and how far into a hop they are. (They are always standing still when the game is
  // saved, because the menu holds them still.)
  save() {
    return {
      x: this.x,
      y: this.y,
      facing: this.facing,
      airborne: this.airborne,
      airTime: this.airTime,
    };
  }

  // Put the rancher back as save() found them. `solids` is the scene's group of things
  // that block the way: if the world has changed since the save was made and something
  // stands there now, they go to the nearest spot that is free. Without one nearby they stay
  // where they are. Returns whether they were moved.
  load({ x, y, facing, airborne, airTime }, solids) {
    const spot = this.freeSpotNear(x, y, solids);
    if (!spot) return false;
    this.placeAt(...spot);
    if (FACINGS.includes(facing)) this.facing = facing;
    if (airborne === true && airTime >= 0 && airTime < JUMP.durationMs) {
      this.airborne = true;
      this.airTime = airTime;
      this.z = this.heightAt(airTime);
    }
    this.syncArt();
    return true;
  }

  // The spot nearest to (x, y) to stand at, or null if there is none near it.
  freeSpotNear(x, y, solids) {
    if (this.canStandAt(x, y, solids)) return [x, y];
    for (let far = NEARBY.step; far <= NEARBY.most; far += NEARBY.step) {
      for (let turn = 0; turn < NEARBY.turns; turn++) {
        const angle = Math.PI * (0.5 + (2 * turn) / NEARBY.turns); // below it first
        const spot = [Math.round(x + Math.cos(angle) * far), Math.round(y + Math.sin(angle) * far)];
        if (this.canStandAt(...spot, solids)) return spot;
      }
    }
    return null;
  }

  // Would the feet, standing at (x, y), be on the map and clear of everything solid?
  // Standing right up against a wall is fine: only being more than a pixel inside counts.
  canStandAt(x, y, solids) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const { width, height } = this.feet.body;
    const left = x - width / 2;
    const right = x + width / 2;
    const top = y - height;

    const { bounds } = this.scene.physics.world;
    const slack = 0.01; // the edge of the map itself is a fine place to stand
    if (left < bounds.left - slack || right > bounds.right + slack
      || top < bounds.top - slack || y > bounds.bottom + slack) {
      return false;
    }
    return !solids.getChildren().some(({ body }) => (
      right - 1 > body.left && left + 1 < body.right && y - 1 > body.top && top + 1 < body.bottom
    ));
  }
}
