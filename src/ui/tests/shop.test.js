// The pages at a shop's counter: what is on them, what picking something does, and that a
// player tapping one key buys and sells only what they mean to.

import test from 'node:test';
import assert from 'node:assert/strict';

import { CALENDAR, CROPS, GIFT_SEEDS, HERD, START } from '../../config.js';
import GameState from '../../state/GameState.js';
import { herdOf, shear } from '../../state/alpacas.js';
import { PEOPLE } from '../../world/people.js';
import ShopMenu from '../ShopMenu.js';

const { hello, trade } = PEOPLE.rosa;

// A shop on a panel that only remembers its page. `names` lists the buttons, those that
// can't be picked with an 'x'; `press` picks the one of that name, or else the one in focus.
function setUp({ firstDay = 0, coins = START.coins, seeds, picked = {}, met = true } = {}) {
  const state = new GameState({ events: [], firstDay });
  state.bag.coins = coins;
  if (seeds) state.bag.seeds = seeds;
  Object.assign(state.farm.picked, picked);
  if (met) state.people.meet('rosa');

  const panel = { page: null, show(page) { this.page = page; } };
  const shop = new ShopMenu(panel, state);
  const nameOf = ({ label, goods }) => label || goods.name;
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
  const words = () => panel.page.speaker.words;
  return { state, panel, shop, names, focused: () => nameOf(focused()), press, words };
}

test('the shopkeeper introduces herself once', () => {
  const { state, shop, panel, names, words, press } = setUp({ met: false });
  shop.open('rosa');
  assert.equal(words(), hello);
  assert.deepEqual(names(), ['Buy', 'Sell crops', 'Sell wool', 'Goodbye']);
  assert.ok(state.people.hasMet('rosa'));
  press('Goodbye');
  assert.equal(panel.page, null, 'goodbye leaves nothing on the panel');
  shop.open('rosa');
  assert.notEqual(words(), hello);
});

test('buying takes the coins, gives the seed and stays on it', () => {
  const { state: { bag }, shop, panel, names, words, press, focused } = setUp({ coins: 85 });
  shop.open('rosa');
  press('Buy');
  assert.deepEqual([names(), words(), panel.page.coins], [['Potato', 'Strawberry', 'Hay bale', 'Back'], trade.buy, 85]);
  press('Strawberry');
  assert.deepEqual([bag.coins, bag.seedsOf('strawberry')], [45, 1]);
  assert.deepEqual([focused(), words(), panel.page.coins], ['Strawberry', trade.bought, 45]);
  assert.equal(panel.page.buttons[1].goods.count, 1);

  // With too little for another strawberry the focus is on the way back, not on something else.
  press();
  assert.deepEqual([bag.coins, names()], [5, ['Potato x', 'Strawberry x', 'Hay bale', 'Back']]);
  assert.deepEqual([focused(), words()], ['Back', trade.bought]);
  press('Hay bale');
  assert.deepEqual([bag.coins, names()], [0, ['Potato x', 'Strawberry x', 'Hay bale x', 'Back']]);
  assert.deepEqual([focused(), words()], ['Back', trade.noCoins]);
  press();
  assert.deepEqual([names()[0], words(), focused()], ['Buy', trade.back, 'Buy']);
});

test('what is left over does not go to something else by itself', () => {
  const { shop, press, focused, names, words } = setUp({ coins: 50 });
  shop.open('rosa');
  press('Buy');
  press('Strawberry');
  assert.deepEqual([names(), focused(), words()], [['Potato', 'Strawberry x', 'Hay bale', 'Back'], 'Back', trade.bought]);
});

test('a seed that would not ripen in time says so', () => {
  const about = (day) => {
    const { shop, panel, press } = setUp({ firstDay: day - 1 });
    shop.open('rosa');
    press('Buy');
    return panel.page.buttons.filter((b) => b.goods && b.goods.item.seeds).map((b) => b.goods.about);
  };
  assert.deepEqual(about(1), ['ripe in 7 days', 'ripe in 9 days, then every 3']);
  const last = about(CALENDAR.daysPerSeason);
  assert.deepEqual(last, last.map(() => 'too late to ripen this season'));
});

test('crops sell one at a time or all at once', () => {
  const { state: { bag, farm }, shop, panel, names, words, press, focused } = setUp({
    coins: 0, picked: { potato: 2, choclo: 1, muna: 3 },
  });
  const { potato, choclo, muna } = CROPS;
  shop.open('rosa');
  press('Sell crops');
  const all = (coins) => `Sell everything: ${coins} coins`;
  const worth = 2 * potato.price + choclo.price + 3 * muna.price;
  assert.deepEqual([names(), words()], [['Potato', 'Choclo corn', 'Muña mint', all(worth), 'Back'], trade.sell]);

  press();
  assert.deepEqual([bag.coins, farm.picked.potato, focused(), words()], [potato.price, 1, 'Potato', trade.sold]);
  press();
  assert.deepEqual([names()[0], focused()], ['Choclo corn', 'Choclo corn'], 'the next crop takes its place');
  press('Muña mint');
  press('Muña mint');
  assert.equal(focused(), 'Muña mint');
  press(all(choclo.price + muna.price));
  assert.deepEqual([bag.coins, words(), names()], [worth, trade.soldAll(choclo.price + muna.price), ['Back']]);
  assert.equal(panel.page.coins, worth);
  press('Back');
  assert.equal(focused(), 'Sell crops');
  press();
  assert.deepEqual([words(), names()], [trade.nothing, ['Back']]);
});

