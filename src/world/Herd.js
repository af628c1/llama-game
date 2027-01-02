// The player's alpacas in a scene, out in the pen or in the shed: walking about, grazing and
// resting, coming to eat, going in for the night, and being petted or shorn. What is true of
// them is in the game state (state/alpacas.js); where they are standing is not worth saving, so
// it is made up anew each time the rancher arrives.

import { TEX } from '../config.js';
import { canGraze, herdOf, lookAt, pet, shear } from '../state/alpacas.js';
import Alpaca, { apart } from '../entities/Alpaca.js';
import AlpacaSprite from '../entities/AlpacaSprite.js';
import { ALPACA_TEX, fleeceTexture, woolTints } from './alpacaArt.js';
import { TAG_TOP } from './AlpacaTag.js';

// By the size they are drawn in, in pixels:
//   speed  per second, at a stroll
//   room   how near the rancher can come before one steps aside
//   apart  how far apart they like to stand
//   reach  how far from the rancher's feet one can be and still be petted...
//   ahead  ...measured from this far in front of them
//   body   how wide one is to click on
//   nose   how far its nose is from its feet when it grazes, sideways
const SIZES = {
  small: { speed: 24, room: 13, apart: 30, reach: 21, ahead: 11, body: 24, nose: 15 },
  big: { speed: 44, room: 25, apart: 46, reach: 42, ahead: 22, body: 42, nose: 22 },
};

// What they do once they have got somewhere: how often, and for how many seconds.
const PASTIMES = {
  grazing: { graze: [5, 5, 11], idle: [3, 2, 5], lie: [1.5, 9, 20] }, // on a good day, on the grass
  waiting: { idle: [4, 3, 7], lie: [2, 9, 20] }, // when there is nothing to graze
  sleeping: { sleep: [6, 15, 40], lie: [3, 8, 16], idle: [0.5, 3, 6] },
};
const EAT_MS = [9000, 16000];
const DRINK_MS = [4000, 7000];

const BARE = 0.25; // how often they'll settle where there is no grass, when they could graze

const HAPPY = 3; // with this many hearts, they like to come and see the rancher
const COMES = { chance: 0.4, from: 170 }; // how often, and from how far off at most
const NEARBY = 3; // how near they have to get for it to be worth it: this many times `reach`
const HURRY = 1.7; // on their way in, or to the hay
const ONE_BY_ONE_MS = 650; // between one setting off and the next
const FADE_MS = 350;
const EFFECT_DEPTH = 9.5e5; // over everything in the scene, name tags and all

