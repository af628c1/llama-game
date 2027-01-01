// Trading with a shopkeeper: a set of pages on the HUD's ChoicePanel, so the game is held
// still for as long as it is up.
//
//   (what they have to say) ─ Buy seeds ─ the season's seeds: pick one to buy it
//                           ├ Sell crops ─ what has been picked: pick one to sell it, or
//                           │              sell everything at once
//                           └ Goodbye
//
// A row can be held down to buy or sell one after the other. Esc goes back a page; the menu
// button, or a click outside the panel, is goodbye too. What is on sale, and for how much,
// is state/trade.js's business, and the shopkeeper's words are in world/people.js.

import { CROPS } from '../config.js';
import { PEOPLE, greeting } from '../world/people.js';
import {
  buySeed, canBuy, cropsToSell, cropsWorth, giveSeeds, goodsToday, isStuck, ripensInTime, sellAll, sellCrop,
} from '../state/trade.js';
import { ripeIn } from './cropText.js';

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
        { label: 'Buy seeds', onPick: () => this.showSeeds() },
        { label: 'Sell crops', onPick: () => this.showCrops() },
        { label: 'Goodbye' },
      ],
    });
  }

  // `bought` is the seed that was just bought, to stay on for as long as there are coins
  // for another. After that it is the way back, not a different seed.
  showSeeds(bought) {
    const { state, trade } = this;
    const { bag, time } = state;
    const seeds = goodsToday(time);
    const back = () => this.showMain({ words: trade.back }, 0);

    const said = { words: trade.buy };
    if (bought) Object.assign(said, { words: trade.bought, mood: 'happy' });
    if (!seeds.some((id) => canBuy(state, id))) said.words = trade.noCoins;

    this.show(said, {
      coins: bag.coins,
      focus: bought && !canBuy(state, bought) ? seeds.length : seeds.indexOf(bought),
      buttons: [
        ...seeds.map((id) => ({
          goods: {
            item: { seeds: id },
            name: CROPS[id].name,
            count: bag.seedsOf(id),
            about: ripensInTime(id, time) ? ripeIn(id) : 'too late to ripen this season',
            price: CROPS[id].seedCost,
          },
          disabled: !canBuy(state, id),
          repeats: `buy ${id}`,
          onPick: () => {
            buySeed(state, id);
            this.showSeeds(id);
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
}
