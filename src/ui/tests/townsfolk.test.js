// The pages of everyone in the town but Rosa, who has shop.test.js: what is on them, what picking
// something does, and that all of it fits on the panel.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  BOUQUET, CALENDAR, CROPS, FRIENDS, MEALS, PONCHOS, PRESENTS, TOOL_LEVELS, WEAVER_PAYS,
} from '../../config.js';
import { PEOPLE } from '../../world/people.js';
import { noticesOf } from '../../state/notices.js';
import { ripensInTime, woolPrice } from '../../state/trade.js';
import { TALK_WIDTH } from '../ChoicePanel.js';
import { aboutRoom } from '../panelButtons.js';
import { textWidth } from '../pixelText.js';
import { setUp } from './counter.js';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const { events: { list: events } } = JSON.parse(read('assets/time_weather_hud.json'));
const dayOf = (wanted) => {
  const { season, day } = events.find(({ id }) => id === wanted);
  return CALENDAR.seasons.indexOf(season) * CALENDAR.daysPerSeason + day - 1;
};
const firstDayOf = (season) => CALENDAR.seasons.indexOf(season) * CALENDAR.daysPerSeason;

// At someone's counter, on their first page.
function visit(keeper, options = {}) {
  const at = setUp({ keeper, events, coins: 5000, ...options });
  if (options.prepare) options.prepare(at.state);
  at.shop.open(keeper);
  return { ...at, trade: PEOPLE[keeper].trade };
}

test('everyone does something else for the rancher', () => {
  const services = (keeper) => visit(keeper).names();
  assert.deepEqual(services('mateo'), ['Better tools', 'Goodbye']);
  assert.deepEqual(services('jacinta'), ['Sell fine wool', 'Ponchos', 'Goodbye']);
  assert.deepEqual(services('pilar'), ['Something to eat', "What's new?", 'Goodbye']);
  assert.deepEqual(services('aurelio'), ["What's coming up", 'Notice board', 'Goodbye']);
  assert.deepEqual(services('marisol'), ['Buy seeds', 'Sell flowers', 'Bouquets', 'Goodbye']);
});

test('they introduce themselves, and every page leads back to the first', () => {
  Object.keys(PEOPLE).forEach((keeper) => {
    const { names, press, panel, words, shop, focused } = visit(keeper, { met: false });
    assert.equal(words(), PEOPLE[keeper].hello);
    names().slice(0, -1).forEach((service) => {
      press(service);
      assert.equal(panel.page.speaker.id, keeper);
      assert.equal(names().at(-1), 'Back', service);
      panel.page.onCancel();
      assert.deepEqual([focused(), words()], [service, PEOPLE[keeper].trade.back]);
    });
    press('Goodbye');
    assert.equal(panel.page, null);
    shop.open(keeper);
    assert.notEqual(words(), PEOPLE[keeper].hello);
  });
});

// --- Mateo ------------------------------------------------------------------------------

test('the smith shows the next level of every tool, and stays on the one he has made', () => {
  const [, bronze, silver] = TOOL_LEVELS;
  const { state: { bag }, names, press, goods, words, focused, trade } = visit('mateo', { coins: bronze.cost + silver.cost + 1 });
  press('Better tools');
  assert.deepEqual(names(), ['Bronze hoe', 'Bronze watering can', 'Bronze shears', 'Back']);
  assert.deepEqual([words(), goods('Bronze hoe').price, goods('Bronze hoe').item], [trade.tools, bronze.cost, { tool: 'hoe', level: 1 }]);
  press('Bronze hoe');
  assert.equal(bag.coins, silver.cost + 1);
  assert.deepEqual([names()[0], focused(), words()], ['Silver hoe', 'Silver hoe', trade.upgraded('Bronze hoe')]);
  press();
  assert.deepEqual(names(), ['Silver hoe x', 'Bronze watering can x', 'Bronze shears x', 'Back']);
  assert.deepEqual([goods('Silver hoe').about, goods('Silver hoe').price, focused()], ['as good as it gets', undefined, 'Back']);
  press('Back');
  press('Better tools');
  assert.equal(words(), trade.noCoins);
});

