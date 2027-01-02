// What the people of the town do for the rancher: better tools, ponchos, meals, bouquets and
// friends, the notice board and the mayor's presents; and that all of it is saved.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  BOUQUET, CALENDAR, CROPS, FRIENDS, MEALS, NOTICES, PONCHOS, PRESENTS, TOOL_LEVELS, WEAVER_PAYS,
} from '../../config.js';
import { PEOPLE } from '../../world/people.js';
import GameState from '../GameState.js';
import { nightsToGrow } from '../FarmState.js';
import { DAYS_PER_YEAR } from '../TimeState.js';
import { herdOf, lookAt, pet, shear } from '../alpacas.js';
import { buyBouquet, canTie, flowersPicked, tieBouquet } from '../bouquets.js';
import { comingUp, takePresent } from '../festivals.js';
import { asks, canGiveBouquet, giveBouquet, pays } from '../friends.js';
import { canEat, eat, mealToday, paceToday, pettingToday, pickedOneMore } from '../meals.js';
import { canHandIn, handIn, haveFor, noticesOf, tidyNotices } from '../notices.js';
import { buyPoncho, canBuyPoncho, hasPoncho, isWearing, wear } from '../ponchos.js';
import { TOOLS, canUpgrade, nextLevel, tilesWorked, toolLevel, upgrade, upgradeCost } from '../tools.js';
import {
  buySeed, cropPrice, cropsToSell, dealerOf, goodsToday, ripensInTime, seedCost, sellAll, sellFleece, sellWool,
  woolPrice, woolToSell, woolWorth,
} from '../trade.js';

const read = (file) => JSON.parse(readFileSync(new URL(`../../../assets/${file}`, import.meta.url)));
const { list: events } = read('time_weather_hud.json').events;

const newGame = ({ firstDay = 0, coins = 1000 } = {}) => {
  const state = new GameState({ events, firstDay });
  state.bag.coins = coins;
  return state;
};
const dayOf = (wanted) => {
  const { season, day } = events.find(({ id }) => id === wanted);
  return CALENDAR.seasons.indexOf(season) * CALENDAR.daysPerSeason + day - 1;
};
const befriend = (state, id) => { state.people.hearts[id] = FRIENDS.hearts; };

// The game as a save file would bring it back, after `change` has been at the file.
function reload(state, change = () => {}) {
  const saved = JSON.parse(JSON.stringify(state.save()));
  change(saved);
  const later = newGame();
  later.adopt(later.build(saved));
  return later;
}

// --- The blacksmith ---------------------------------------------------------------------

test('a tool is made better a level at a time, for the coins, until it is as good as it gets', () => {
  TOOLS.forEach((tool) => {
    const state = newGame({ coins: TOOL_LEVELS[1].cost - 1 });
    const { bag } = state;
    assert.equal(toolLevel(state, tool), TOOL_LEVELS[0]);
    assert.equal(upgrade(state, tool), false, 'a coin short');
    assert.deepEqual([bag.coins, bag.levelOf(tool)], [TOOL_LEVELS[1].cost - 1, 0]);

    TOOL_LEVELS.slice(1).forEach((level, i) => {
      assert.equal(nextLevel(state, tool), level);
      bag.coins = level.cost + 7;
      assert.equal(upgrade(state, tool), true);
      assert.deepEqual([bag.coins, bag.levelOf(tool), toolLevel(state, tool)], [7, i + 1, level]);
    });
    bag.coins = 1e6;
    assert.equal(nextLevel(state, tool), undefined);
    assert.ok(!canUpgrade(state, tool) && !upgrade(state, tool));
    assert.equal(bag.coins, 1e6);
    TOOLS.filter((other) => other !== tool).forEach((other) => assert.equal(bag.levelOf(other), 0, 'only that one'));
  });
});

