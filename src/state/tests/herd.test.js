// Keeping the alpacas: that petting, feeding and shearing pay, that neglect costs but never
// kills, that wool is worth more the better the animal and its keeping, and that all of it is
// saved. What happens by chance is tried with many herds.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { CALENDAR, HERD, STUD_FEE, WOOL } from '../../config.js';
import {
  BREEDING, GESTATION_DAYS, GESTATION_JITTER_DAYS, MIN_BREED_AGE_F, PLAYER_ID, POSTPARTUM_REST_DAYS,
} from '../../genetics/config.js';
import GameState from '../GameState.js';
import { genetics } from '../GeneticsState.js';
import { NAMES, nameAnimals, suggestName } from '../names.js';
import { fleeceFrom, gradeOf } from '../wool.js';
import {
  canGraze, clearDung, fillBasin, fillTrough, herdOf, inShed, isHerdIn, lookAt, passNight, pet, rename, shear,
} from '../alpacas.js';
import { buyHay, canBuyHay, isStuck, sellFleece, sellWool, woolToSell, woolWorth } from '../trade.js';
import {
  breedingStatus, kinOf, mate, mayBeExpecting, spitOff, studFee, studsByOwner,
} from '../studs.js';

const WINTER = 3 * CALENDAR.daysPerSeason;
const newGame = (firstDay = 0) => new GameState({ events: [], firstDay });
const herdWith = (state, sex) => herdOf(state).filter((id) => lookAt(state, id).sex === sex);

// Sleep through `nights`, all of them in the same weather.
function sleep(state, nights, weather = 'sunny') {
  for (let i = 0; i < nights; i++) {
    state.time.weather = weather;
    state.nextDay();
  }
  state.time.weather = weather;
}

test('a new game has a herd with names, moods and wool, one of them ready to shear', () => {
  const state = newGame();
  const herd = herdOf(state).map((id) => lookAt(state, id));
  assert.equal(herd.length, 4);
  assert.equal(new Set(herd.map(({ name }) => name)).size, 4, 'each has its own name');
  herd.forEach(({ name, hearts, isCria, isPetted }) => {
    assert.ok(Object.values(NAMES).flat().includes(name), name);
    assert.equal(hearts, (HERD.startMood / 100) * 5);
    assert.equal(isCria, false);
    assert.equal(isPetted, false);
  });
  assert.equal(herd.filter(({ isWoolly }) => isWoolly).length, 1);
  assert.ok(new Set(herd.map(({ wool }) => wool)).size === 3, 'they are at different lengths');
  assert.deepEqual(herd.map(({ ageDays }) => ageDays), herd.map(({ ageDays }) => ageDays).sort((a, b) => b - a), 'oldest first');
});

test('names go by the animal, so the same world always gives the same ones', () => {
  const state = newGame();
  const names = () => state.genetics.world.pedigree.all().map(({ name }) => name);
  const first = names();
  const { rng } = state.genetics.world;
  const dice = JSON.stringify(rng.save());
  state.genetics.world.pedigree.all().forEach((alpaca) => { alpaca.name = null; });
  nameAnimals(state.genetics.world);
  assert.deepEqual(names(), first);
  assert.equal(JSON.stringify(rng.save()), dice, "and the world's dice are left alone");

  // Every living animal has one, no two in a herd the same, and so have their parents.
  const { pedigree } = state.genetics.world;
  pedigree.living().forEach(({ name, sireId, damId }) => {
    [name, pedigree.get(sireId).name, pedigree.get(damId).name].forEach((n) => assert.equal(typeof n, 'string'));
  });
  ['player', 'family:fine_fleece'].forEach((owner) => {
    const taken = pedigree.herdOf(owner).map(({ name }) => name);
    assert.equal(new Set(taken).size, taken.length);
  });
});

test('a name suggested is one nobody has, even when all are taken', () => {
  const state = newGame();
  const { world } = state.genetics;
  const [id] = herdOf(state);
  const all = Object.values(NAMES).flat();
  for (let i = 0; i < 50; i++) assert.ok(all.includes(suggestName(world, id)));
  // Give every name there is to the ancestors.
  const others = world.pedigree.all().filter((a) => a.ownerId === PLAYER_ID && a.id !== id);
  const many = [...new Set(all)];
  others.forEach((alpaca, i) => { alpaca.name = many[i % many.length]; });
  while (others.length < many.length) {
    const extra = world.pedigree.add({ ...others[0], id: null, name: many[others.length] });
    others.push(extra);
  }
  assert.match(suggestName(world, id), /^\S+ 2$/);
  rename(state, id, 'Pelusa');
  assert.equal(lookAt(state, id).name, 'Pelusa');
});