test('the last crop sold one by one is noticed', () => {
  const { shop, words, press, names } = setUp({ picked: { maca: 1 } });
  shop.open('rosa');
  press('Sell crops');
  press('Maca');
  assert.deepEqual([words(), names()], [trade.soldLast, ['Back']]);
});

test('a button can be held down, but only for one kind of thing', () => {
  const { shop, panel, press } = setUp({ picked: { potato: 1, maca: 1 } });
  const held = () => panel.page.buttons.map(({ repeats }) => repeats);
  shop.open('rosa');
  assert.deepEqual(held(), [undefined, undefined, undefined, undefined]);
  press('Buy');
  assert.deepEqual(held(), ['buy potato', 'buy strawberry', 'buy hay', undefined]);
  press('Back');
  press('Sell crops');
  assert.deepEqual(held(), ['sell potato', 'sell maca', undefined, undefined]);
});

test('Esc goes back a page, and from the first one it is goodbye', () => {
  const { shop, panel, press, names, focused } = setUp();
  shop.open('rosa');
  assert.equal(panel.page.onCancel, undefined);
  ['Buy', 'Sell crops', 'Sell wool'].forEach((name) => {
    press(name);
    panel.page.onCancel();
    assert.deepEqual([names()[0], focused()], ['Buy', name]);
  });
});

test('hay goes to the shed', () => {
  const { state: { bag, herd }, shop, panel, press, focused } = setUp({ coins: 3 * HERD.hayCost });
  const had = herd.hay;
  shop.open('rosa');
  press('Buy');
  press('Hay bale');
  press();
  assert.deepEqual([bag.coins, herd.hay, focused()], [HERD.hayCost, had + 2, 'Hay bale']);
  assert.equal(panel.page.buttons.find(({ goods }) => goods && goods.item.hay).goods.count, had + 2);
});

test('fleeces sell one at a time, the dearest first, or all at once', () => {
  const { state: { bag, herd }, shop, panel, names, words, press, focused } = setUp({ coins: 0 });
  shop.open('rosa');
  press('Sell wool');
  assert.deepEqual([words(), names()], [trade.noWool, ['Back']]);
  press();

  const fleece = (from, grade, coins) => ({ from, colorKey: 'white', grade, kg: 2.5, coins });
  herd.wool = [fleece('Nube', 'Coarse', 30), fleece('Inti', 'Royal', 200), fleece('Luna', 'Fine', 90)];
  press('Sell wool');
  const all = (coins) => `Sell everything: ${coins} coins`;
  assert.deepEqual([names(), words()], [['Royal fleece', 'Fine fleece', 'Coarse fleece', all(320), 'Back'], trade.wool]);
  assert.equal(panel.page.buttons[0].goods.about, '2.5 kg, from Inti');
  press();
  assert.deepEqual([bag.coins, focused(), words()], [200, 'Fine fleece', trade.soldWool]);
  press(all(120));
  assert.deepEqual([bag.coins, herd.wool, words(), names()], [320, [], trade.soldAll(120), ['Back']]);
  press();
  assert.equal(focused(), 'Sell wool');

  // With many, the cheaper ones move up as the dearer are sold.
  herd.wool = Array.from({ length: 7 }, (_, i) => fleece('Nube', `No ${i}`, 10 * i));
  press();
  assert.deepEqual(names().slice(0, -2), ['No 6 fleece', 'No 5 fleece', 'No 4 fleece', 'No 3 fleece', 'No 2 fleece']);
  press();
  assert.deepEqual(names().slice(0, -2).at(-1), 'No 1 fleece');
});

test('a rancher with nothing left is given seeds, once', () => {
  const { state, shop, words, panel } = setUp({ coins: 9, seeds: {} });
  const { bag, herd } = state;
  herdOf(state).forEach((id) => shear(state, id)); // the one that is ready at first
  herd.wool = [];
  shop.open('rosa');
  assert.equal(words(), trade.gift(GIFT_SEEDS, 'Potato'));
  assert.deepEqual([bag.seedsOf('potato'), bag.coins, panel.page.speaker.mood], [GIFT_SEEDS, 9, 'happy']);
  shop.open('rosa');
  assert.equal(bag.seedsOf('potato'), GIFT_SEEDS);
  assert.notEqual(words(), trade.gift(GIFT_SEEDS, 'Potato'));
});