test('better tools work more tiles, the one they are aimed at first', () => {
  const [plain, bronze, silver] = TOOL_LEVELS;
  const at = [10, 20];
  const up = [0, -1];
  assert.deepEqual(tilesWorked(plain, at, up), [at]);
  assert.deepEqual(tilesWorked(bronze, at, up), [at, [9, 20], [11, 20]]);
  assert.deepEqual(tilesWorked(bronze, at, [1, 0]), [at, [10, 19], [10, 21]]);
  [up, [0, 1], [1, 0], [-1, 0]].forEach(([dc, dr]) => {
    const tiles = tilesWorked(silver, at, [dc, dr]);
    assert.deepEqual(tiles[0], at);
    assert.equal(new Set(tiles.map(String)).size, silver.abreast * silver.rows);
    // The rows go on ahead, away from the rancher.
    tiles.forEach(([c, r]) => {
      const ahead = (c - at[0]) * dc + (r - at[1]) * dr;
      const aside = Math.abs((c - at[0]) * dr) + Math.abs((r - at[1]) * dc);
      assert.ok(ahead >= 0 && ahead < silver.rows && aside <= 1, `${c},${r} going ${dc},${dr}`);
    });
  });
});

test('better shears bring home more wool, and more coins', () => {
  const fleeces = TOOL_LEVELS.map((_, level) => {
    const state = newGame();
    state.genetics.world.seed = 1; // (the same first herd in each)
    state.bag.tools.shears = level;
    const id = herdOf(state)[0];
    const { mood } = state.herd.care[id];
    const { kg, coins } = shear(state, id);
    return { kg, coins, mood };
  });
  assert.ok(fleeces.every(({ kg, coins }) => kg > 0 && coins > 0));
  // The herds differ from game to game, so compare the rule itself on one animal.
  const state = newGame();
  const [id] = herdOf(state);
  const saved = JSON.parse(JSON.stringify(state.save()));
  const shorn = TOOL_LEVELS.map((_, level) => {
    const again = newGame();
    again.adopt(again.build(JSON.parse(JSON.stringify(saved))));
    again.bag.tools.shears = level;
    return shear(again, id);
  });
  TOOL_LEVELS.slice(1).forEach(({ wool }, i) => {
    assert.ok(shorn[i + 1].kg > shorn[i].kg && shorn[i + 1].coins > shorn[i].coins);
    assert.ok(Math.abs(shorn[i + 1].coins / shorn[0].coins - wool) < 0.1, `${shorn[i + 1].coins} for ${shorn[0].coins}`);
    assert.equal(shorn[i + 1].grade, shorn[0].grade);
  });
});

// --- The weaver -------------------------------------------------------------------------

test('the weaver pays more than the general store for fine wool, and has no use for coarse', () => {
  const state = newGame({ coins: 0 });
  const fleece = (grade, coins) => ({ grade, coins, kg: 2, from: 'Test', colorKey: 'white' });
  const grades = ['Royal', 'Baby', 'Superfine', 'Medium', 'Coarse'];
  state.herd.wool = grades.map((grade) => fleece(grade, 100));
  const [royal, baby, superfine, medium, coarse] = state.herd.wool;
  assert.deepEqual(state.herd.wool.map((one) => woolPrice(state, one)), [100, 100, 100, 100, 100]);
  const paid = state.herd.wool.map((one) => woolPrice(state, one, 'jacinta'));
  assert.deepEqual(paid, grades.map((grade) => Math.round(100 * (WEAVER_PAYS[grade] || 0))));
  assert.ok(paid[0] > paid[1] && paid[1] > paid[2] && paid[2] > paid[3] && paid[3] > 100 && paid[4] === 0);

  assert.deepEqual(woolToSell(state, 'jacinta'), [royal, baby, superfine, medium]);
  assert.equal(sellFleece(state, coarse, 'jacinta'), 0);
  assert.equal(state.herd.wool.length, 5);
  assert.equal(sellFleece(state, baby, 'jacinta'), paid[1]);
  assert.equal(sellFleece(state, baby, 'jacinta'), 0, 'it is gone');
  const worth = woolWorth(state, 'jacinta');
  assert.equal(worth, paid[0] + paid[2] + paid[3]);
  assert.equal(sellWool(state, 'jacinta'), worth);
  assert.deepEqual([state.herd.wool, state.bag.coins], [[coarse], worth + paid[1]]);
  assert.equal(sellWool(state), 100, 'the store takes the rest');
});