const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export default class Herd {
  // `place` says where they are, in the scene's pixels:
  //   size    'small' or 'big'
  //   roam    the box they keep to, with nothing in the way in it
  //   isGrassAt(x, y)   is there something to graze? (optional)
  //   rest, eat, drink   spots for that: [{ x, y, facing }] (optional)
  //   wayIn   the spots to pass on the way in through a door, the first being outside it
  constructor(scene, state, place) {
    this.scene = scene;
    this.state = state;
    this.place = place;
    this.size = SIZES[place.size];
    this.members = [];

    // Tufts that fly when one is shorn.
    this.tufts = scene.add.particles(0, 0, TEX.speck, {
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-9, -16, 18, 12) },
      lifespan: 520,
      speed: { min: 15, max: 50 },
      angle: { min: 200, max: 340 },
      gravityY: 130,
      scale: [2, 2, 3],
      emitting: false,
    }).setDepth(EFFECT_DEPTH);
  }

  // Put them all in place, as if they had been there for a while.
  settle() {
    const spots = [...(this.place.rest || [])];
    herdOf(this.state).forEach((id) => {
      const spot = spots.shift() || this.freeSpot() || this.randomSpot();
      const member = this.add(id, spot);
      this.pass(member, spot.facing || (Math.random() < 0.5 ? 'left' : 'right'), Math.random());
    });
  }

  // Have them come in, one after the other.
  comeIn() {
    const { wayIn, rest = [] } = this.place;
    herdOf(this.state).forEach((id, i) => {
      const member = this.add(id, { ...wayIn[0], facing: 'up' });
      member.isPassing = true;
      member.art.setAlpha(0);
      this.scene.time.delayedCall(i * ONE_BY_ONE_MS, () => {
        this.fade(member, 1);
        member.alpaca.walk(wayIn.slice(1), () => {
          member.isPassing = false;
          const { x, y, facing } = rest[i] || this.freeSpot() || this.randomSpot();
          member.alpaca.walk([{ x, y }], () => this.pass(member, facing), HURRY);
        }, HURRY);
      });
    });
  }

  // Have them go out of sight, one after the other, by way of `path`.
  goIn(path) {
    const [door] = path;
    [...this.members]
      .sort((a, b) => apart(a.alpaca, door) - apart(b.alpaca, door))
      .forEach((member, i) => {
        member.isPassing = true;
        this.scene.time.delayedCall(i * ONE_BY_ONE_MS, () => {
          member.alpaca.walk(path, () => this.fade(member, 0, () => this.remove(member)), HURRY);
        });
      });
  }

  add(id, { x, y, facing }) {
    const look = lookAt(this.state, id);
    const { speed, room } = this.size;
    const member = {
      id,
      look,
      alpaca: new Alpaca(id, { x, y, facing, speed, room, roam: this.place.roam }),
      art: new AlpacaSprite(this.scene, x, y, this.place.size, look, Math.random() * 9000),
      isPassing: false, // through a door: it minds nobody then, and nobody can touch it
    };
    this.members.push(member);
    return member;
  }

  remove(member) {
    member.art.destroy();
    this.members = this.members.filter((other) => other !== member);
  }

  fade({ art }, to, then) {
    this.scene.tweens.addCounter({
      from: 1 - to,
      to,
      duration: FADE_MS,
      onUpdate: (tween) => art.setAlpha(tween.getValue()),
      onComplete: then,
    });
  }

  // --- What they get up to ---------------------------------------------------------------

  // Called every frame, with the rancher (entities/Player.js).
  update(delta, rancher) {
    this.members.forEach((member) => {
      const { alpaca, art, isPassing } = member;
      alpaca.update(delta, isPassing ? null : rancher);
      if (alpaca.isIdle && !isPassing) this.goOn(member, rancher);
      art.update(delta, { facing: alpaca.facing, pose: alpaca.pose });
      art.place(Math.round(alpaca.x), Math.round(alpaca.y));
    });
  }

  // One has nothing to do: have it stay a while, or go somewhere else first.
  goOn(member, rancher) {
    const { alpaca, look } = member;
    const mother = this.members.find(({ id }) => look.isCria && id === look.parents.damId);
    const isStray = mother && apart(alpaca, mother.alpaca.goal) > this.size.apart * 1.6;
    if (isStray && this.visit(member, mother.alpaca.goal)) return;

    const far = apart(alpaca, rancher);
    const isNear = far < (COMES.from * this.size.speed) / SIZES.small.speed;
    if (look.hearts >= HAPPY && !this.isNight && isNear && Math.random() < COMES.chance) {
      if (far <= this.size.reach) {
        alpaca.stay('idle', this.between([2000, 5000]));
        alpaca.turnTo(rancher);
        return;
      }
      if (this.visit(member, rancher)) return;
    }
    const spot = Math.random() < (this.isNight ? 0.15 : 0.7) && this.freeSpot(member);
    if (spot) alpaca.walk([spot], () => this.pass(member));
    else this.pass(member);
  }

  // Spend some time where it is. `done` is how much of it has gone by already.
  pass({ alpaca }, facing = alpaca.facing, done = 0) {
    const grassy = this.sideToGraze(alpaca, facing);
    let pastimes = grassy ? PASTIMES.grazing : PASTIMES.waiting;
    if (this.isNight) pastimes = PASTIMES.sleeping;
    const entries = Object.entries(pastimes);
    let roll = Math.random() * entries.reduce((sum, [, [weight]]) => sum + weight, 0);
    const [pose, [, from, to]] = entries.find(([, [weight]]) => { roll -= weight; return roll < 0; }) || entries[0];
    alpaca.stay(pose, this.between([from, to]) * 1000 * (1 - done), pose === 'graze' ? grassy : facing);
  }

  // Which way one turns to graze where it is: rather the way it faces, and always sideways,
  // which looks best. Null if there is nothing to graze.
  sideToGraze({ x, y }, facing) {
    const { isGrassAt } = this.place;
    if (!isGrassAt || !canGraze(this.state.time)) return null;
    const first = facing === 'left' || (facing !== 'right' && Math.random() < 0.5);
    return (first ? ['left', 'right'] : ['right', 'left'])
      .find((side) => isGrassAt(x + STEP[side][0] * this.size.nose, y)) || null;
  }

  // Go and stand by someone, where there is room for it: next to them, or else a row nearer or
  // further off, or behind the one that is there; rather on the side it is on already. To someone
  // on the other side of the fence, it goes as near as it can. Returns whether it goes.
  visit(member, { x, y }) {
    const { alpaca } = member;
    const { place: { roam }, size: { reach, apart: room } } = this;
    const side = alpaca.x < x ? -1 : 1;
    const [next, row, behind] = [reach * 0.9, room * 0.7, reach * 0.9 + room];
    const inside = (n, from, length) => Math.min(from + length, Math.max(from, n));
    const around = [
      [next, 0], [-next, 0], [next, row], [next, -row], [-next, row], [-next, -row], [behind, 0], [-behind, 0],
    ];
    const spot = around
      .map(([dx, dy]) => ({
        x: inside(x + side * dx, roam.x, roam.w),
        y: inside(y + dy + this.between([-2, 2]), roam.y, roam.h),
      }))
      .find((to) => apart(to, { x, y }) > next * 0.8 && apart(to, { x, y }) < reach * NEARBY
        && this.members.every((other) => other === member || apart(other.alpaca.goal, to) > room * 0.8));
    if (!spot) return false;
    alpaca.walk([spot], () => {
      alpaca.stay('idle', this.between([2500, 6000]));
      alpaca.turnTo({ x, y });
    });
    return true;
  }

  // There is hay in the trough, or fresh water: those who aren't too far gone come for it.
  comeTo(spots, [from, to]) {
    const free = spots.filter((spot) => !this.members.some(({ alpaca }) => apart(alpaca.goal, spot) < 8));
    const takers = this.members.filter(({ isPassing }) => !isPassing);
    free.forEach((spot) => {
      takers.sort((a, b) => apart(a.alpaca, spot) - apart(b.alpaca, spot));
      const member = takers.shift();
      if (!member) return;
      const { alpaca } = member;
      alpaca.walk([spot], () => alpaca.stay('graze', this.between([from, to]), spot.facing), HURRY);
    });
  }

  comeToEat() { this.comeTo(this.place.eat, EAT_MS); }

  comeToDrink() { this.comeTo(this.place.drink, DRINK_MS); }

  get isNight() { return this.state.time.isNight; }

  between([from, to]) { return from + Math.random() * (to - from); }

  randomSpot() {
    const { x, y, w, h } = this.place.roam;
    return { x: Math.round(x + Math.random() * w), y: Math.round(y + Math.random() * h) };
  }

  // Somewhere to go to where nobody is or will be: not too far off, if it is for someone, and
  // mostly where there is grass, if they can graze.
  freeSpot(member = null) {
    const others = this.members.filter((other) => other !== member).map(({ alpaca }) => alpaca);
    for (let i = 0; i < 12; i++) {
      const spot = this.randomSpot();
      const isFree = others.every((alpaca) => apart(alpaca.goal, spot) > this.size.apart && apart(alpaca, spot) > this.size.apart);
      const far = member ? apart(member.alpaca, spot) : 0;
      const isNear = !member || (far > this.size.apart && far < 5 * this.size.apart);
      const isGood = !this.place.isGrassAt || !canGraze(this.state.time) || this.sideToGraze(spot) || Math.random() < BARE;
      if (isFree && isNear && isGood) return spot;
    }
    return null;
  }

  // --- With the rancher --------------------------------------------------------------------

  // The one the rancher would lay a hand on: the nearest in front of them, or null.
  inReach({ x, y, facing }) {
    const { reach, ahead } = this.size;
    const [dx, dy] = STEP[facing];
    const hand = { x: x + dx * ahead, y: y + dy * ahead * 0.7 };
    return this.nearest(hand, reach);
  }

  nearest(spot, within) {
    return this.members
      .filter(({ alpaca, isPassing }) => !isPassing && apart(alpaca, spot) < within)
      .sort((a, b) => apart(a.alpaca, spot) - apart(b.alpaca, spot))[0] || null;
  }

  // The one at a point in the scene, in front of the others there, or null.
  under({ x, y }) {
    const { body } = this.size;
    return this.members
      .filter(({ alpaca, art, isPassing }) => !isPassing && Math.abs(x - alpaca.x) < body / 2
        && y <= alpaca.y && y > alpaca.y - art.height)
      .sort((a, b) => b.alpaca.y - a.alpaca.y)[0] || null;
  }

  // Is one near enough for the rancher to touch, whichever way they face?
  canTouch({ x, y }, { alpaca }) {
    return apart(alpaca, { x, y }) < this.size.reach + this.size.ahead;
  }

  // Look again at how one is, after something has happened to it.
  refresh(member) {
    member.look = lookAt(this.state, member.id);
    member.art.dress(member.look);
  }

  // At all of them.
  lookAgain() { this.members.forEach((member) => this.refresh(member)); }

  // Pet one: hearts rise from it, over its name, and more of them the happier it is.
  pet(member, rancher) {
    if (!pet(this.state, member.id)) return false;
    this.refresh(member);
    const { alpaca, art, look } = member;
    const isLying = alpaca.doing === 'lie' || alpaca.doing === 'sleep';
    alpaca.stay(isLying ? 'lie' : 'idle', isLying ? 6000 : 2400);
    alpaca.turnTo(rancher);
    const count = 1 + Math.floor(look.hearts / 2);
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * 170, () => {
        this.rise(ALPACA_TEX.hearts, 2, alpaca.x + (i % 2 ? 7 : -5) * (i ? 1 : 0), alpaca.y - art.height - TAG_TOP - 3);
      });
    }
    return true;
  }

  // Shear one, if its fleece is ready. Returns the fleece, or null.
  shear(member, rancher) {
    const fleece = shear(this.state, member.id);
    if (!fleece) return null;
    const { alpaca, art } = member;
    alpaca.stay('idle', 3000);
    alpaca.turnTo(rancher);
    this.tufts.setParticleTint(0xffffff);
    woolTints(this.scene, fleece.colorKey).forEach((tint) => {
      this.tufts.setParticleTint(tint);
      this.tufts.explode(7, alpaca.x, alpaca.y);
    });
    this.refresh(member);
    this.rise(fleeceTexture(this.scene, fleece.colorKey), undefined, alpaca.x, alpaca.y - art.height / 2);
    return fleece;
  }

  // A little picture that goes up in the air and fades.
  rise(texture, frame, x, y) {
    const image = this.scene.add.image(x, y, texture, frame).setDepth(EFFECT_DEPTH);
    this.scene.tweens.add({
      targets: image,
      y: y - 15,
      duration: 900,
      ease: 'Sine.easeOut',
      onUpdate: (tween) => image.setAlpha(Math.min(1, 3 * (1 - tween.progress))),
      onComplete: () => image.destroy(),
    });
  }
}
