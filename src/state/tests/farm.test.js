// The farm: how crops grow, are lost and are picked, and that all of it is saved.

import test from 'node:test';
import assert from 'node:assert/strict';

import { CALENDAR, CROPS, FARM, SAVE } from '../../config.js';
import GameState from '../GameState.js';
import TimeState from '../TimeState.js';
import BagState from '../BagState.js';
import FarmState, { isRipe, nightsToGrow, nightsToRipe, seedsInSeason } from '../FarmState.js';
import SaveStore from '../../save/SaveStore.js';

const HOE = { tool: 'hoe' };
const CAN = { tool: 'watering_can' };
const seeds = (id) => ({ seeds: id });
const FIRST_DAY = Object.fromEntries(CALENDAR.seasons.map((season, i) => [season, i * CALENDAR.daysPerSeason]));

// --- The rules --------------------------------------------------------------------------

// A farm on its own, with the same weather every day, seeds to spare, and a short way to
// work tile 1,1.
function newFarm({ day = 0, weather = 'sunny' } = {}) {
  const time = new TimeState({ firstDay: day });
  time.rollWeather = () => weather;
  time.weather = weather;
  time.tomorrowWeather = weather;
  const farm = new FarmState();
  const bag = new BagState();
  Object.keys(CROPS).forEach((id) => { bag.seeds[id] = 9; });
  return {
    time,
    farm,
    bag,
    use: (item, tillable = true) => farm.use(item, 1, 1, { time, bag, tillable }),
    crop: () => farm.plotAt(1, 1).crop,
    night: () => { time.sleep(); farm.newDay(time); },
  };
}

// The same, with a crop planted on the first day it can be (or on `day`).
function planted(id, options = {}) {
  const game = newFarm({ day: FIRST_DAY[CROPS[id].seasons[0]], ...options });
  game.use(HOE);
  assert.equal(game.use(seeds(id)), 'plant');
  return game;
}

function waterFor(game, nights) {
  for (let i = 0; i < nights; i++) {
    game.use(CAN);
    game.night();
  }
}

test('watered daily, a crop goes through every look and is ripe after the sum of its phases', () => {
  Object.keys(CROPS).forEach((id) => {
    const game = planted(id);
    const looks = [game.crop().phase];
    for (let left = nightsToGrow(id); left > 0; left--) {
      assert.ok(!isRipe(game.crop()));
      assert.equal(nightsToRipe(game.crop()), left, id);
      waterFor(game, 1);
      looks.push(game.crop().phase);
    }
    assert.ok(isRipe(game.crop()), id);
    assert.equal(nightsToRipe(game.crop()), 0);
    assert.deepEqual([...new Set(looks)], [...CROPS[id].phases.keys(), CROPS[id].phases.length]);
  });
});

test('crops grow differently, fit in a season, and every season has a one-off and a regrowing one', () => {
  const cycles = Object.values(CROPS).map(({ phases, regrow }) => `${phases}/${regrow}`);
  assert.equal(new Set(cycles).size, cycles.length);
  Object.keys(CROPS).forEach((id) => assert.ok(nightsToGrow(id) < CALENDAR.daysPerSeason, id));
  CALENDAR.seasons.forEach((season) => {
    const crops = Object.values(CROPS).filter((c) => c.seasons.includes(season));
    assert.ok(crops.some((c) => c.regrow) && crops.some((c) => !c.regrow), season);
  });
});

test('picking takes a one-off crop out of the soil, and sends a regrowing one back a phase', () => {
  Object.entries(CROPS).forEach(([id, { phases, regrow }]) => {
    const game = planted(id);
    waterFor(game, nightsToGrow(id));
    assert.equal(game.use(HOE), 'pick', 'with anything in hand');
    assert.equal(game.farm.picked[id], 1);
    if (!regrow) {
      assert.equal(game.crop(), null);
      return;
    }
    assert.equal(game.crop().phase, phases.length - 1);
    assert.equal(nightsToRipe(game.crop()), regrow);
    waterFor(game, regrow - 1);
    assert.ok(!isRipe(game.crop()));
    waterFor(game, 1);
    assert.equal(game.use(CAN), 'pick');
    assert.equal(game.farm.picked[id], 2);
  });
});

