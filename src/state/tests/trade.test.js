// Coins, seeds and trading: that every crop is worth growing, that nobody can buy what they
// can't pay for or sell what they don't have, and that a rancher with nothing is helped.

import test from 'node:test';
import assert from 'node:assert/strict';

import { CALENDAR, CROPS, GIFT_SEEDS, START } from '../../config.js';
import GameState from '../GameState.js';
import { nightsToGrow } from '../FarmState.js';
import { herdOf, shear } from '../alpacas.js';
import {
  buySeed, canBuy, cropsToSell, cropsWorth, giveSeeds, goodsToday, isStuck, ripensInTime, sellAll, sellCrop,
} from '../trade.js';

const FIRST_DAY = Object.fromEntries(CALENDAR.seasons.map((season, i) => [season, i * CALENDAR.daysPerSeason]));

const newGame = (firstDay = 0) => new GameState({ events: [], firstDay });

const goods = (season) => goodsToday(newGame(FIRST_DAY[season]).time);

test('a new game has coins and seeds to start with, that grow in its first season', () => {
  const { bag, time } = newGame();
  assert.equal(bag.coins, START.coins);
  assert.deepEqual(bag.seeds, START.seeds);
  Object.keys(START.seeds).forEach((id) => assert.ok(goodsToday(time).includes(id), id));

  // Every game has a bag of its own.
  bag.useSeed('potato');
  assert.equal(newGame().bag.seedsOf('potato'), START.seeds.potato);
});

test('the store sells what is in season, cheapest first', () => {
  assert.deepEqual(goods('Spring'), ['potato', 'strawberry']);
  assert.deepEqual(goods('Summer'), ['choclo', 'aji']);
  assert.deepEqual(goods('Fall'), ['quinoa', 'aji', 'goldenberry']);
  assert.deepEqual(goods('Winter'), ['maca', 'muna']);
});

// What a tile earns in one season, planted on its first morning and never left dry.
function earns(id) {
  const { regrow, seedCost, price } = CROPS[id];
  const nights = CALENDAR.daysPerSeason - 1;
  if (!regrow) return Math.floor(nights / nightsToGrow(id)) * (price - seedCost);
  return (1 + Math.floor((nights - nightsToGrow(id)) / regrow)) * price - seedCost;
}

test('every crop pays, and the ones that regrow cost more and end up paying more', () => {
  Object.entries(CROPS).forEach(([id, { regrow, seedCost, price }]) => {
    assert.ok(Number.isInteger(seedCost) && seedCost > 0 && Number.isInteger(price) && price > 0, id);
    if (!regrow) assert.ok(price > seedCost, id);
  });
  CALENDAR.seasons.forEach((season) => {
    const [once, again] = [false, true].map((r) => goods(season).filter((id) => Boolean(CROPS[id].regrow) === r));
    once.forEach((a) => again.forEach((b) => {
      assert.ok(CROPS[b].seedCost > CROPS[a].seedCost, `${b} seeds cost more than ${a}`);
      assert.ok(earns(b) > earns(a) && earns(b) < 2 * earns(a), `${b} pays more than ${a}, within reason`);
    }));
  });
});

test('buying takes the coins and gives the seed, or does nothing', () => {
  const state = newGame();
  state.bag.coins = CROPS.strawberry.seedCost + 1;
  assert.equal(buySeed(state, 'strawberry'), true);
  assert.deepEqual([state.bag.coins, state.bag.seedsOf('strawberry')], [1, 1]);

  const before = JSON.stringify(state.bag);
  assert.equal(buySeed(state, 'potato'), false, 'too dear');
  state.bag.coins = CROPS.choclo.seedCost;
  assert.equal(buySeed(state, 'choclo'), false, 'not in Spring');
  state.bag.coins = 1;
  assert.equal(JSON.stringify(state.bag), before);
});

test('selling pays for what there is, one, some or all of it', () => {
  const state = newGame();
  const { bag, farm } = state;
  bag.coins = 0;
  farm.picked = { strawberry: 2, potato: 5 };
  assert.deepEqual(cropsToSell(state), [{ id: 'potato', count: 5 }, { id: 'strawberry', count: 2 }]);
  const worth = 5 * CROPS.potato.price + 2 * CROPS.strawberry.price;
  assert.equal(cropsWorth(state), worth);

  assert.equal(sellCrop(state, 'potato'), CROPS.potato.price);
  assert.equal(sellCrop(state, 'potato', 2), 2 * CROPS.potato.price);
  assert.equal(farm.picked.potato, 2);
  assert.equal(sellCrop(state, 'maca'), 0, 'none of those');
  assert.equal(sellCrop(state, 'strawberry', 9), 2 * CROPS.strawberry.price, 'no more than there are');
  assert.equal(sellAll(state), 2 * CROPS.potato.price);
  assert.equal(bag.coins, worth);
  assert.deepEqual(cropsToSell(state), []);
  assert.equal(sellAll(state), 0);
});