test('the smith has nothing more to do once it is all silver', () => {
  const all = { hoe: 2, watering_can: 2, shears: 2 };
  const { press, words, trade, names } = visit('mateo', { prepare: ({ bag }) => { bag.tools = all; } });
  press('Better tools');
  assert.equal(words(), trade.best);
  assert.deepEqual(names(), ['Silver hoe x', 'Silver watering can x', 'Silver shears x', 'Back']);
});

// --- Jacinta ----------------------------------------------------------------------------

const fleece = (grade, coins, from = 'Nube') => ({ from, colorKey: 'white', grade, kg: 2.5, coins });

test('the weaver buys fine wool for more, and sends the rancher to Rosa with the rest', () => {
  const wool = [fleece('Coarse', 30), fleece('Medium', 100), fleece('Baby', 200)];
  const { state, names, press, goods, words, trade } = visit('jacinta', { coins: 0, prepare: ({ herd }) => { herd.wool = [...wool]; } });
  press('Sell fine wool');
  const prices = [Math.round(200 * WEAVER_PAYS.Baby), Math.round(100 * WEAVER_PAYS.Medium)];
  assert.deepEqual(names(), ['Baby fleece', 'Medium fleece', `Sell everything: ${prices[0] + prices[1]} coins`, 'Back']);
  assert.equal(goods('Baby fleece').price, woolPrice(state, wool[2], 'jacinta'));
  press('Baby fleece');
  assert.deepEqual([state.bag.coins, words()], [prices[0], trade.soldWool]);
  press('Medium fleece');
  assert.deepEqual([state.bag.coins, words(), names()], [prices[0] + prices[1], trade.soldLast, ['Back']]);
  assert.deepEqual(state.herd.wool, [wool[0]]);
  press('Back');
  press('Sell fine wool');
  assert.equal(words(), trade.coarse);
  state.herd.wool = [];
  press('Back');
  press('Sell fine wool');
  assert.equal(words(), trade.noWool);
});

test('a poncho is tried on before it is bought, and then put on and off', () => {
  const { ember, lake } = PONCHOS;
  const { state, panel, names, press, goods, words, focused, trade } = visit('jacinta', { coins: ember.price + lake.price - 1 });
  const { player, bag } = state;
  press('Ponchos');
  assert.deepEqual(names(), [...Object.values(PONCHOS).map(({ name }) => name), 'Back']);
  press(lake.name);
  assert.deepEqual(names(), ['lake x', `Buy it: ${lake.price} coins`, 'Back']);
  assert.deepEqual([panel.page.title, focused(), player.poncho], [lake.name, `Buy it: ${lake.price} coins`, null]);
  press('Back');
  assert.deepEqual([focused(), bag.coins], [lake.name, ember.price + lake.price - 1], 'nothing has been bought');

  press();
  press();
  assert.deepEqual([bag.coins, player.poncho, focused(), words()], [ember.price - 1, 'lake', lake.name, trade.boughtPoncho]);
  assert.deepEqual([goods(lake.name).price, goods(lake.name).about], [undefined, 'you have it on: take it off']);
  press();
  assert.deepEqual([player.poncho, goods(lake.name).about, words()], [null, 'yours: put it on', trade.takenOff]);
  press();
  assert.deepEqual([player.poncho, words()], ['lake', trade.putOn]);

  press(ember.name);
  assert.deepEqual(names(), ['ember x', `Buy it: ${ember.price} coins x`, 'Back'], 'a coin short');
  assert.ok(panel.page.note.includes(String(ember.price - 1)));
  panel.page.onCancel();
  assert.equal(focused(), ember.name);
});

// --- Pilar ------------------------------------------------------------------------------

test('there is one meal a day', () => {
  const { state, names, press, words, trade, panel } = visit('pilar', { coins: 100 });
  press('Something to eat');
  assert.deepEqual([names(), words()], [['Hot api', 'Humitas', 'Locro', 'Back'], trade.meals]);
  press('Humitas');
  assert.deepEqual([state.bag.coins, words(), panel.page.speaker.mood], [100 - MEALS.humitas.price, trade.eaten, 'happy']);
  assert.deepEqual(names(), ['Hot api x', 'Humitas x', 'Locro x', 'Back']);
  press('Back');
  press('Something to eat');
  assert.equal(words(), trade.full);
  state.nextDay();
  state.bag.coins = 3;
  press('Back');
  press('Something to eat');
  assert.equal(words(), trade.noCoins);
});