test('the pixel font can write every name', () => {
  const letters = new Set(Object.values(NAMES).flat().join(''));
  letters.forEach((ch) => assert.match(ch, /[A-Za-zÁÉÍÑÓÚÜáéíñóúü]/, ch));
  Object.values(NAMES).flat().forEach((name) => assert.ok(name.length <= 9, name));
});

test('they are out by day, and in at night and in the rain', () => {
  const state = newGame();
  assert.equal(isHerdIn(state), false);
  state.time.minutes = 19 * 60;
  assert.equal(isHerdIn(state), true);
  state.time.minutes = 9 * 60;
  state.time.weather = 'rainy';
  assert.equal(isHerdIn(state), true);
});

test('petting makes one happier, once a day, and a gentle one more so', () => {
  const state = newGame();
  const { care } = state.herd;
  const { world } = state.genetics;
  herdOf(state).forEach((id) => {
    const before = care[id].mood;
    assert.equal(pet(state, id), true);
    const gain = care[id].mood - before;
    const { docility } = world.phenotype(id);
    assert.ok(gain >= HERD.petting.min && gain <= HERD.petting.max);
    assert.equal(Math.sign(gain - HERD.petting.mood), Math.sign(docility - 50));
    assert.equal(lookAt(state, id).isPetted, true);
    assert.equal(pet(state, id), false, 'not twice');
    assert.equal(care[id].mood, before + gain);
  });
  sleep(state, 1);
  assert.ok(herdOf(state).every((id) => !lookAt(state, id).isPetted), 'and again tomorrow');
  for (let i = 0; i < 40; i++) {
    herdOf(state).forEach((id) => pet(state, id));
    fillBasin(state);
    clearDung(state);
    sleep(state, 1);
  }
  herdOf(state).forEach((id) => assert.ok(care[id].mood <= 100));
  assert.ok(herdOf(state).every((id) => lookAt(state, id).hearts === 5), 'well looked after, they are all happy');
});

test('hay feeds them for a night, and is gone in the morning', () => {
  const state = newGame();
  assert.equal(inShed(state, 'feed_trough'), 'empty');
  assert.equal(fillTrough(state), true);
  assert.equal(inShed(state, 'feed_trough'), 'full');
  assert.equal(state.herd.hay, HERD.startHay - 1);
  assert.equal(fillTrough(state), false, 'it is full');
  const [id] = herdOf(state);
  pet(state, id);
  const { mood } = state.herd.care[id];
  sleep(state, 1);
  assert.equal(inShed(state, 'feed_trough'), 'empty');
  assert.equal(state.herd.care[id].mood, mood + HERD.night.hay);
  assert.ok(state.herd.fed > 0);

  state.herd.hay = 0;
  assert.equal(fillTrough(state), false, 'nothing to fill it with');
});

test('without hay they graze, but not in the rain and not in Winter', () => {
  const fedAfter = (state, weather) => {
    fillBasin(state);
    sleep(state, 1, weather);
    return state.herd.fed;
  };
  assert.equal(fedAfter(newGame(), 'sunny'), 0);
  assert.ok(fedAfter(newGame(), 'rainy') < 0);
  assert.ok(fedAfter(newGame(WINTER), 'sunny') < 0);
  const winter = newGame(WINTER);
  assert.equal(canGraze(winter.time), false);
});

test('a hungry night costs them mood and wool, and the player hears of it', () => {
  const state = newGame();
  const [, id] = herdOf(state);
  const { mood, nights } = state.herd.care[id];
  sleep(state, 1, 'rainy');
  assert.equal(state.herd.care[id].mood, mood + HERD.night.hungry + HERD.night.alone);
  assert.equal(state.herd.care[id].nights, nights);
  assert.deepEqual(state.herd.news, [{ kind: 'hungry' }]);
  sleep(state, 1);
  assert.equal(state.herd.care[id].nights, nights + 1);
  assert.deepEqual(state.herd.news, []);
});