test('a crop is said to be ripe in time exactly when it would be', () => {
  Object.keys(CROPS).forEach((id) => {
    const { seasons } = CROPS[id];
    const lastDay = FIRST_DAY[seasons.at(-1)] + CALENDAR.daysPerSeason - 1;
    [[lastDay - nightsToGrow(id), true], [lastDay - nightsToGrow(id) + 1, false], [lastDay, false]].forEach(([day, ripe]) => {
      const state = newGame(day);
      const { time, farm, bag } = state;
      assert.equal(ripensInTime(id, time), ripe, `${id}, planted on day ${day}`);
      bag.addSeeds(id, 1);
      const use = (item) => farm.use(item, 1, 1, { time, bag, tillable: true });
      use({ tool: 'hoe' });
      use({ seeds: id });
      for (let night = 0; night < nightsToGrow(id); night++) {
        use({ tool: 'watering_can' });
        state.nextDay();
      }
      assert.equal(use({ tool: 'hoe' }) === 'pick', ripe, `${id}, planted on day ${day}`);
    });
  });
});

test('a rancher with no way to go on is given seeds, and nobody else is', () => {
  CALENDAR.seasons.forEach((season) => {
    const state = newGame(FIRST_DAY[season]);
    const { bag, farm, herd, time } = state;
    const [cheapest] = goodsToday(time);
    const broke = () => {
      bag.coins = CROPS[cheapest].seedCost - 1;
      bag.seeds = {};
      farm.picked = {};
      farm.plots = {};
      herd.wool = [];
    };
    herdOf(state).forEach((id) => shear(state, id)); // no wool for days to come
    broke();
    assert.ok(isStuck(state), season);
    const outOfSeason = Object.keys(CROPS).find((id) => !goodsToday(time).includes(id));
    bag.seeds[outOfSeason] = 5;
    assert.ok(isStuck(state), 'seeds for another season are no use now');

    const waysOut = [
      () => { bag.coins += 1; },
      () => { bag.seeds[cheapest] = 1; },
      () => { farm.picked[cheapest] = 1; },
      () => { farm.plots['1,1'] = { wet: true, bareNights: 0, crop: { id: cheapest, phase: 0, nights: 1, dryNights: 0, dead: null } }; },
    ];
    waysOut.forEach((wayOut) => {
      broke();
      wayOut();
      assert.ok(!isStuck(state), String(wayOut));
    });
    farm.plots['1,1'].crop.dead = 'thirst';
    assert.ok(isStuck(state), 'a dead crop is no way out');

    broke();
    assert.deepEqual(giveSeeds(state), { id: cheapest, count: GIFT_SEEDS });
    assert.equal(bag.seedsOf(cheapest), GIFT_SEEDS);
    assert.ok(!isStuck(state));
    assert.ok(canBuy(state, cheapest) === false);
  });
});

// --- Saving -----------------------------------------------------------------------------

// The game as a save file would bring it back, after `change` has been at the file.
function reload(state, change = () => {}) {
  const saved = JSON.parse(JSON.stringify(state.save()));
  change(saved);
  const later = newGame();
  later.adopt(later.build(saved));
  return later;
}

test('coins, seeds and who the rancher has met are saved', () => {
  const state = newGame();
  state.bag.coins = 1234;
  state.bag.seeds = { potato: 0, strawberry: 7 };
  state.people.meet('rosa');
  const later = reload(state);
  assert.deepEqual([later.bag.coins, later.bag.seeds], [1234, { potato: 0, strawberry: 7 }]);
  assert.ok(later.people.hasMet('rosa') && !later.people.hasMet('mateo'));
});

test('a save from before there was a store gets what a new game starts with', () => {
  const state = newGame();
  state.farm.picked = { potato: 12 };
  const later = reload(state, (saved) => { delete saved.bag; delete saved.people; });
  assert.deepEqual([later.bag.coins, later.bag.seeds, later.people.met], [START.coins, START.seeds, {}]);
  assert.equal(sellAll(later), 12 * CROPS.potato.price, 'and can sell what was picked before');
});

test('a save with impossible coins or seeds is refused', () => {
  [
    (bag) => { bag.coins = -5; },
    (bag) => { bag.coins = 2.5; },
    (bag) => { bag.coins = '100'; },
    (bag) => { bag.coins = null; },
    (bag) => { bag.seeds = null; },
    (bag) => { bag.seeds.potato = -1; },
    (bag) => { bag.seeds.potato = 'many'; },
  ].forEach((damage) => {
    assert.throws(() => reload(newGame(), ({ bag: { data } }) => damage(data)), { kind: 'damaged' }, String(damage));
  });
});