test('one dry night stops growth, water saves the crop, and two in a row kill it', () => {
  const game = planted('potato');
  waterFor(game, 1);
  const left = nightsToRipe(game.crop());
  game.night();
  assert.deepEqual([game.crop().dryNights, game.crop().dead, nightsToRipe(game.crop())], [1, null, left]);
  waterFor(game, 1);
  assert.deepEqual([game.crop().dryNights, nightsToRipe(game.crop())], [0, left - 1]);
  for (let i = 0; i < FARM.dryNightsToDie; i++) game.night();
  assert.equal(game.crop().dead, 'thirst');

  // Dead is dead, whatever falls on it, until it is cleared away.
  game.farm.plotAt(1, 1).wet = true;
  game.night();
  assert.equal(game.crop().dead, 'thirst');
  assert.equal(game.use(CAN), 'clear');
  assert.equal(game.crop(), null);
});

test('a ripe crop left dry dies too', () => {
  const game = planted('muna');
  waterFor(game, nightsToGrow('muna'));
  for (let i = 0; i < FARM.dryNightsToDie; i++) game.night();
  assert.equal(game.crop().dead, 'thirst');
});

test('the first morning out of season kills a crop', () => {
  const potato = planted('potato', { day: FIRST_DAY.Summer - 2 });
  waterFor(potato, 1);
  assert.equal(potato.crop().dead, null);
  waterFor(potato, 1);
  assert.equal(potato.crop().dead, 'season');

  // Ají grows in Summer and Fall, so it lives through the first change and not the second.
  const aji = planted('aji', { day: FIRST_DAY.Fall - 1 });
  waterFor(aji, CALENDAR.daysPerSeason);
  assert.equal(aji.time.date.season, 'Fall');
  assert.equal(aji.crop().dead, null);
  waterFor(aji, 1);
  assert.equal(aji.crop().dead, 'season');
});

test('rain waters the soil, whether tilled before it or in it', () => {
  const game = planted('potato', { weather: 'rainy' });
  assert.equal(game.farm.plotAt(1, 1).wet, true);
  assert.equal(game.use(CAN), null, 'nothing left to water');
  for (let i = 0; i < nightsToGrow('potato'); i++) game.night();
  assert.ok(isRipe(game.crop()));
});

test('seeds need empty soil and the right season; the hoe needs ground it can till', () => {
  const game = newFarm();
  assert.deepEqual(seedsInSeason(game.time), ['potato', 'strawberry', 'lily']);
  assert.equal(game.use(seeds('potato')), null, 'not in grass');
  assert.equal(game.use(HOE, false), null, 'not on a road');
  assert.equal(game.use(HOE), 'till');
  assert.equal(game.use(seeds('choclo')), null, 'not in Spring');
  assert.equal(game.use(seeds('potato')), 'plant');
  assert.equal(game.use(seeds('strawberry')), null, 'already planted');
  assert.equal(game.use(HOE), null, 'a growing crop is safe from the hoe');
});

test('planting uses up a seed, and without one nothing is planted', () => {
  const game = newFarm();
  game.bag.seeds = { potato: 1 };
  game.use(HOE);
  assert.equal(game.use(seeds('strawberry')), null, 'none in the bag');
  assert.equal(game.use(seeds('potato')), 'plant');
  assert.equal(game.bag.seedsOf('potato'), 0);
  waterFor(game, nightsToGrow('potato'));
  assert.equal(game.use(seeds('potato')), 'pick', 'picking needs no seed');
  assert.equal(game.use(seeds('potato')), null, 'that was the last one');
});

