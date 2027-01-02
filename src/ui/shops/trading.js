// Buying seeds and hay, and selling crops, flowers and wool: pages of the ShopMenu (`menu`) for
// every shop that does any of it. What is on sale, and for how much, is state/trade.js's
// business.

import { CROPS } from '../../config.js';
import {
  buyHay, buySeed, canBuy, canBuyHay, cropPrice, cropsToSell, cropsWorth, goodsToday, hayCost, ripensInTime,
  seedCost, sellAll, sellCrop, sellFleece, sellWool, woolPrice, woolToSell, woolWorth,
} from '../../state/trade.js';
import { ripeIn } from '../cropText.js';

const HAY = 'hay'; // on the page with the seeds, which go by the id of their crop
const HAY_SELLER = 'rosa';
const FLEECES = 5; // how many are on the page at once: the dearest

// The season's seeds, and hay. `bought` is what was just bought (HAY, or the id of a crop), to
// stay on for as long as there are coins for another. After that it is the way back, not
// something else.
export function showGoods(menu, bought) {
  const { state, trade, keeper } = menu;
  const { bag, herd, time } = state;
  const goods = goodsToday(time, keeper).map((id) => ({
    id,
    canBuy: canBuy(state, id),
    buy: () => buySeed(state, id),
    goods: {
      item: { seeds: id },
      name: CROPS[id].name,
      count: bag.seedsOf(id),
      about: ripensInTime(id, time) ? ripeIn(id) : 'too late to ripen this season',
      price: seedCost(state, id),
    },
  }));
  if (keeper === HAY_SELLER) {
    goods.push({
      id: HAY,
      canBuy: canBuyHay(state),
      buy: () => buyHay(state),
      goods: {
        item: { hay: true },
        name: 'Hay bale',
        count: herd.hay,
        about: 'feeds the herd for a night',
        price: hayCost(state),
      },
    });
  }

  const said = { words: trade.buy };
  if (bought) Object.assign(said, { words: trade.bought, mood: 'happy' });
  if (!goods.some((one) => one.canBuy)) said.words = trade.noCoins;

  const last = goods.findIndex(({ id }) => id === bought);
  menu.showList(said, {
    focus: last >= 0 && !goods[last].canBuy ? goods.length : last,
    buttons: goods.map(({ id, canBuy: isInReach, buy, goods: row }) => ({
      goods: row,
      disabled: !isInReach,
      repeats: `buy ${id}`,
      onPick: () => {
        buy();
        showGoods(menu, id);
      },
    })),
  });
}

// What has been picked: one at a time, or everything at once. `row` is the one to start on.
export function showCrops(menu, said, row = 0) {
  const { state, trade, keeper } = menu;
  const crops = cropsToSell(state, keeper);

  const buttons = crops.map(({ id, count }, i) => ({
    goods: { item: { crop: id }, name: CROPS[id].name, count, price: cropPrice(state, id) },
    repeats: `sell ${id}`,
    onPick: () => {
      sellCrop(state, id);
      const more = cropsToSell(state, keeper).length > 0;
      showCrops(menu, { words: more ? trade.sold : trade.soldLast, mood: 'happy' }, i);
    },
  }));
  if (crops.length > 0) {
    buttons.push({
      label: `Sell everything: ${cropsWorth(state, keeper)} coins`,
      onPick: () => showCrops(menu, { words: trade.soldAll(sellAll(state, keeper)), mood: 'happy' }),
    });
  }

  menu.showList(said || { words: crops.length > 0 ? trade.sell : trade.nothing }, {
    focus: Math.min(row, Math.max(0, crops.length - 1)),
    buttons,
  });
}

// The same for the fleeces that this shop has a use for, the dearest first.
export function showWool(menu, said, row = 0) {
  const { state, trade, keeper } = menu;
  const fleeces = woolToSell(state, keeper);
  const shown = fleeces.slice(0, FLEECES);

  const buttons = shown.map((fleece, i) => ({
    goods: {
      item: { wool: fleece.colorKey },
      name: `${fleece.grade} fleece`,
      about: `${fleece.kg} kg, from ${fleece.from}`,
      price: woolPrice(state, fleece, keeper),
    },
    repeats: 'sell wool',
    onPick: () => {
      sellFleece(state, fleece, keeper);
      const more = woolToSell(state, keeper).length > 0;
      showWool(menu, { words: more ? trade.soldWool : trade.soldLast, mood: 'happy' }, i);
    },
  }));
  if (fleeces.length > 0) {
    buttons.push({
      label: `Sell everything: ${woolWorth(state, keeper)} coins`,
      onPick: () => showWool(menu, { words: trade.soldAll(sellWool(state, keeper)), mood: 'happy' }),
    });
  }

  let words = trade.wool;
  if (fleeces.length === 0) words = state.herd.wool.length > 0 ? trade.coarse : trade.noWool;
  menu.showList(said || { words }, {
    focus: Math.min(row, Math.max(0, shown.length - 1)),
    buttons,
  });
}
