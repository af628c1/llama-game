// The inside of a building: one fixed room, centered on screen, built entirely from the
// interior's spec (assets/<name>_interior.json) — which images to draw and in what order,
// what is solid, who is there, what can be used, where the alpacas keep to in it, where the
// rancher arrives and where the way out is. The scene is started with { id }, an entry of
// INTERIORS in config.js, plus { wake: true } when the rancher is waking up here rather than
// walking in, or { rancher } — the rancher as Player.save() gave them — when a saved game is
// being loaded.
//
// Which state the room's stateful objects are in (the trough empty or full) is not the
// scene's to keep: it lives in the game state's `world` section, so it is saved.
//
// Room pixels are world pixels here: the room's top-left is the world's origin.

import { INTERIORS, HOME_INTERIOR, FADE } from '../config.js';
import { interiorKey, interiorTex, interiorStateTex, roomSolids } from '../world/interiors.js';
import { boxFromRect, bodyOverlaps } from '../world/rects.js';
import { PEOPLE } from '../world/people.js';
import { CHORES } from '../world/chores.js';
import { ALPACA_TEX } from '../world/alpacaArt.js';
import PlaceTag from '../world/PlaceTag.js';
import AlpacaTag from '../world/AlpacaTag.js';
import Herd from '../world/Herd.js';
import UseKey from '../world/UseKey.js';
import { isHerdIn } from '../state/alpacas.js';
import Person from '../entities/Person.js';
import Player from '../entities/Player.js';

// What using something in a room does, by its spec's `interact.action`, what the controls hint
// says it is for, after 'Click or E', and the tag over it when the rancher comes up. The shed's
// are in world/chores.js, with one thing more: isDue(). (Actions without an entry, like the
// calendar's, do nothing yet.)
const ACTIONS = {
  sleep: {
    use: (scene) => scene.askToSleep(),
    howTo: () => 'at the bed to sleep',
  },
  trade: {
    use: (scene, id) => scene.scene.get('Hud').trade(id),
    howTo: (id) => `to talk to ${PEOPLE[id].name}`,
  },
  notices: {
    use: (scene) => scene.scene.get('Hud').readNotices(),
    howTo: () => 'to read the notice board',
    tag: () => 'Notice board',
  },
  ...CHORES,
};

const HAY_LOW = 4; // how far a carried armful of hay comes down over the rancher's head (px)
const TAG_LOWEST = 30; // how near the top of the room a tag may come (px): the hint is up there
const SHED_HOW_TO = 'to fetch hay, fill the trough and basin, clear up and pet';

export default class InteriorScene extends Phaser.Scene {
  constructor() {
    super('Interior');
  }

  // Can the scene be started with this data? (A save file may name a room that a later
  // version of the game no longer has.)
  canStart({ id }) {
    return Object.hasOwn(INTERIORS, id) && this.cache.json.has(interiorKey(id));
  }