test('a poncho is bought once, put on, and taken off and put on again for nothing', () => {
  const ids = Object.keys(PONCHOS);
  const state = newGame({ coins: PONCHOS[ids[0]].price });
  const { bag, player } = state;
  assert.equal(player.poncho, null, 'everyone starts in their own clothes');
  wear(state, ids[0]);
  assert.equal(player.poncho, null, 'not theirs yet');

  assert.equal(buyPoncho(state, ids[0]), true);
  assert.ok(bag.coins === 0 && hasPoncho(state, ids[0]) && isWearing(state, ids[0]));
  bag.coins = 1e4;
  assert.ok(!canBuyPoncho(state, ids[0]) && !buyPoncho(state, ids[0]), 'one of each is enough');
  assert.equal(buyPoncho(state, ids[1]), true);
  assert.ok(isWearing(state, ids[1]) && !isWearing(state, ids[0]));
  const { coins } = bag;
  wear(state, ids[0]);
  assert.ok(isWearing(state, ids[0]));
  wear(state, null);
  assert.equal(player.poncho, null);
  assert.deepEqual([bag.coins, player.ponchos], [coins, [ids[0], ids[1]]]);
});

test('every poncho is drawn on both ranchers, as an outfit of their sheets', () => {
  const { sheets, portraits, ranchers } = read('ranchers.json');
  assert.deepEqual(sheets.outfits, ['own', ...Object.keys(PONCHOS)]);
  const pngSize = (file) => {
    const png = readFileSync(new URL(`../../../${file}`, import.meta.url));
    return [png.readUInt32BE(16), png.readUInt32BE(20)];
  };
  const outfits = sheets.outfits.length;
  Object.entries(ranchers).forEach(([id, files]) => {
    Object.entries(sheets.sizes).forEach(([size, { frameSize: [w, h] }]) => {
      assert.deepEqual(pngSize(files[size]), [w * sheets.columns.length, h * sheets.rows.length * outfits], `${id} ${size}`);
    });
    const { frameSize: [w, h], moods } = portraits;
    assert.deepEqual(pngSize(files.portrait), [w * Object.keys(moods).length, h * outfits], `${id}'s portrait`);
  });
});

// --- The inn ----------------------------------------------------------------------------

test('there is one meal a day, which does its good until the next morning', () => {
  const state = newGame({ coins: 200 });
  const { bag } = state;
  assert.deepEqual([mealToday(state), paceToday(state), pettingToday(state)], [null, 1, 1]);
  assert.equal(eat(state, 'api'), true);
  assert.deepEqual([bag.coins, mealToday(state), paceToday(state), pettingToday(state)], [200 - MEALS.api.price, 'api', MEALS.api.pace, 1]);
  Object.keys(MEALS).forEach((id) => assert.ok(!canEat(state, id) && !eat(state, id), 'one is enough'));
  assert.equal(bag.coins, 200 - MEALS.api.price);

  state.nextDay();
  assert.deepEqual([mealToday(state), paceToday(state)], [null, 1]);
  assert.equal(eat(state, 'humitas'), true);
  assert.deepEqual([paceToday(state), pettingToday(state)], [1, MEALS.humitas.petting]);
  state.nextDay();
  bag.coins = MEALS.locro.price - 1;
  assert.ok(!canEat(state, 'locro') && canEat(state, 'api'));
});

test('humitas double what petting does', () => {
  const gained = (meal) => {
    const state = newGame();
    const [id] = herdOf(state);
    state.herd.care[id].mood = 10;
    if (meal) eat(state, meal);
    pet(state, id);
    return state.herd.care[id].mood - 10;
  };
  // (Another herd each time, so it is the rule on average that counts.)
  const average = (meal) => Array.from({ length: 60 }, () => gained(meal)).reduce((a, b) => a + b) / 60;
  const [plain, double] = [average(null), average('humitas')];
  assert.ok(double > 1.6 * plain && double < 2.4 * plain, `${double} for ${plain}`);
});

