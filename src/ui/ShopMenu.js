// Dealing with the people in the town's shops: a set of pages on the HUD's ChoicePanel, so the
// game is held still for as long as it is up.
//
//   (what they have to say) ─ what they do for the rancher: see SERVICES
//                           ├ Give a bouquet, if there is one to give and it would please them
//                           └ Goodbye
//
// The notice board has the mayor's page of notices, without the mayor.
//
// A row that buys or sells can be held down to go on doing it. Esc goes back a page; the menu
// button, or a click outside the panel, is goodbye too. The pages of each service are in
// ui/shops/, what they do is in state/, and the words are in world/people.js.

import { CROPS } from '../config.js';
import { PEOPLE, greeting } from '../world/people.js';
import { takePresent } from '../state/festivals.js';
import { canGiveBouquet, giveBouquet } from '../state/friends.js';
import { giveSeeds, isStuck } from '../state/trade.js';
import { showBouquets } from './shops/florist.js';
import { showEvents, showNotices } from './shops/hall.js';
import { showGossip, showMeals } from './shops/inn.js';
import { showTools } from './shops/smithy.js';
import { showCrops, showGoods, showWool } from './shops/trading.js';
import { showPonchos } from './shops/weaver.js';

// What each of them does, top to bottom: the label of its button and what shows its first page,
// given this menu.
const SERVICES = {
  rosa: { Buy: showGoods, 'Sell crops': showCrops, 'Sell wool': showWool },
  mateo: { 'Better tools': showTools },
  jacinta: { 'Sell fine wool': showWool, Ponchos: showPonchos },
  pilar: { 'Something to eat': showMeals, "What's new?": showGossip },
  aurelio: { "What's coming up": showEvents, 'Notice board': showNotices },
  marisol: { 'Buy seeds': showGoods, 'Sell flowers': showCrops, Bouquets: showBouquets },
};

export default class ShopMenu {
  constructor(panel, state) {
    this.panel = panel;
    this.state = state;
    this.keeper = null; // whose shop it is: their id in PEOPLE, or null at the notice board
    this.service = null; // the label of the last service asked for
  }

  // What they say as they do business.
  get trade() { return PEOPLE[this.keeper].trade; }

  // The rancher has walked up to `keeper`.
  open(keeper) {
    const { people } = this.state;
    const newHere = !people.hasMet(keeper);
    Object.assign(this, { keeper, service: null });
    const said = (!newHere && (this.help() || this.present())) || greeting(keeper, this.state);
    people.meet(keeper);
    this.showMain(said);
  }

  // The rancher reads the notice board by themself.
  openBoard() {
    Object.assign(this, { keeper: null, service: null });
    showNotices(this);
  }

  // A page with the shopkeeper saying something: { words, mood }. At the board it is the small
  // line under the page.
  show(said, page) {
    const { panel, keeper, state } = this;
    if (!keeper) {
      panel.show({ title: 'Notice board', wide: true, note: said.words, ...page });
      return;
    }
    const hearts = state.people.heartsOf(keeper);
    const name = PEOPLE[keeper].name + (hearts > 0 ? ` ${'♥'.repeat(hearts)}` : '');
    panel.show({ ...page, speaker: { id: keeper, name, ...said } });
  }

  // The same with things to pick from, the rancher's coins, and the way back under them.
  showList(said, { buttons, ...page }) {
    const back = this.keeper ? () => this.back() : undefined;
    this.show(said, {
      coins: this.state.bag.coins,
      ...page,
      buttons: [...buttons, { label: back ? 'Back' : 'Close', onPick: back }],
      onCancel: back,
    });
  }

  showMain(said) {
    const { keeper, state } = this;
    const buttons = Object.entries(SERVICES[keeper]).map(([label, showFirst]) => ({
      label,
      onPick: () => {
        this.service = label;
        showFirst(this);
      },
    }));
    if (canGiveBouquet(state, keeper)) buttons.push({ label: 'Give a bouquet', onPick: () => this.give() });
    buttons.push({ label: 'Goodbye' });
    this.show(said, { focus: buttons.findIndex(({ label }) => label === this.service), buttons });
  }

  back() {
    this.showMain(this.present() || { words: this.trade.back });
  }

  give() {
    const { bouquet } = PEOPLE[this.keeper];
    this.showMain({ words: bouquet[giveBouquet(this.state, this.keeper)], mood: 'happy' });
  }

  // The general store helps out a rancher who has nothing left.
  help() {
    if (this.keeper !== 'rosa' || !isStuck(this.state)) return null;
    const { id, count } = giveSeeds(this.state);
    return { words: this.trade.gift(count, CROPS[id].name), mood: 'happy' };
  }

  // The mayor has a present on a festival day.
  present() {
    const present = this.keeper === 'aurelio' && takePresent(this.state);
    if (!present) return null;
    const { festival, seeds } = present;
    const words = this.trade.presents[festival];
    return { words: seeds ? words(seeds.count, CROPS[seeds.id].name) : words, mood: 'happy' };
  }
}
