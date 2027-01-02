// A shop to try out without a screen: for the tests of what its pages do.

import assert from 'node:assert/strict';

import { START } from '../../config.js';
import GameState from '../../state/GameState.js';
import ShopMenu from '../ShopMenu.js';

// A shop on a panel that only remembers its page, in a game that starts on `firstDay`, for a
// rancher who has `met` the `keeper` before, unless it says otherwise. `names` lists the buttons,
// those that can't be picked with an 'x'; `press` picks the one of that name, or else the one in
// focus; `words` is what the keeper says.
export function setUp({
  keeper = 'rosa', events = [], firstDay = 0, coins = START.coins, seeds, picked = {}, met = true,
} = {}) {
  const state = new GameState({ events, firstDay });
  state.bag.coins = coins;
  if (seeds) state.bag.seeds = seeds;
  Object.assign(state.farm.picked, picked);
  if (met) state.people.meet(keeper);

  const panel = { page: null, show(page) { this.page = page; } };
  const shop = new ShopMenu(panel, state);
  const nameOf = ({ label, goods, tryOn }) => label || (goods ? goods.name : tryOn);
  const names = () => panel.page.buttons.map((b) => `${nameOf(b)}${b.disabled ? ' x' : ''}`);
  const focused = () => {
    const { buttons, focus } = panel.page;
    return buttons[focus] && !buttons[focus].disabled ? buttons[focus] : buttons.find((b) => !b.disabled);
  };
  const press = (name) => {
    const button = name ? panel.page.buttons.find((b) => nameOf(b) === name) : focused();
    assert.ok(button && !button.disabled, `'${name}' can be picked`);
    panel.page = null;
    if (button.onPick) button.onPick();
  };
  const goods = (name) => panel.page.buttons.find((b) => nameOf(b) === name).goods;
  const words = () => panel.page.speaker.words;
  return { state, panel, shop, names, focused: () => nameOf(focused()), press, goods, words };
}