test('after a locro every 4th crop picked brings one more', () => {
  const state = newGame();
  state.farm.picked = { potato: 0 };
  const pick = () => {
    state.farm.picked.potato += 1;
    return pickedOneMore(state, 'potato');
  };
  assert.deepEqual([pick(), pick(), pick(), pick()], [false, false, false, false]);
  eat(state, 'locro');
  assert.deepEqual(Array.from({ length: 9 }, pick), [false, false, false, true, false, false, false, true, false]);
  assert.equal(state.farm.picked.potato, 4 + 9 + 2);
  state.nextDay();
  assert.deepEqual(Array.from({ length: 4 }, pick), [false, false, false, false]);
});

// --- The florist, and friends -----------------------------------------------------------

test('there is a flower for every season, and only the florist deals in them', () => {
  CALENDAR.seasons.forEach((season, i) => {
    const { time } = newGame({ firstDay: i * CALENDAR.daysPerSeason });
    const flowers = goodsToday(time, 'marisol');
    assert.ok(flowers.length > 0, season);
    assert.ok(flowers.every((id) => CROPS[id].flower && ripensInTime(id, time)));
    assert.ok(goodsToday(time).every((id) => !CROPS[id].flower));
  });

  const state = newGame({ coins: 12 });
  assert.equal(buySeed(state, 'lily'), true);
  assert.equal(state.bag.coins, 0);
  state.farm.picked = { lily: 2, potato: 1 };
  assert.deepEqual(cropsToSell(state, 'marisol'), [{ id: 'lily', count: 2 }]);
  assert.deepEqual(cropsToSell(state), [{ id: 'potato', count: 1 }]);
  assert.equal(sellAll(state, 'marisol'), 2 * CROPS.lily.price);
  assert.deepEqual(state.farm.picked, { lily: 0, potato: 1 });
});

test('a bouquet is tied from three flowers, those there are most of first, or bought', () => {
  const state = newGame({ coins: BOUQUET.price });
  const { bag, farm } = state;
  farm.picked = { lily: 1, kantuta: 1, potato: 9 };
  assert.ok(flowersPicked(state) === 2 && !canTie(state) && !tieBouquet(state));
  farm.picked = { lily: 4, kantuta: 1, potato: 9 };
  assert.equal(tieBouquet(state), true);
  assert.deepEqual([farm.picked, bag.bouquets], [{ lily: 1, kantuta: 1, potato: 9 }, 1]);
  farm.picked.lupine = 1;
  assert.equal(tieBouquet(state), true);
  assert.deepEqual([farm.picked, bag.bouquets], [{ lily: 0, kantuta: 0, lupine: 0, potato: 9 }, 2]);
  assert.equal(bag.coins, BOUQUET.price, 'for nothing');

  assert.equal(buyBouquet(state), true);
  assert.deepEqual([bag.coins, bag.bouquets, buyBouquet(state)], [0, 3, false]);
  // Growing them is worth it.
  Object.values(CROPS).filter(({ flower }) => flower)
    .forEach(({ name, price }) => assert.ok(BOUQUET.flowers * price <= BOUQUET.price + 10, `three of ${name} cost more than a bouquet`));
});

test('a bouquet a day makes a friend after three, and at once on a birthday', () => {
  const state = newGame({ firstDay: dayOf('mateo_birthday') });
  const { bag, people } = state;
  assert.equal(giveBouquet(state, 'rosa'), null, 'there is none to give');
  bag.bouquets = 9;
  assert.equal(giveBouquet(state, 'mateo'), 'birthday');
  assert.ok(people.isFriend('mateo') && !people.isFriend('rosa'));
  assert.ok(!canGiveBouquet(state, 'mateo'), 'it would be wasted on a friend');

  assert.equal(giveBouquet(state, 'rosa'), 'thanks');
  assert.deepEqual([people.heartsOf('rosa'), bag.bouquets], [1, 7]);
  assert.equal(giveBouquet(state, 'rosa'), null, 'one a day');
  state.nextDay();
  assert.equal(giveBouquet(state, 'rosa'), 'thanks');
  state.nextDay();
  assert.equal(giveBouquet(state, 'rosa'), 'friend');
  assert.deepEqual([people.isFriend('rosa'), bag.bouquets], [true, 5]);
});