test('the basin lasts two nights, and after that they are thirsty', () => {
  const state = newGame();
  const [id] = herdOf(state);
  assert.equal(inShed(state, 'water_basin'), 'full');
  assert.equal(fillBasin(state), false);
  sleep(state, HERD.basinNights);
  assert.equal(inShed(state, 'water_basin'), 'empty');
  clearDung(state);
  const { mood } = state.herd.care[id];
  sleep(state, 1);
  assert.equal(state.herd.care[id].mood, mood + HERD.night.thirsty + HERD.night.alone);
  assert.equal(fillBasin(state), true);
  sleep(state, 1);
  assert.equal(inShed(state, 'water_basin'), 'full');
});

test('dung piles up, and bothers them when nobody clears it', () => {
  const state = newGame();
  const [id] = herdOf(state);
  assert.equal(clearDung(state), false);
  const costs = [1, 2, 3].map(() => {
    const { mood } = state.herd.care[id];
    fillBasin(state);
    sleep(state, 1);
    return state.herd.care[id].mood - mood;
  });
  assert.deepEqual(costs, [HERD.night.alone, HERD.night.alone, HERD.night.alone + HERD.night.dung]);
  assert.equal(inShed(state, 'dung_pile'), String(HERD.dungAtMost));
  assert.equal(clearDung(state), true);
  assert.equal(inShed(state, 'dung_pile'), '0');
});

test('neglect never kills: a herd nobody looks after is unhappy, and no more than that', () => {
  const state = newGame(WINTER);
  const ids = herdOf(state);
  sleep(state, CALENDAR.daysPerSeason);
  assert.deepEqual(herdOf(state), ids);
  ids.forEach((id) => assert.equal(state.herd.care[id].mood, 0));
  assert.ok(state.herd.fed >= -1 && state.herd.fed < -0.9);
});

test("the shed's things start as its spec says", () => {
  const spec = JSON.parse(readFileSync(new URL('../../../assets/shed_interior.json', import.meta.url)));
  const state = newGame();
  ['feed_trough', 'water_basin', 'dung_pile'].forEach((id) => {
    const { states, defaultState } = spec.objects.find((o) => o.id === id);
    assert.equal(inShed(state, id), defaultState);
    if (id === 'dung_pile') assert.ok(Object.hasOwn(states, String(HERD.dungAtMost)));
  });
});

test('a fleece is shorn when it is ready, and grows back', () => {
  const state = newGame();
  const ready = herdOf(state).find((id) => lookAt(state, id).isWoolly);
  const other = herdOf(state).find((id) => !lookAt(state, id).isWoolly);
  assert.equal(shear(state, other), null);

  const fleece = shear(state, ready);
  const { name, color } = lookAt(state, ready);
  assert.equal(fleece.from, name);
  assert.equal(fleece.colorKey, color.colorKey);
  assert.ok(fleece.kg > 0 && Number.isInteger(fleece.coins) && fleece.coins > 0);
  assert.deepEqual(state.herd.wool, [fleece]);
  assert.equal(lookAt(state, ready).wool, 'shorn');
  assert.equal(shear(state, ready), null);

  sleep(state, HERD.fleeceNights - 1);
  assert.equal(lookAt(state, ready).wool, 'half');
  assert.equal(lookAt(state, ready).woolNights, 1);
  sleep(state, 1);
  assert.equal(lookAt(state, ready).isWoolly, true);
  assert.equal(lookAt(state, ready).woolNights, 0);
});

test('finer, heavier and happier wool is worth more', () => {
  const average = { fiberDiameter: 25, density: 50, stapleLength: 10, size: 65 };
  const worth = (traits, mood = 50, suri = false) => fleeceFrom({ ...average, ...traits }, { mood, suri }).coins;
  assert.equal(worth({}), WOOL.kg * WOOL.perKg);
  assert.equal(worth({ fiberDiameter: 21 }), 2 * worth({}));
  assert.equal(worth({ fiberDiameter: 29 }), worth({}) / 2);
  ['density', 'stapleLength', 'size'].forEach((trait) => {
    assert.ok(worth({ [trait]: average[trait] * 1.2 }) > worth({}), trait);
  });
  assert.ok(worth({}, 100) > worth({}) && worth({}, 0) < worth({}));
  assert.ok(worth({}, 50, true) > worth({}));
  assert.deepEqual([17, 21, 25, 28, 33].map(gradeOf), ['Royal', 'Baby', 'Superfine', 'Medium', 'Coarse']);
});