  create({ id, wake, rancher }) {
    const spec = this.cache.json.get(interiorKey(id));
    this.id = id;
    this.spec = spec;
    this.state = this.registry.get('state');
    [this.roomW, this.roomH] = spec.room.size;

    this.cameras.main.setBackgroundColor(spec.art.sceneClearColor);
    this.cameras.main.roundPixels = true;
    this.physics.world.setBounds(0, 0, this.roomW, this.roomH);
    this.solids = this.physics.add.staticGroup();

    this.usables = []; // what can be used here: { id, art, action, use, zones, person }
    this.buildRoom(id, spec);
    (spec.people || []).forEach((entry) => this.addPerson(entry));
    this.tag = new PlaceTag(this); // the name of whoever or whatever the rancher is standing by
    this.hasHay = false; // is the rancher carrying an armful?
    this.herd = null;
    if (spec.herd) this.addHerd(spec);
    // For the controls hint.
    const howTos = this.usables
      .filter(({ action }) => action.howTo)
      .sort((a, b) => Boolean(b.person) - Boolean(a.person)) // people first
      .map(({ id: thing, action }) => action.howTo(thing));
    this.howTo = `Click or E ${spec.herd ? SHED_HOW_TO : howTos.join(' or ')}`;

    this.useKey = new UseKey(this);
    this.input.on('pointerdown', (pointer, over) => this.click(pointer, over));

    // Arrive just inside the way in — or, waking up, beside the bed.
    const { feet: [x, y], facing } = wake ? this.bedside() : spec.spawns.fromFarm;
    this.player = new Player(this, x, y, { indoors: true, facing });
    if (rancher) this.player.load(rancher, this.solids);
    this.physics.add.collider(this.player.feet, this.solids);

    // Ways out: walk down into a trigger to leave through that door.
    this.exits = spec.exits.map((exit) => ({ box: boxFromRect(exit.trigger), to: exit.to }));
    this.exits.forEach(({ box }) => this.outline(box));

    this.fitCamera();
    this.scale.on('resize', this.fitCamera, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fitCamera, this));
  }

  // Draw the room in the spec's layer order. Layers before 'ySorted' sit behind all
  // characters and layers after it (the shed's night tint) in front of them; ySorted
  // furniture is depth-sorted against the rancher's feet, so the rancher can walk behind
  // the table and in front of it.
  buildRoom(id, spec) {
    const { drawOrder } = spec;
    const sortedAt = drawOrder.indexOf('ySorted');
    const layerDepth = (layer) => {
      const i = drawOrder.indexOf(layer);
      return i < sortedAt ? i - sortedAt : 1e5 + i; // ySorted depths are y: 0..room height
    };

    this.add.image(0, 0, interiorTex(id, 'room')).setOrigin(0, 0).setDepth(layerDepth('base'));

    this.nightOnly = []; // objects that only show after dark (the window's night view)
    this.stateful = {}; // objects that look different by state, by object id

    spec.objects.forEach((o) => {
      const key = interiorTex(id, o.id);
      const [x, y] = o.pos;
      let obj;
      if (o.states) {
        obj = this.add.image(x, y);
        this.stateful[o.id] = { obj, states: o.states, defaultState: o.defaultState };
      } else if (o.frames) {
        if (!this.anims.exists(key)) {
          this.anims.create({
            key,
            frames: this.anims.generateFrameNumbers(key, { start: 0, end: o.frames - 1 }),
            frameRate: 1000 / o.frameMs,
            repeat: o.loop ? -1 : 0,
          });
        }
        obj = this.add.sprite(x, y, key).play(key);
      } else {
        obj = this.add.image(x, y, key);
      }
      obj.setOrigin(0, 0);
      obj.setDepth(o.layer === 'ySorted' ? o.ySortLineY : layerDepth(o.layer));

      if (o.when === 'night') this.nightOnly.push(obj.setVisible(this.state.time.isNight));

      if (o.interact) this.makeUsable(obj, o);
    });

    this.showObjects();

    // What the rancher bumps into: an invisible static body for each solid box.
    roomSolids(spec).forEach(({ x, y, w, h }) => {
      this.solids.add(this.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false));
    });
  }

  // Someone who is in the room, as its spec's `people` list has them.
  addPerson({ id, feet: [x, y], interact }) {
    const person = new Person(this, id, x, y);
    this.makeUsable(person.art, { id, interact }, person);
  }

  // Let something be used the way its spec's `interact` says, if there is such an action: by
  // clicking on it (not on the empty corners of its image), or with E from one of its zones.
  makeUsable(art, { id, interact }, person = null) {
    const action = ACTIONS[interact.action];
    if (!action) return;
    const use = () => action.use(this, id);
    const zones = interact.zones.map((rect) => boxFromRect(rect));
    this.usables.push({ id, art, action, use, zones, person });
    art.setInteractive({ pixelPerfect: true, useHandCursor: true });
    zones.forEach((zone) => this.outline(zone));
  }

  // A click: on an alpaca, or on something that can be used. `over` is what the mouse is on,
  // from the front.
  click(pointer, [top]) {
    if (this.scene.get('Hud').busy) return;
    const usable = this.usables.find(({ art }) => art === top);
    const animal = this.herd && this.herd.under(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
    if (animal && !(usable && top.depth > animal.alpaca.y)) this.handle(animal);
    else if (usable) usable.use();
  }

  // The alpacas live here (the shed): the spec's `herd` says where they keep to. They are here
  // at night and when it rains.
  addHerd({ herd: { roamRect, restSpots, eatSpots, drinkSpots, wayIn } }) {
    const spots = (list) => list.map(({ feet: [x, y], facing }) => ({ x, y, facing }));
    this.herd = new Herd(this, this.state, {
      size: 'indoors',
      roam: boxFromRect(roamRect),
      rest: spots(restSpots),
      eat: spots(eatSpots),
      drink: spots(drinkSpots),
      wayIn: spots(wayIn),
    });
    this.herdIsIn = isHerdIn(this.state);
    if (this.herdIsIn) this.herd.settle();
    this.herdTag = new AlpacaTag(this);
    this.armful = this.add.image(0, 0, ALPACA_TEX.hay).setOrigin(0.5, 1).setVisible(false);
  }

  // The rancher turns to an alpaca: pet it, or else have a look at it.
  handle(member) {
    const { player, herd } = this;
    if (herd.canTouch(player, member)) {
      player.turnTowards(member.alpaca);
      if (herd.pet(member, player)) return;
    }
    this.scene.get('Hud').showAlpaca(member.id);
  }

  // Pick up an armful of hay, or put it down. It is no longer in the stack only once it is in
  // the trough, so none is lost when the rancher walks out with it.
  carryHay(hasHay) {
    this.hasHay = hasHay;
    this.armful.setVisible(hasHay);
  }

  // A word about what can't be done, or needn't be.
  say(text) {
    this.scene.get('Hud').notice.show(text);
  }

  // Show what there is different by state as the game state now has it: the trough 'empty' or
  // 'full', the dung pile '0' to '2'.
  showObjects() {
    Object.entries(this.stateful).forEach(([objectId, { states, defaultState }]) => {
      // The state it was last put in, if the room still has such a state.
      const saved = this.state.world.objectState(this.id, objectId);
      this.showObjectState(objectId, Object.hasOwn(states, saved) ? saved : defaultState);
    });
  }

  // Draw an object in a state. A state with no image shows nothing.
  showObjectState(objectId, state) {
    const { obj, states } = this.stateful[objectId];
    const hasImage = Boolean(states[state]);
    if (hasImage) obj.setTexture(interiorStateTex(this.id, objectId, state));
    obj.setVisible(hasImage);
  }

  // Where the rancher is, for a save file (see state/PlayerState.js): starting this scene
  // again with `data` and `rancher` puts them right back.
  savePlace() {
    const name = this.spec.placeName || this.id[0].toUpperCase() + this.id.slice(1); // 'cabin' -> 'Cabin'
    return { scene: this.scene.key, data: { id: this.id }, name, rancher: this.player.save() };
  }

  // Where the rancher stands after a night's sleep: alongside the bed, at the outer edge
  // of the first of its "stand here to use it" zones so they are clear of the bedframe.
  bedside() {
    const bed = this.spec.objects.find((o) => o.interact && o.interact.action === 'sleep');
    const [x0, y0, x1, y1] = bed.interact.zones[0];
    const [bedX0, , bedX1] = bed.collision;
    const zoneIsRightOfBed = x0 + x1 > bedX0 + bedX1;
    return { feet: [zoneIsRightOfBed ? x1 : x0, Math.floor((y0 + y1) / 2)], facing: 'down' };
  }

  askToSleep() {
    this.scene.get('Hud').confirm('Do you want to sleep?', () => this.sleepUntilMorning());
  }

  // Fade out, let the night pass (the new day's weather comes in here), and fade back in
  // on the rancher standing by the bed — which, from any other building, means at home.
  sleepUntilMorning() {
    this.scene.get('Hud').fadeThrough(() => {
      this.state.nextDay();
      if (this.id !== HOME_INTERIOR) {
        this.scene.start('Interior', { id: HOME_INTERIOR, wake: true });
        return;
      }
      const { feet: [x, y], facing } = this.bedside();
      this.player.placeAt(x, y);
      this.player.facing = facing;
    }, FADE.sleepHoldMs);
  }

  // With ?debug in the URL, show where a trigger is.
  outline({ x, y, w, h }) {
    if (!this.physics.world.drawDebug) return;
    this.add.rectangle(x + w / 2, y + h / 2, w, h).setStrokeStyle(1, 0x00ff66).setDepth(1e6);
  }

  // The room never scrolls: show all of it, centered, at the largest whole-number zoom
  // that fits the window.
  fitCamera() {
    const { width, height } = this.scale.gameSize;
    const cam = this.cameras.main;
    cam.setZoom(Math.max(1, Math.floor(Math.min(width / this.roomW, height / this.roomH))));
    cam.centerOn(this.roomW / 2, this.roomH / 2);
  }

  // The outdoor scene whose map a building stands on, or the ranch if it stands on none.
  mapWith(building) {
    const map = this.scene.manager.scenes.find((scene) => scene.hasBuilding && scene.hasBuilding(building));
    return map ? map.scene.key : 'Ranch';
  }

  // The alpacas' evening: they come in when it gets dark, if they aren't in already. Returns the
  // one the rancher would turn to, or null: what has to be done comes first.
  tendHerd(delta, isSomethingDue) {
    const { herd, player, armful } = this;
    herd.update(delta, player);
    if (!this.herdIsIn && isHerdIn(this.state)) {
      this.herdIsIn = true;
      herd.comeIn();
    }
    const { art } = player.sprite;
    armful.setPosition(art.x, art.y - art.height + HAY_LOW).setDepth(art.depth + 0.05);

    const animal = isSomethingDue ? null : herd.inReach(player);
    this.herdTag.update(delta, this.scene.get('Hud').busy ? null : animal);
    return animal;
  }

  // What the rancher is standing by: the name of a person, or how a thing is. That tag goes
  // over the thing, and over the rancher too.
  updateTag(delta, by) {
    const { person, art, action } = by || {};
    if (person) {
      this.tag.update(delta, PEOPLE[person.id].name, person.x, person.top);
    } else if (action && action.tag) {
      const { art: rancher } = this.player.sprite;
      const top = rancher.y - rancher.height - (this.hasHay ? this.armful.height - HAY_LOW : 0);
      this.tag.update(delta, action.tag(this), art.x + art.width / 2, Math.max(TAG_LOWEST, Math.min(art.y, top)));
    } else {
      this.tag.update(delta, null);
    }
  }

  update(time, delta) {
    const hud = this.scene.get('Hud');
    const { busy } = hud;
    this.player.update(delta, busy);
    this.nightOnly.forEach((obj) => obj.setVisible(this.state.time.isNight));

    const { body } = this.player.feet;
    const by = this.usables.find(({ zones }) => zones.some((zone) => bodyOverlaps(body, zone)));
    const animal = this.herd && this.tendHerd(delta, Boolean(by && by.action.isDue && by.action.isDue(this)));
    this.updateTag(delta, animal ? null : by);

    const pressedUse = this.useKey.pressed(busy);
    if (busy) return;
    if (pressedUse && animal) {
      this.handle(animal);
      return;
    }
    if (pressedUse && by) {
      by.use();
      return;
    }

    // 2:00 am: too tired to stay up.
    if (this.state.time.mustSleep) {
      this.sleepUntilMorning();
      return;
    }

    const exit = this.player.vy > 0 && this.exits.find(({ box }) => bodyOverlaps(body, box));
    if (exit) {
      const { building } = exit.to;
      hud.fadeThrough(() => this.scene.start(this.mapWith(building), { fromBuilding: building }));
    }
  }
}