test('friends ask less and pay more, in their own shop only', () => {
  const state = newGame();
  const prices = () => ({
    buy: seedCost(state, 'potato'), sell: cropPrice(state, 'potato'), flower: cropPrice(state, 'lily'), hoe: upgradeCost(state, 'hoe'),
  });
  const before = prices();
  befriend(state, 'rosa');
  const after = prices();
  assert.ok(after.buy < before.buy && after.sell > before.sell);
  assert.deepEqual([after.flower, after.hoe], [before.flower, before.hoe]);
  befriend(state, 'mateo');
  assert.equal(upgradeCost(state, 'hoe'), before.hoe * (1 - FRIENDS.percent / 100));

  // Whole coins, never worse than for a stranger, and nobody can go round in circles.
  Object.values(PEOPLE).forEach((_, i) => befriend(state, Object.keys(PEOPLE)[i]));
  Object.entries(CROPS).forEach(([id, { regrow }]) => {
    [seedCost(state, id), cropPrice(state, id)].forEach((coins) => assert.ok(Number.isInteger(coins) && coins > 0, id));
    if (!regrow) assert.ok(cropPrice(state, id) > seedCost(state, id));
  });
  assert.ok(asks(state, 'rosa', 10) === 9 && pays(state, 'rosa', 10) === 11);
});

// --- The notice board -------------------------------------------------------------------

test('a new game has a notice up, and there are never too many or two of a kind', () => {
  const state = newGame();
  assert.equal(noticesOf(state).length, 1);
  const wanted = new Set();
  let most = 0;
  for (let day = 0; day < 2 * DAYS_PER_YEAR; day++) {
    const notices = noticesOf(state);
    most = Math.max(most, notices.length);
    assert.ok(notices.length <= NOTICES.atOnce);
    ['crop', 'from'].forEach((what) => assert.equal(new Set(notices.map((n) => n[what])).size, notices.length, `two of a ${what}`));
    notices.forEach((notice) => {
      wanted.add(notice.crop);
      assert.ok(PEOPLE[notice.from] && CROPS[notice.crop]);
      assert.notEqual(notice.from, dealerOf(notice.crop), 'nobody asks for what they buy anyway');
      assert.ok(notice.due >= state.time.absoluteDay);
      assert.ok(notice.count >= NOTICES.count[0] && notice.count <= NOTICES.count[1]);
      assert.equal(notice.coins % NOTICES.step, 0);
      const worth = notice.count * CROPS[notice.crop].price;
      assert.ok(notice.coins > worth * 1.3 && notice.coins < worth * 1.7, `${notice.coins} for ${worth}`);
    });
    state.nextDay();
  }
  assert.equal(most, NOTICES.atOnce);
  assert.ok(wanted.size >= 9, `they only ever want ${[...wanted]}`);
});

test('there is time to grow what a notice asks for, from the day it is put up', () => {
  const state = newGame();
  let asked = 0;
  for (let day = 0; day < DAYS_PER_YEAR; day++) {
    const today = state.time.absoluteDay;
    if (state.town.asked > asked) {
      const { crop, due } = state.town.notices.at(-1);
      assert.ok(ripensInTime(crop, state.time), crop);
      assert.ok(today + nightsToGrow(crop) + NOTICES.spareDays[0] <= due, crop);
      asked = state.town.asked;
    }
    state.nextDay();
  }
  assert.ok(asked >= 12, `${asked} in a year`); // also if the rancher never hands anything in
});

