// Buying seeds and hay, and selling crops, flowers and wool, as changes to the game state: what is
// on sale, what it costs, what is paid, and a few seeds for a rancher who has nothing left. The
// prices are in CROPS and HERD (config.js) and, for wool, in wool.js; ui/ShopMenu.js is where
// the player does it.
//
// The general store deals in crops, hay and wool; the florist in flowers; and the weaver in the
// finer wool, which she pays more for. So what there is to sell depends on the shopkeeper, by
// their id in world/people.js. Friends ask less and pay more (friends.js).

import { CROPS, GIFT_SEEDS, HERD, WEAVER_PAYS } from '../config.js';
import { nightsToGrow, seedsInSeason } from './FarmState.js';
import { dateOf } from './TimeState.js';
import { herdOf, lookAt } from './alpacas.js';
import { asks, pays } from './friends.js';

const GROCER = 'rosa';
const FLORIST = 'marisol';
const WEAVER = 'jacinta';

// Who sells the seeds of a crop, and buys what comes of them.
export const dealerOf = (id) => (CROPS[id].flower ? FLORIST : GROCER);

export const seedCost = (state, id) => asks(state, dealerOf(id), CROPS[id].seedCost);
export const cropPrice = (state, id) => pays(state, dealerOf(id), CROPS[id].price);

// --- Seeds and hay -----------------------------------------------------------------------

// The seeds a shop has on sale today, cheapest first.
export function goodsToday(time, keeper = GROCER) {
  return seedsInSeason(time)
    .filter((id) => dealerOf(id) === keeper)
    .sort((a, b) => CROPS[a].seedCost - CROPS[b].seedCost);
}

// Would a crop planted today, and never left dry, be ripe before its season is over?
export function ripensInTime(id, time) {
  return CROPS[id].seasons.includes(dateOf(time.absoluteDay + nightsToGrow(id)).season);
}

export const canBuy = (state, id) => seedsInSeason(state.time).includes(id) && state.bag.coins >= seedCost(state, id);

// Buy one seed. Returns whether it was bought.
export function buySeed(state, id) {
  if (!canBuy(state, id)) return false;
  state.bag.coins -= seedCost(state, id);
  state.bag.addSeeds(id, 1);
  return true;
}

// Hay, by the bale. It is brought to the shed.
export const hayCost = (state) => asks(state, GROCER, HERD.hayCost);
export const canBuyHay = (state) => state.bag.coins >= hayCost(state);

export function buyHay(state) {
  if (!canBuyHay(state)) return false;
  state.bag.coins -= hayCost(state);
  state.herd.hay += 1;
  return true;
}

// --- Crops and flowers -------------------------------------------------------------------

// What the rancher has picked: [{ id, count }], in the order of CROPS.
export function pickedCrops({ farm }) {
  return Object.keys(CROPS).filter((id) => farm.picked[id]).map((id) => ({ id, count: farm.picked[id] }));
}

// What of it a shop buys.
export const cropsToSell = (state, keeper = GROCER) => pickedCrops(state).filter(({ id }) => dealerOf(id) === keeper);

// What all of that would bring in.
export const cropsWorth = (state, keeper = GROCER) => cropsToSell(state, keeper)
  .reduce((sum, { id, count }) => sum + count * cropPrice(state, id), 0);

// Sell up to `count` of a crop. Returns the coins paid for them.
export function sellCrop(state, id, count = 1) {
  const { bag, farm } = state;
  const sold = Math.min(count, farm.picked[id] || 0);
  const paid = sold * cropPrice(state, id);
  if (sold > 0) farm.picked[id] -= sold;
  bag.coins += paid;
  return paid;
}

// Sell everything that a shop buys. Returns the coins paid for it.
export const sellAll = (state, keeper = GROCER) => cropsToSell(state, keeper)
  .reduce((sum, { id, count }) => sum + sellCrop(state, id, count), 0);

// --- Wool --------------------------------------------------------------------------------

// What a shop pays for a fleece: 0 if it has no use for it.
export function woolPrice(state, fleece, keeper = GROCER) {
  const times = keeper === WEAVER ? WEAVER_PAYS[fleece.grade] || 0 : 1;
  return pays(state, keeper, Math.round(fleece.coins * times));
}

// The fleeces that a shop buys, the dearest first.
export const woolToSell = (state, keeper = GROCER) => state.herd.wool
  .filter((fleece) => woolPrice(state, fleece, keeper) > 0)
  .sort((a, b) => woolPrice(state, b, keeper) - woolPrice(state, a, keeper));

export const woolWorth = (state, keeper = GROCER) => woolToSell(state, keeper)
  .reduce((sum, fleece) => sum + woolPrice(state, fleece, keeper), 0);

// Sell one of them. Returns the coins paid for it.
export function sellFleece(state, fleece, keeper = GROCER) {
  const { bag, herd } = state;
  const at = herd.wool.indexOf(fleece);
  const paid = woolPrice(state, fleece, keeper);
  if (at < 0 || paid === 0) return 0;
  herd.wool.splice(at, 1);
  bag.coins += paid;
  return paid;
}

// Sell them all. Returns the coins paid for them.
export const sellWool = (state, keeper = GROCER) => woolToSell(state, keeper)
  .reduce((sum, fleece) => sum + sellFleece(state, fleece, keeper), 0);

// --- A fresh start -----------------------------------------------------------------------

// Has the rancher no way to go on: no seed to plant, nothing growing, nothing to sell or to
// shear, and too few coins for a single seed?
export function isStuck(state) {
  const { bag, farm, herd, time } = state;
  return !farm.isGrowing && pickedCrops(state).length === 0 && herd.wool.length === 0
    && seedsInSeason(time).every((id) => bag.seedsOf(id) === 0 && !canBuy(state, id))
    && !herdOf(state).some((id) => lookAt(state, id).isWoolly);
}

// A few of the season's cheapest seeds, for nothing. Returns { id, count }.
export function giveSeeds({ bag, time }, count = GIFT_SEEDS) {
  const [id] = goodsToday(time);
  bag.addSeeds(id, count);
  return { id, count };
}