test('feeding them well pays for the hay', () => {
  // The same herds, with hay every night and without, over a fleece's growing.
  let fed = 0;
  let unfed = 0;
  for (let i = 0; i < 30; i++) {
    const state = newGame();
    const { world } = state.genetics;
    herdOf(state).forEach((id) => {
      const fleece = (mood) => fleeceFrom(world.phenotype(id), { mood }).coins;
      state.herd.fed = 0;
      unfed += fleece(50);
      state.herd.fed = 1;
      genetics.hooks.getNutritionScore = (of) => state.herd.nutritionOf(of);
      fed += fleece(50 + HERD.fleeceNights * HERD.night.hay);
      delete genetics.hooks.getNutritionScore;
      genetics.hooks.getNutritionScore = () => 0;
    });
  }
  assert.ok((fed - unfed) / 30 > HERD.fleeceNights * HERD.hayCost, `${unfed} -> ${fed}`);
});

test('only the player\'s own are fed by the player', () => {
  const state = newGame();
  const [id] = herdOf(state);
  state.herd.fed = 0.5;
  assert.equal(state.herd.nutritionOf(id), 0.5);
  const [stranger] = state.genetics.world.pedigree.herdOf('family:fine_fleece');
  assert.equal(state.herd.nutritionOf(stranger.id), 0);
});

test('hay is bought by the bale, and fleeces sold one by one or all at once', () => {
  const state = newGame();
  const { bag, herd } = state;
  assert.equal(buyHay(state), true);
  assert.equal(herd.hay, HERD.startHay + 1);
  bag.coins = HERD.hayCost - 1;
  assert.equal(canBuyHay(state), false);
  assert.equal(buyHay(state), false);

  const fleece = (coins) => ({ from: 'Nube', colorKey: 'white', grade: 'Baby', kg: 2, coins });
  herd.wool = [fleece(30), fleece(90), fleece(60)];
  bag.coins = 0;
  assert.deepEqual(woolToSell(state).map(({ coins }) => coins), [90, 60, 30], 'the dearest first');
  assert.equal(woolWorth(state), 180);
  assert.equal(sellFleece(state, woolToSell(state)[1]), 60);
  assert.equal(sellFleece(state, fleece(60)), 0, 'not one they do not have');
  assert.equal(bag.coins, 60);
  assert.equal(sellWool(state), 120);
  assert.deepEqual([bag.coins, herd.wool.length], [180, 0]);
});

test('a rancher with wool to sell or to shear is not stuck', () => {
  const state = newGame();
  state.bag.coins = 0;
  state.bag.seeds = {};
  const ready = herdOf(state).find((id) => lookAt(state, id).isWoolly);
  assert.equal(isStuck(state), false, 'one can be shorn');
  shear(state, ready);
  assert.equal(isStuck(state), false, 'and its fleece sold');
  state.herd.wool = [];
  assert.equal(isStuck(state), true);
});

test('how the herd is kept is saved and loaded with the game', () => {
  const state = newGame();
  const [id] = herdOf(state);
  pet(state, id);
  shear(state, id);
  fillTrough(state);
  sleep(state, 1);
  rename(state, id, 'Pelusa');
  const saved = JSON.parse(JSON.stringify(state.save()));
  const again = newGame();
  again.adopt(again.build(saved));
  assert.deepEqual(again.herd.save(), state.herd.save());
  assert.deepEqual(herdOf(again).map((i) => lookAt(again, i)), herdOf(state).map((i) => lookAt(state, i)));

  // What makes no sense is refused.
  [
    (herd) => { herd.care[id].mood = 101; },
    (herd) => { herd.care[id].nights = -1; },
    (herd) => { herd.care = { nobody: herd.care[id] }; },
    (herd) => { herd.hay = -1; },
    (herd) => { herd.fed = 2; },
    (herd) => { herd.wool = [{ coins: 5 }]; },
    (herd) => { herd.news = ['hello']; },
  ].forEach((spoil) => {
    const bad = JSON.parse(JSON.stringify(saved));
    spoil(bad.herd.data);
    assert.throws(() => again.build(bad), { kind: 'damaged' });
  });
});