test('the innkeeper knows the weather, what is on next, and a lot more', () => {
  const { state, press, words, trade } = visit('pilar', { firstDay: dayOf('shearing_fair') - 5 });
  state.time.tomorrowWeather = 'rainy';
  press("What's new?");
  const told = [words()];
  for (let i = 0; i < trade.hints.length + 1; i++) {
    press('And what else?');
    told.push(words());
  }
  assert.deepEqual(told.slice(0, 2), [trade.weather.rainy, trade.event('Shearing Fair', 'in 5 days')]);
  assert.deepEqual(told.slice(2).sort(), [...trade.hints].sort(), 'each of them once');
  press('And what else?');
  assert.equal(words(), told[0], 'and from the start');

  // She doesn't go on about her own birthday.
  const other = visit('pilar', { firstDay: dayOf('pilar_birthday') });
  other.press("What's new?");
  other.press('And what else?');
  assert.ok(other.words().startsWith('Inti Raymi'));
});

// --- Aurelio ----------------------------------------------------------------------------

test('the mayor knows every date', () => {
  const { names, press, words, goods, focused, trade, panel } = visit('aurelio', { firstDay: dayOf('pachamama_day') + 1 });
  press("What's coming up");
  assert.deepEqual(names(), ["Aurelio's birthday", "Rosa's birthday", 'Shearing Fair', "Marisol's birthday", "Mateo's birthday", 'Back']);
  assert.equal(panel.page.coins, undefined);
  assert.equal(goods("Aurelio's birthday").about, 'Winter 26 · in 6 days');
  press();
  assert.deepEqual([words(), focused()], [trade.aboutMine, "Aurelio's birthday"]);
  press("Rosa's birthday");
  assert.deepEqual([words(), focused()], [trade.aboutBirthday('Rosa'), "Rosa's birthday"]);
  press('Shearing Fair');
  assert.equal(words(), trade.about.shearing_fair);

  const today = visit('aurelio', { firstDay: dayOf('mateo_birthday') });
  today.press("What's coming up");
  assert.equal(today.goods("Mateo's birthday").about, 'Summer 18 · today');
  assert.equal(today.goods('Pukllay Carnival').about, 'Summer 24 · in 6 days');
  events.filter(({ type }) => type === 'festival').forEach(({ id }) => assert.ok(trade.about[id], id));
});

test('the notices can be handed in with the mayor, or at the board itself', () => {
  ['aurelio', null].forEach((keeper) => {
    const { state, shop, panel, names, press, goods } = visit('aurelio', { coins: 0 });
    const [notice] = noticesOf(state);
    const { crop, count, coins, from } = notice;
    const { name } = CROPS[crop];
    const open = () => {
      if (!keeper) {
        shop.openBoard();
        return;
      }
      shop.open(keeper);
      press('Notice board');
    };
    open();
    assert.equal(Boolean(panel.page.speaker), Boolean(keeper));
    assert.deepEqual(names(), [`${name} 0/${count}`, keeper ? 'Back' : 'Close']);
    assert.equal(goods(`${name} 0/${count}`).price, coins);
    assert.match(goods(`${name} 0/${count}`).about, /^for (me|[A-Z][a-z]+), by (Spring|Summer) \d+$/);

    state.farm.picked[crop] = count - 1;
    open();
    press();
    const said = () => (keeper ? panel.page.speaker.words : panel.page.note);
    assert.ok(said().startsWith('1 more to go'), said());
    assert.deepEqual([state.bag.coins, names()[0]], [0, `${name} ${count - 1}/${count}`]);
    state.farm.picked[crop] = count + 1;
    open();
    press();
    assert.ok(said().includes(PEOPLE[from].name) && said().includes(String(coins)), said());
    assert.deepEqual([state.bag.coins, state.farm.picked[crop]], [coins, 1]);
    assert.deepEqual(names(), [keeper ? 'Back' : 'Close']);
    press();
    assert.equal(Boolean(panel.page), Boolean(keeper), 'the board is put away, the mayor goes on talking');
    if (!keeper) {
      open();
      assert.equal(panel.page.note, 'Nobody needs anything today');
    }
  });
});

