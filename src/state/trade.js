// Trading at the general store, as changes to the game state: what is on sale, what is paid
// for a crop or a fleece, and a few seeds for a rancher who has nothing left. The prices are in
// CROPS and HERD (config.js) and, for wool, in wool.js; ui/ShopMenu.js is where the player does
// it.

import { CROPS, GIFT_SEEDS, HERD } from '../config.js';
import { nightsToGrow, seedsInSeason } from './FarmState.js';
import { dateOf } from './TimeState.js';
import { herdOf, lookAt } from './alpacas.js';

// The seeds on sale today, cheapest first.
export function goodsToday(time) {
  return seedsInSeason(time).sort((a, b) => CROPS[a].seedCost - CROPS[b].seedCost);
}

// Would a crop planted today, and never left dry, be ripe before its season is over?
export function ripensInTime(id, time) {
  return CROPS[id].seasons.includes(dateOf(time.absoluteDay + nightsToGrow(id)).season);
}

export const canBuy = ({ bag, time }, id) => goodsToday(time).includes(id) && bag.coins >= CROPS[id].seedCost;

// Buy one seed. Returns whether it was bought.
export function buySeed(state, id) {
  if (!canBuy(state, id)) return false;
  state.bag.coins -= CROPS[id].seedCost;
  state.bag.addSeeds(id, 1);
  return true;
}

// Hay, by the bale. It is brought to the shed.
export const canBuyHay = ({ bag }) => bag.coins >= HERD.hayCost;

export function buyHay(state) {
  if (!canBuyHay(state)) return false;
  state.bag.coins -= HERD.hayCost;
  state.herd.hay += 1;
  return true;
}

// What the rancher has to sell: [{ id, count }], in the order of CROPS.
export function cropsToSell({ farm }) {
  return Object.keys(CROPS).filter((id) => farm.picked[id]).map((id) => ({ id, count: farm.picked[id] }));
}

// What all of it would bring in.
export const cropsWorth = (state) => cropsToSell(state)
  .reduce((sum, { id, count }) => sum + count * CROPS[id].price, 0);

// Sell up to `count` of a crop. Returns the coins paid for them.
export function sellCrop({ bag, farm }, id, count = 1) {
  const sold = Math.min(count, farm.picked[id] || 0);
  const paid = sold * CROPS[id].price;
  if (sold > 0) farm.picked[id] -= sold;
  bag.coins += paid;
  return paid;
}

// Sell everything that has been picked. Returns the coins paid for it.
export const sellAll = (state) => cropsToSell(state)
  .reduce((sum, { id, count }) => sum + sellCrop(state, id, count), 0);

// The fleeces the rancher has to sell, the dearest first.
export const woolToSell = ({ herd }) => [...herd.wool].sort((a, b) => b.coins - a.coins);

export const woolWorth = ({ herd }) => herd.wool.reduce((sum, { coins }) => sum + coins, 0);

// Sell one of them. Returns the coins paid for it.
export function sellFleece({ bag, herd }, fleece) {
  const at = herd.wool.indexOf(fleece);
  if (at < 0) return 0;
  herd.wool.splice(at, 1);
  bag.coins += fleece.coins;
  return fleece.coins;
}

// Sell them all. Returns the coins paid for them.
export const sellWool = (state) => woolToSell(state).reduce((sum, fleece) => sum + sellFleece(state, fleece), 0);

// Has the rancher no way to go on: no seed to plant, nothing growing, nothing to sell or to
// shear, and too few coins for a single seed?
export function isStuck(state) {
  const { bag, farm, herd, time } = state;
  return !farm.isGrowing && cropsToSell(state).length === 0 && herd.wool.length === 0
    && goodsToday(time).every((id) => bag.seedsOf(id) === 0 && !canBuy(state, id))
    && !herdOf(state).some((id) => lookAt(state, id).isWoolly);
}

// A few of the season's cheapest seeds, for nothing. Returns { id, count }.
export function giveSeeds({ bag, time }) {
  const [id] = goodsToday(time);
  bag.addSeeds(id, GIFT_SEEDS);
  return { id, count: GIFT_SEEDS };
}