test('a save from before the alpacas could be kept gets its herd, named and of the right age', () => {
  const state = newGame();
  sleep(state, 40);
  const before = JSON.parse(JSON.stringify(state.save()));
  delete before.herd;
  before.genetics.data.animals.forEach((animal) => { delete animal.name; });
  const loaded = newGame();
  loaded.adopt(loaded.build(before));
  const herd = herdOf(loaded).map((id) => lookAt(loaded, id));
  assert.ok(herd.every(({ name, hearts }) => typeof name === 'string' && hearts === 1.5));
  assert.equal(herd.filter(({ isWoolly }) => isWoolly).length, 1);

  // And one from before there were any alpacas gets a herd that is not too old.
  delete before.genetics;
  loaded.adopt(loaded.build(before));
  assert.equal(loaded.genetics.world.day, 40);
  herdOf(loaded).forEach((id) => {
    const { ageDays } = lookAt(loaded, id);
    assert.ok(ageDays >= 180 && ageDays <= 840, `${ageDays}`);
  });
});

test('the other families ask for their studs what their wool is worth, and the player\'s own are free', () => {
  const state = newGame();
  const owners = studsByOwner(state);
  const families = owners.filter(({ ownerId }) => ownerId !== PLAYER_ID);
  assert.ok(families.length >= 3);
  families.forEach(({ label, studs }) => {
    assert.ok(label.length > 0);
    const fees = studs.map((id) => studFee(state, id));
    fees.forEach((fee) => assert.ok(fee >= STUD_FEE.least && fee % STUD_FEE.step === 0));
    assert.deepEqual(fees, [...fees].sort((a, b) => a - b), 'cheapest first');
    studs.forEach((id) => assert.equal(lookAt(state, id).sex, 'M'));
  });
  const own = owners.find(({ ownerId }) => ownerId === PLAYER_ID);
  if (own) own.studs.forEach((id) => assert.equal(studFee(state, id), 0));
});

// A game with a female who can be mated, and a stud from another family.
function pair() {
  for (;;) {
    const state = newGame();
    state.bag.coins = 5000;
    const damId = herdWith(state, 'F').find((id) => breedingStatus(state, id).can);
    const family = studsByOwner(state).find(({ ownerId }) => ownerId !== PLAYER_ID);
    if (damId) return { state, damId, sireId: family.studs[0] };
  }
}

test('mating costs the fee, and then there is nothing to tell for a few days', () => {
  const { state, damId, sireId } = pair();
  const fee = studFee(state, sireId);
  state.bag.coins = fee - 1;
  assert.deepEqual(mate(state, sireId, damId), { ok: false, reason: 'coins' });
  state.bag.coins = fee;
  assert.deepEqual(mate(state, sireId, damId), { ok: true });
  assert.equal(state.bag.coins, 0);
  assert.equal(lookAt(state, damId).pregnancy, null, 'whether it took is not shown');
  assert.deepEqual(breedingStatus(state, damId), { can: false, why: 'waiting', days: BREEDING.spitOff.minDays });
  assert.equal(mayBeExpecting(state, damId), false);
  sleep(state, BREEDING.spitOff.minDays);
  assert.equal(breedingStatus(state, damId).can, true);
  assert.equal(mayBeExpecting(state, damId), true);
});

test('a spit-off test shows who is expecting, and so does trying again', () => {
  let tested = 0;
  let refused = 0;
  while (tested < 5 || refused < 5) {
    const { state, damId, sireId } = pair();
    mate(state, sireId, damId);
    sleep(state, BREEDING.spitOff.minDays);
    const { pregnancy } = state.genetics.world.pedigree.get(damId);
    if (pregnancy && tested < 5) {
      if (spitOff(state, damId)) {
        tested += 1;
        assert.equal(breedingStatus(state, damId).why, 'expecting');
        assert.equal(breedingStatus(state, damId).days, GESTATION_DAYS - BREEDING.spitOff.minDays);
        assert.equal(mayBeExpecting(state, damId), false, 'now it is certain');
      }
    } else if (pregnancy) {
      const { coins } = state.bag;
      assert.deepEqual(mate(state, sireId, damId), { ok: false, reason: 'spits' });
      assert.equal(state.bag.coins, coins, 'nothing is paid');
      assert.equal(breedingStatus(state, damId).why, 'expecting');
      refused += 1;
    } else {
      assert.equal(spitOff(state, damId), false);
    }
  }
});