test('empty soil goes back to grass once it has been dry long enough', () => {
  const game = newFarm();
  game.use(HOE);
  for (let i = 1; i < FARM.bareNightsToGrass; i++) game.night();
  waterFor(game, 1); // starts the count again
  for (let i = 1; i < FARM.bareNightsToGrass; i++) game.night();
  assert.ok(game.farm.plotAt(1, 1));
  game.night();
  assert.equal(game.farm.plotAt(1, 1), null);
});

// --- Saving -----------------------------------------------------------------------------

const SLOT_1 = `${SAVE.storageKey}1`;

// A whole game with a bit of everything on the farm, saved in slot 1.
function savedGame() {
  const entries = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => (entries.has(key) ? entries.get(key) : null),
      setItem: (key, value) => { entries.set(key, String(value)); },
    },
  };
  const state = new GameState({ events: [] });
  const { farm, bag, time } = state;
  time.rollWeather = () => 'sunny';
  time.tomorrowWeather = 'sunny';
  bag.seeds = { potato: 5, strawberry: 2 };
  const use = (item, col) => farm.use(item, col, 1, { time, bag, tillable: true });
  [1, 2, 3, 4].forEach((col) => use(HOE, col));
  use(seeds('potato'), 1); // watered every day
  use(seeds('strawberry'), 2); // wilting
  use(seeds('potato'), 3); // dead
  use(CAN, 1);
  use(CAN, 2);
  state.nextDay();
  use(CAN, 1);
  state.nextDay();
  use(CAN, 1);
  farm.picked = { potato: 3 };
  state.player.held = seeds('strawberry');

  const store = new SaveStore(state);
  store.save(1);
  const edit = (change) => {
    const file = JSON.parse(entries.get(SLOT_1));
    change(file.sections);
    entries.set(SLOT_1, JSON.stringify(file));
  };
  const load = () => {
    const later = new GameState({ events: [] }); // another session
    later.adopt(new SaveStore(later).load(1).sections);
    return later;
  };
  const refusal = () => { try { load(); return 'loaded'; } catch (e) { return e.kind; } };
  return { state, edit, load, refusal };
}

test('the farm and what the rancher holds are saved, and carry on growing the same way', () => {
  const { state, load } = savedGame();
  const crops = [1, 2, 3].map((col) => state.farm.plotAt(col, 1).crop);
  assert.deepEqual(crops.map((c) => [c.phase, c.dryNights, c.dead]), [[1, 0, null], [1, 1, null], [0, 2, 'thirst']]);

  const later = load();
  assert.deepEqual(later.farm.plots, state.farm.plots);
  assert.deepEqual(later.farm.picked, { potato: 3 });
  assert.deepEqual(later.player.held, { seeds: 'strawberry' });

  // Loading gives a farm of its own, and the same nights do the same to both.
  const before = JSON.stringify(state.farm.plots);
  later.nextDay();
  assert.equal(JSON.stringify(state.farm.plots), before);
  state.nextDay();
  assert.deepEqual(later.farm.plots, state.farm.plots);
  assert.equal(later.farm.plotAt(2, 1).crop.dead, 'thirst');
});

test('a save from before there was farming loads with untouched grass and the hoe in hand', () => {
  const { edit, load } = savedGame();
  edit((sections) => { delete sections.farm; delete sections.player.data.held; });
  const { farm, player, time } = load();
  assert.deepEqual([farm.plots, farm.picked, player.held], [{}, {}, HOE]);
  assert.equal(time.absoluteDay, 2);
});