test('on a festival the mayor has a present, after saying hello', () => {
  const firstDay = dayOf('inti_raymi');
  const { state, press, words, trade, shop, panel } = visit('aurelio', { firstDay, coins: 5, met: false });
  const { coins } = PRESENTS.inti_raymi;
  assert.deepEqual([words(), state.bag.coins], [PEOPLE.aurelio.hello, 5]);
  press("What's coming up");
  press('Back');
  assert.deepEqual([words(), state.bag.coins, panel.page.speaker.mood], [trade.presents.inti_raymi, 5 + coins, 'happy']);
  press("What's coming up");
  press('Back');
  assert.deepEqual([words(), state.bag.coins], [trade.back, 5 + coins]);
  shop.open('aurelio');
  assert.equal(words(), PEOPLE.aurelio.festivals.inti_raymi);

  const seeds = visit('aurelio', { firstDay: dayOf('pachamama_day'), seeds: {} });
  assert.equal(seeds.words(), trade.presents.pachamama_day(PRESENTS.pachamama_day.seeds, 'Maca'));
  assert.equal(seeds.state.bag.seedsOf('maca'), PRESENTS.pachamama_day.seeds);

  // Nobody else has any.
  const rosa = visit('rosa', { firstDay });
  assert.deepEqual([rosa.words(), rosa.state.bag.coins], [PEOPLE.rosa.festivals.inti_raymi, 5000]);
});

// --- Marisol ----------------------------------------------------------------------------

test('the florist sells flower seeds and buys flowers, and nothing else', () => {
  const { state, names, press, words, trade } = visit('marisol', { coins: CROPS.lily.seedCost, picked: { potato: 3 } });
  press('Buy seeds');
  assert.deepEqual([names(), words()], [['Peruvian lily', 'Back'], trade.buy]);
  press();
  assert.deepEqual([state.bag.coins, state.bag.seedsOf('lily')], [0, 1]);
  press('Back');
  press('Sell flowers');
  assert.deepEqual([names(), words()], [['Back'], trade.nothing]);
  state.farm.picked.lily = 2;
  press();
  press('Sell flowers');
  assert.deepEqual(names(), ['Peruvian lily', `Sell everything: ${2 * CROPS.lily.price} coins`, 'Back']);
  press();
  press();
  assert.deepEqual([state.bag.coins, words(), state.farm.picked.potato], [2 * CROPS.lily.price, trade.soldLast, 3]);
});

test('a bouquet is tied or bought, and the page says how many there are', () => {
  const { state, names, press, goods, words, focused, trade, panel } = visit('marisol', { coins: BOUQUET.price, picked: { sunflower: 4 } });
  press('Bouquets');
  assert.deepEqual([names(), words(), panel.page.note], [['Tie a bouquet', 'Ready-made', 'Back'], trade.bouquets, undefined]);
  assert.equal(goods('Tie a bouquet').about, 'from 3 of your own flowers: you have 4');
  press();
  assert.deepEqual([state.bag.bouquets, state.farm.picked.sunflower, words()], [1, 1, trade.tied]);
  assert.deepEqual([names()[0], panel.page.note], ['Tie a bouquet x', 'You have 1 bouquet to give']);
  press('Ready-made');
  assert.deepEqual([state.bag.bouquets, state.bag.coins, focused()], [2, 0, 'Back']);
  assert.equal(panel.page.note, 'You have 2 bouquets to give');
});

// --- Friends ----------------------------------------------------------------------------

test('a bouquet can be given to anyone, for a heart by their name', () => {
  Object.keys(PEOPLE).forEach((keeper) => {
    const { state, names, press, words, panel, shop } = visit(keeper, { prepare: ({ bag }) => { bag.bouquets = 9; } });
    const { bouquet, name } = PEOPLE[keeper];
    const speaker = () => panel.page.speaker;
    for (let given = 1; given <= FRIENDS.hearts; given++) {
      assert.equal(names().at(-2), 'Give a bouquet', keeper);
      press('Give a bouquet');
      assert.equal(words(), given === FRIENDS.hearts ? bouquet.friend : bouquet.thanks);
      assert.deepEqual([speaker().name, speaker().mood], [`${name} ${'♥'.repeat(given)}`, 'happy']);
      assert.ok(!names().includes('Give a bouquet'), 'one a day');
      state.nextDay();
      shop.open(keeper);
    }
    assert.ok(!names().includes('Give a bouquet'), 'friends need no more');
    assert.equal(state.bag.bouquets, 9 - FRIENDS.hearts);
  });
});