test('a cria is born, named, the player\'s, and small until it is grown', () => {
  let born = 0;
  let lost = 0;
  while (born < 4 || lost < 1) {
    const { state, damId, sireId } = pair();
    mate(state, sireId, damId);
    const { pregnancy } = state.genetics.world.pedigree.get(damId);
    if (!pregnancy) continue;
    let news = [];
    for (let i = 0; i < GESTATION_DAYS + GESTATION_JITTER_DAYS + 1 && news.length === 0; i++) {
      fillBasin(state);
      sleep(state, 1);
      news = state.herd.news;
    }
    if (news.length === 0) continue; // she lost it, and nobody knew
    const [{ kind, id, cause, isNewborn }] = news;
    const view = lookAt(state, id);
    assert.equal(view.parents.damId, damId);
    assert.equal(view.parents.sireId, sireId);
    if (kind === 'died') {
      lost += 1;
      assert.ok(isNewborn && typeof cause === 'string');
      assert.ok(!herdOf(state).includes(id));
      continue;
    }
    born += 1;
    assert.equal(kind, 'born');
    assert.equal(typeof view.name, 'string');
    assert.ok(herdOf(state).includes(id));
    assert.equal(view.isCria, true);
    assert.equal(view.isWoolly, false);
    assert.equal(breedingStatus(state, damId).why, 'resting');
    assert.equal(breedingStatus(state, damId).days, POSTPARTUM_REST_DAYS);

    sleep(state, HERD.grownAtDays - 1);
    if (!herdOf(state).includes(id)) continue; // it was ill
    assert.equal(lookAt(state, id).isCria, true);
    assert.equal(lookAt(state, id).woolNights, 1);
    sleep(state, 1);
    assert.equal(lookAt(state, id).isCria, false);
    assert.equal(lookAt(state, id).isWoolly, true, 'its first fleece');
    if (view.sex === 'F') {
      const status = breedingStatus(state, id);
      assert.deepEqual([status.why, status.days], ['young', MIN_BREED_AGE_F - HERD.grownAtDays]);
    } else {
      assert.equal(breedingStatus(state, id).why, 'male');
    }
  }
});

test('the quipu knows whose son or daughter someone is', () => {
  const { state, damId, sireId } = pair();
  const { world } = state.genetics;
  assert.equal(kinOf(state, sireId, damId), null, 'a stranger');
  const father = lookAt(state, damId).parents.sireId;
  assert.equal(kinOf(state, father, damId), 'father');

  const add = (sex, sire, dam) => {
    const base = world.pedigree.get(damId);
    const { id } = world.pedigree.add({
      ...base, id: null, name: null, sex, sireId: sire, damId: dam, birthDay: world.day, pregnancy: null,
    });
    world.quipu.record(id);
    return id;
  };
  const son = add('M', sireId, damId);
  const daughter = add('F', sireId, damId);
  assert.equal(kinOf(state, son, damId), 'son');
  assert.equal(kinOf(state, son, daughter), 'brother');
  const half = add('F', sireId, null);
  assert.equal(kinOf(state, son, half), 'half brother');
  const granddaughter = add('F', null, daughter);
  assert.equal(kinOf(state, sireId, granddaughter), 'grandfather');
  assert.equal(kinOf(state, son, granddaughter), 'uncle');
  const grandson = add('M', null, half);
  assert.equal(kinOf(state, grandson, granddaughter), 'cousin');
});

test('a game with no alpacas left goes on', () => {
  const state = newGame();
  const { world } = state.genetics;
  herdOf(state).forEach((id) => world.die(world.pedigree.get(id), 0, 'weak_cria'));
  assert.deepEqual(herdOf(state), []);
  sleep(state, 2, 'rainy');
  assert.equal(inShed(state, 'dung_pile'), '0');
  assert.deepEqual(state.herd.news, []);
  passNight(state, true);
});