test('a save still loads after the crops in config.js have changed', () => {
  const { edit, load } = savedGame();
  edit(({ farm: { data } }) => {
    data.plots['1,1'].crop.phase = 9; // from when potatoes had more phases
    data.plots['2,1'].crop.id = 'tarwi'; // no longer in the game
    data.plots['3,1'].crop = { id: 'potato', phase: 1, nights: 0, dryNights: 0, dead: null }; // was ripe
    data.picked.tarwi = 2;
  });
  const later = load();
  assert.ok(isRipe(later.farm.plotAt(1, 1).crop));
  assert.equal(later.farm.plotAt(2, 1).crop, null);
  later.farm.plotAt(3, 1).wet = true;
  later.nextDay();
  assert.equal(later.farm.plotAt(3, 1).crop.phase, 2, 'it grows on instead of getting stuck');
});

test('a save with a damaged farm is refused', () => {
  const damage = [
    ({ data }) => { data.plots = null; },
    ({ data }) => { data.plots = []; },
    ({ data }) => { data.plots['1,1'] = null; },
    ({ data }) => { data.plots.somewhere = data.plots['1,1']; },
    ({ data }) => { data.plots['1,1'].wet = 'yes'; },
    ({ data }) => { delete data.plots['1,1'].crop; },
    ({ data }) => { data.plots['1,1'].crop.phase = -1; },
    ({ data }) => { data.plots['1,1'].crop.nights = 'two'; },
    ({ data }) => { data.plots['1,1'].crop.dead = 'boredom'; },
    ({ data }) => { data.picked.potato = -3; },
  ];
  damage.forEach((change) => {
    const { edit, refusal } = savedGame();
    assert.equal(refusal(), 'loaded');
    edit(({ farm }) => change(farm));
    assert.equal(refusal(), 'damaged', String(change));
  });
  const { edit, refusal } = savedGame();
  edit(({ player }) => { player.data.held = null; });
  assert.equal(refusal(), 'damaged');
});

test('soil moves over, crop and all, where the map no longer has room for it', () => {
  const { state } = savedGame();
  const contents = () => new Set(Object.values(state.farm.plots).map((plot) => JSON.stringify(plot)));
  const all = contents();
  const first = structuredClone(state.farm.plotAt(1, 1));
  state.farm.fitTo({ cols: 8, rows: 8, canStay: (col) => col !== 1 });
  assert.deepEqual(Object.keys(state.farm.plots).sort(), ['0,1', '2,1', '3,1', '4,1']);
  assert.deepEqual(state.farm.plotAt(0, 1), first);
  assert.deepEqual(contents(), all);

  // Where there is room for all of it, nothing moves; and where there isn't, some of it has to go.
  const now = structuredClone(state.farm.plots);
  state.farm.fitTo({ cols: 8, rows: 8, canStay: () => true });
  assert.deepEqual(state.farm.plots, now);
  state.farm.fitTo({ cols: 2, rows: 1, canStay: (col, row) => col < 2 && row < 1 });
  assert.deepEqual(Object.keys(state.farm.plots).sort(), ['0,0', '1,0']);
});

test('a save from before the ranch was laid out anew has its field where that is now, and the rancher at home', () => {
  const { state, edit, load } = savedGame();
  const old = structuredClone(state.farm.plots);
  const rancher = { x: 500, y: 300, facing: 'up', airborne: false, airTime: 0 };
  const place = { scene: 'Ranch', data: {}, name: 'Ranch', rancher };
  const asItWas = (where) => edit((sections) => {
    sections.farm.version = 1;
    sections.player.version = 1;
    sections.player.data.place = where;
  });
  asItWas(place);
  const later = load();
  assert.deepEqual(Object.keys(later.farm.plots), Object.keys(old).map((key) => {
    const [col, row] = key.split(',').map(Number);
    return `${col + 2},${row + 6}`;
  }));
  assert.deepEqual(Object.values(later.farm.plots), Object.values(old));
  assert.deepEqual(later.player.place, { ...place, rancher: {} });

  // Anywhere else, they are where they were.
  const inTown = { ...place, scene: 'Town', name: 'Town' };
  [inTown, null].forEach((where) => {
    asItWas(where);
    assert.deepEqual(load().player.place, where);
  });
});