test('on their birthday one bouquet is enough', () => {
  Object.keys(PEOPLE).forEach((keeper) => {
    const { state, press, words, panel } = visit(keeper, {
      firstDay: dayOf(`${keeper}_birthday`), prepare: ({ bag }) => { bag.bouquets = 1; },
    });
    assert.equal(words(), PEOPLE[keeper].birthday);
    press('Give a bouquet');
    assert.deepEqual([words(), panel.page.speaker.name], [PEOPLE[keeper].bouquet.birthday, `${PEOPLE[keeper].name} ♥♥♥`]);
    assert.ok(state.people.isFriend(keeper));
  });
});

// --- Room -------------------------------------------------------------------------------

// The fonts as Phaser would have them: letter code -> how far it moves the next one.
const letters = (font) => Object.fromEntries([...read(`assets/ui/fonts/${font}.xml`)
  .matchAll(/<char id="(\d+)".*?xadvance="(\d+)"/g)].map(([, code, xAdvance]) => [code, { xAdvance: Number(xAdvance) }]));
const fonts = { kantu: letters('kantu'), kantu_small: letters('kantu_small') };
const scene = { cache: { bitmapFont: { get: (font) => ({ data: { chars: fonts[font] } }) } } };
const widthOf = (font, str) => {
  [...str].forEach((ch) => assert.ok(fonts[font][ch.codePointAt(0)], `the ${font} font has no '${ch}': ${str}`));
  return textWidth(scene, font, str);
};

// Every page that can be reached from the one that is up, each once.
function everyPage({ panel, press, names }, check, seen = new Set(), depth = 0) {
  const here = JSON.stringify(panel.page);
  if (seen.has(here) || depth > 4) return;
  seen.add(here);
  check(panel.page);
  const { page } = panel;
  names().forEach((name, i) => {
    if (page.buttons[i].disabled || page.buttons[i].label === 'Goodbye') return;
    panel.page = page;
    press(name);
    if (panel.page) everyPage({ panel, press, names }, check, seen, depth + 1);
  });
  panel.page = page;
}

test('everything on the pages fits, in letters the fonts have', () => {
  const room = aboutRoom(TALK_WIDTH);
  let rows = 0;
  const check = (page) => {
    page.buttons.forEach(({ label, goods }) => {
      if (label) assert.ok(widthOf('kantu', label) < TALK_WIDTH - 60, label);
      if (!goods) return;
      rows += 1;
      const { name, count, about, price, isLong } = goods;
      const priceW = price === undefined ? 0 : widthOf('kantu', String(price)) + 20;
      const countW = count > 0 ? widthOf('kantu_small', `you have ${count}`) + 6 : 0;
      assert.ok(widthOf('kantu', name) + countW + priceW <= room, `${name}: ${price}`);
      if (about) assert.ok(widthOf('kantu_small', about) + (isLong ? 0 : priceW) <= room, `${about} (${price})`);
    });
    if (page.note) assert.ok(widthOf('kantu_small', page.note) <= TALK_WIDTH - 20, page.note);
  };
  const wool = ['Royal', 'Baby', 'Superfine', 'Medium', 'Coarse'].map((grade) => ({ ...fleece(grade, 999, 'Wayra Killa'), kg: 12.5 }));
  CALENDAR.seasons.forEach((season) => Object.keys(PEOPLE).forEach((keeper) => {
    const picked = Object.fromEntries(Object.keys(CROPS).map((id) => [id, 88]));
    const at = visit(keeper, {
      firstDay: firstDayOf(season) + 2, coins: 99999, picked, prepare: ({ bag, herd }) => { Object.assign(bag, { bouquets: 12 }); Object.assign(herd, { wool, hay: 99 }); },
    });
    everyPage(at, check);
    at.shop.openBoard();
    check(at.panel.page);
  }));
  assert.ok(rows > 200, `${rows} rows looked at`);
});

test('whatever the seeds, they can still be grown early in a season', () => {
  CALENDAR.seasons.forEach((season) => {
    const { state, press, goods, names } = visit('marisol', { firstDay: firstDayOf(season) });
    press('Buy seeds');
    names().slice(0, -1).forEach((name) => assert.match(goods(name).about, /^ripe in/));
    assert.ok(Object.keys(CROPS).filter((id) => CROPS[id].flower && CROPS[id].seasons.includes(season))
      .every((id) => ripensInTime(id, state.time)));
  });
});