test('handing in takes the crops and pays once; too few are not taken', () => {
  const state = newGame({ coins: 0 });
  const { bag, farm } = state;
  const [notice] = noticesOf(state);
  farm.picked[notice.crop] = notice.count - 1;
  assert.ok(!canHandIn(state, notice));
  assert.deepEqual([handIn(state, notice), bag.coins, haveFor(state, notice)], [0, 0, notice.count - 1]);
  farm.picked[notice.crop] = notice.count + 2;
  assert.equal(handIn(state, notice), notice.coins);
  assert.deepEqual([bag.coins, farm.picked[notice.crop]], [notice.coins, 2]);
  farm.picked[notice.crop] = 99;
  assert.equal(handIn(state, notice), 0, 'it has been taken down');
  assert.deepEqual([bag.coins, farm.picked[notice.crop]], [notice.coins, 99]);

  // The next one isn't up the same minute.
  assert.deepEqual(noticesOf(state), []);
  for (let i = 0; i < NOTICES.everyDays; i++) state.nextDay();
  assert.equal(noticesOf(state).length, 1);
});

test('looking at the board changes nothing, and a notice comes down the day after it is due', () => {
  const state = newGame();
  const before = JSON.stringify(noticesOf(state));
  for (let i = 0; i < 5; i++) tidyNotices(state);
  assert.equal(JSON.stringify(noticesOf(state)), before);
  const [notice] = noticesOf(state);
  while (state.time.absoluteDay < notice.due) state.nextDay();
  assert.ok(noticesOf(state).includes(notice), 'the last day counts');
  state.nextDay();
  assert.ok(!noticesOf(state).includes(notice));
});

test('at the end of a season nothing is asked for that can no longer be grown', () => {
  CALENDAR.seasons.forEach((_, i) => {
    const state = newGame({ firstDay: (i + 1) * CALENDAR.daysPerSeason - 1 });
    noticesOf(state).forEach(({ crop }) => assert.ok(CROPS[crop].seasons.length > 1, `${crop}, on the last day`));
    state.nextDay();
    assert.equal(noticesOf(state).length, 1, 'a new season, a new notice');
    assert.ok(CROPS[noticesOf(state)[0].crop].seasons.includes(state.time.date.season));
  });
});

// --- The mayor --------------------------------------------------------------------------

test('the calendar goes on into the next year, the soonest first', () => {
  const state = newGame({ firstDay: dayOf('pachamama_day') });
  const next = comingUp(state, 4);
  assert.deepEqual(next.map(({ event }) => event.id), ['pachamama_day', 'aurelio_birthday', 'rosa_birthday', 'shearing_fair']);
  assert.equal(next[0].inDays, 0);
  assert.equal(next[2].inDays, DAYS_PER_YEAR - dayOf('pachamama_day') + dayOf('rosa_birthday'));
  assert.equal(comingUp(state, 99).length, events.length, 'each of them once');
});

test('every festival has a present, once a year', () => {
  const festivals = events.filter(({ type }) => type === 'festival').map(({ id }) => id);
  assert.deepEqual(Object.keys(PRESENTS).sort(), [...festivals].sort());
  festivals.forEach((festival) => {
    const state = newGame({ firstDay: dayOf(festival) });
    const what = () => ({
      coins: state.bag.coins,
      bouquets: state.bag.bouquets,
      hay: state.herd.hay,
      seeds: Object.values(state.bag.seeds).reduce((a, b) => a + b, 0),
    });
    const before = what();
    assert.equal(takePresent(state).festival, festival);
    Object.entries(what()).forEach(([kind, now]) => assert.equal(now - before[kind], PRESENTS[festival][kind] || 0, `${festival}: ${kind}`));
    assert.equal(takePresent(state), null, 'one is enough');
    for (let i = 0; i < DAYS_PER_YEAR; i++) state.time.sleep();
    assert.equal(takePresent(state).festival, festival, 'next year there is another');
  });
  assert.equal(takePresent(newGame({ firstDay: dayOf('rosa_birthday') })), null, 'a birthday is no festival');
});

