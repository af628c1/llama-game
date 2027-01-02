// Trading with a shopkeeper: a set of pages on the HUD's ChoicePanel, so the game is held
// still for as long as it is up.
//
//   (what they have to say) ─ Buy ─ the season's seeds, and hay: pick one to buy it
//                           ├ Sell crops ─ what has been picked: pick one to sell it, or
//                           │              sell everything at once
//                           ├ Sell wool ─ the same for the fleeces
//                           └ Goodbye
//
// A row can be held down to buy or sell one after the other. Esc goes back a page; the menu
// button, or a click outside the panel, is goodbye too. What is on sale, and for how much,
// is state/trade.js's business, and the shopkeeper's words are in world/people.js.

import { CROPS, HERD } from '../config.js';
import { PEOPLE, greeting } from '../world/people.js';
import {
  buyHay, buySeed, canBuy, canBuyHay, cropsToSell, cropsWorth, giveSeeds, goodsToday, isStuck, ripensInTime,
  sellAll, sellCrop, sellFleece, sellWool, woolToSell, woolWorth,
} from '../state/trade.js';
import { ripeIn } from './cropText.js';

const HAY = 'hay'; // on the page with the seeds, which go by the id of their crop
const FLEECES = 5; // how many are on the page at once: the dearest

export default class ShopMenu {
  constructor(panel, state) {
    this.panel = panel;
    this.state = state;
    this.keeper = null; // whose shop it is: their id in PEOPLE
  }

  get trade() { return PEOPLE[this.keeper].trade; }

  // The rancher has walked up to `keeper`.
  open(keeper) {
    this.keeper = keeper;
    const { state } = this;
    const newHere = !state.people.hasMet(keeper);
    let said = greeting(keeper, state);
    if (!newHere && isStuck(state)) {
      const { id, count } = giveSeeds(state);
      said = { words: this.trade.gift(count, CROPS[id].name), mood: 'happy' };
    }
    state.people.meet(keeper);
    this.showMain(said);
  }

  // A page with the shopkeeper saying something: { words, mood }.
  show(said, page) {
    this.panel.show({ ...page, speaker: { id: this.keeper, name: PEOPLE[this.keeper].name, ...said } });
  }

  showMain(said, focus = 0) {
    this.show(said, {
      focus,
      buttons: [
        { label: 'Buy', onPick: () => this.showGoods() },
        { label: 'Sell crops', onPick: () => this.showCrops() },
        { label: 'Sell wool', onPick: () => this.showWool() },
        { label: 'Goodbye' },
      ],
    });
  }

  // `bought` is what was just bought (HAY, or the id of a crop), to stay on for as long as there
  // are coins for another. After that it is the way back, not something else.
  showGoods(bought) {
    const { state, trade } = this;
    const { bag, herd, time } = state;
    const back = () => this.showMain({ words: trade.back }, 0);
    const goods = [
      ...goodsToday(time).map((id) => ({
        id,
        canBuy: canBuy(state, id),
        buy: () => buySeed(state, id),
        goods: {
          item: { seeds: id },
          name: CROPS[id].name,
          count: bag.seedsOf(id),
          about: ripensInTime(id, time) ? ripeIn(id) : 'too late to ripen this season',
          price: CROPS[id].seedCost,
        },
      })),
      {
        id: HAY,
        canBuy: canBuyHay(state),
        buy: () => buyHay(state),
        goods: {
          item: { hay: true },
          name: 'Hay bale',
          count: herd.hay,
          about: 'feeds the herd for a night',
          price: HERD.hayCost,
        },
      },
    ];

    const said = { words: trade.buy };
    if (bought) Object.assign(said, { words: trade.bought, mood: 'happy' });
    if (!goods.some((one) => one.canBuy)) said.words = trade.noCoins;

    const last = goods.findIndex(({ id }) => id === bought);
    this.show(said, {
      coins: bag.coins,
      focus: last >= 0 && !goods[last].canBuy ? goods.length : last,
      buttons: [
        ...goods.map(({ id, canBuy: isInReach, buy, goods: row }) => ({
          goods: row,
          disabled: !isInReach,
          repeats: `buy ${id}`,
          onPick: () => {
            buy();
            this.showGoods(id);
          },
        })),
        { label: 'Back', onPick: back },
      ],
      onCancel: back,
    });
  }

  // `row` is the one to start on.
  showCrops(said, row = 0) {
    const { state, trade } = this;
    const crops = cropsToSell(state);
    const back = () => this.showMain({ words: trade.back }, 1);

    const buttons = crops.map(({ id, count }, i) => ({
      goods: { item: { crop: id }, name: CROPS[id].name, count, price: CROPS[id].price },
      repeats: `sell ${id}`,
      onPick: () => {
        sellCrop(state, id);
        const more = cropsToSell(state).length > 0;
        this.showCrops({ words: more ? trade.sold : trade.soldLast, mood: 'happy' }, i);
      },
    }));
    if (crops.length > 0) {
      buttons.push({
        label: `Sell everything: ${cropsWorth(state)} coins`,
        onPick: () => this.showCrops({ words: trade.soldAll(sellAll(state)), mood: 'happy' }),
      });
    }
    buttons.push({ label: 'Back', onPick: back });

    this.show(said || { words: crops.length > 0 ? trade.sell : trade.nothing }, {
      coins: state.bag.coins,
      focus: Math.min(row, Math.max(0, crops.length - 1)),
      buttons,
      onCancel: back,
    });
  }

  // The fleeces, the dearest first. `row` is the one to start on.
  showWool(said, row = 0) {
    const { state, trade } = this;
    const fleeces = woolToSell(state);
    const shown = fleeces.slice(0, FLEECES);
    const back = () => this.showMain({ words: trade.back }, 2);

    const buttons = shown.map((fleece, i) => ({
      goods: {
        item: { wool: fleece.colorKey },
        name: `${fleece.grade} fleece`,
        about: `${fleece.kg} kg, from ${fleece.from}`,
        price: fleece.coins,
      },
      repeats: 'sell wool',
      onPick: () => {
        sellFleece(state, fleece);
        const more = state.herd.wool.length > 0;
        this.showWool({ words: more ? trade.soldWool : trade.soldLast, mood: 'happy' }, i);
      },
    }));
    if (fleeces.length > 0) {
      buttons.push({
        label: `Sell everything: ${woolWorth(state)} coins`,
        onPick: () => this.showWool({ words: trade.soldAll(sellWool(state)), mood: 'happy' }),
      });
    }
    buttons.push({ label: 'Back', onPick: back });

    this.show(said || { words: fleeces.length > 0 ? trade.wool : trade.noWool }, {
      coins: state.bag.coins,
      focus: Math.min(row, Math.max(0, shown.length - 1)),
      buttons,
      onCancel: back,
    });
  }
}