test('the seeds for Pachamama can still be grown', () => {
  const state = newGame({ firstDay: dayOf('pachamama_day') });
  const { seeds: { id, count } } = takePresent(state);
  assert.ok(ripensInTime(id, state.time) && state.bag.seedsOf(id) >= count);
});

// --- Saving -----------------------------------------------------------------------------

test('what the town has done for the rancher is saved', () => {
  const state = newGame({ firstDay: dayOf('pukllay'), coins: 5000 });
  upgrade(state, 'hoe');
  upgrade(state, 'hoe');
  upgrade(state, 'shears');
  buyPoncho(state, 'lake');
  buyPoncho(state, 'puna');
  wear(state, 'lake');
  eat(state, 'locro');
  pickedOneMore(state, 'aji');
  takePresent(state);
  giveBouquet(state, 'pilar');
  noticesOf(state);

  const later = reload(state);
  ['bag', 'player', 'people', 'town'].forEach((section) => {
    assert.deepEqual(later[section].save(), state[section].save(), section);
  });
  assert.deepEqual([later.bag.levelOf('hoe'), later.bag.levelOf('shears'), later.bag.levelOf('watering_can')], [2, 1, 0]);
  assert.ok(isWearing(later, 'lake') && mealToday(later) === 'locro' && later.people.heartsOf('pilar') === 1);
  assert.equal(takePresent(later), null);
  assert.deepEqual(noticesOf(later), noticesOf(state));
  assert.ok(!canGiveBouquet(later, 'pilar'));
});

test('a save from before there were shops starts them as in a new game', () => {
  const state = newGame({ firstDay: 40, coins: 77 });
  const later = reload(state, (saved) => {
    delete saved.town;
    ['hearts', 'gifts'].forEach((field) => { delete saved.people.data[field]; });
    ['tools', 'bouquets'].forEach((field) => { delete saved.bag.data[field]; });
    ['ponchos', 'poncho', 'meal'].forEach((field) => { delete saved.player.data[field]; });
  });
  assert.equal(later.bag.coins, 77);
  TOOLS.forEach((tool) => assert.equal(toolLevel(later, tool), TOOL_LEVELS[0]));
  assert.deepEqual([later.bag.bouquets, later.player.poncho, mealToday(later)], [0, null, null]);
  assert.equal(later.people.heartsOf('rosa'), 0);
  assert.equal(noticesOf(later).length, 1, 'somebody wants something at once');
});

test('damaged saves are refused, and things that are no longer in the game do no harm', () => {
  const refused = [
    (s) => { s.bag.data.bouquets = -1; },
    (s) => { s.bag.data.tools = { hoe: 'best' }; },
    (s) => { s.player.data.ponchos = [7]; },
    (s) => { s.player.data.poncho = 7; },
    (s) => { s.player.data.meal = { id: 'api' }; },
    (s) => { s.people.data.hearts = { rosa: 1.5 }; },
    (s) => { s.town.data.notices = [{ crop: 'potato' }]; },
    (s) => { s.town.data.nextOn = 'soon'; },
  ];
  refused.forEach((change) => assert.throws(() => reload(newGame(), change), { kind: 'damaged' }, String(change)));

  const today = newGame().time.absoluteDay;
  const later = reload(newGame(), (s) => {
    s.town.data.notices = [
      { from: 'rosa', crop: 'cactus', count: 3, coins: 100, due: today + 9 },
      { from: 'nobody', crop: 'potato', count: 3, coins: 100, due: today + 9 },
    ];
    s.player.data.meal = { id: 'pizza', day: today, crops: 0 };
    s.bag.data.tools = { hoe: 9 };
  });
  assert.ok(noticesOf(later).every(({ crop, from }) => CROPS[crop] && PEOPLE[from]));
  assert.equal(mealToday(later), null);
  assert.equal(toolLevel(later, 'hoe'), TOOL_LEVELS.at(-1));
  assert.ok(lookAt(later, herdOf(later)[0]));
});
