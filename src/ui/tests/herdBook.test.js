// The herd book's pages: what is on them, what picking something does, and that the morning's
// news is told once, each in its turn.

import test from 'node:test';
import assert from 'node:assert/strict';

import { BREEDING, MIN_BREED_AGE_F, PLAYER_ID } from '../../genetics/config.js';
import GameState from '../../state/GameState.js';
import { herdOf, lookAt, shear } from '../../state/alpacas.js';
import { mate, studFee, studsByOwner } from '../../state/studs.js';
import HerdBook from '../HerdBook.js';

// A herd book on a panel that only remembers its page. `names` lists the buttons, those that
// can't be picked with an 'x'; `press` picks the one of that name, or else the one in focus.
function setUp({ coins = 1000 } = {}) {
  const state = new GameState({ events: [] });
  state.adopt(state.build({}));
  state.bag.coins = coins;
  const changes = [];
  const panel = { page: null, show(page) { this.page = page; } };
  const book = new HerdBook(panel, state, { onChange: () => changes.push('change') });
  const nameOf = ({ label, goods }) => label || goods.name;
  const names = () => panel.page.buttons.map((b) => `${nameOf(b)}${b.disabled ? ' x' : ''}`);
  const focused = () => {
    const { buttons, focus } = panel.page;
    return buttons[focus] && !buttons[focus].disabled ? buttons[focus] : buttons.find((b) => !b.disabled);
  };
  const press = (name) => {
    const button = name ? panel.page.buttons.find((b) => nameOf(b) === name) : focused();
    assert.ok(button && !button.disabled, `'${name}' can be picked from ${names()}`);
    panel.page = null;
    if (button.onPick) button.onPick();
  };
  const look = (id) => lookAt(state, id);
  const [female] = herdOf(state).filter((id) => look(id).sex === 'F');
  const [male] = herdOf(state).filter((id) => look(id).sex === 'M');
  return { state, panel, book, changes, names, press, look, female, male, focused: () => nameOf(focused()) };
}

const sleep = (state, nights) => {
  for (let i = 0; i < nights; i++) {
    state.time.weather = 'sunny';
    state.nextDay();
  }
  state.time.weather = 'sunny';
};

// Have a female expecting, whatever the chances, and the player not know it. `nights` go by
// afterwards, in which she keeps her cria.
function conceive(state, sireId, damId, nights = 0) {
  const alpaca = state.genetics.world.pedigree.need(damId);
  for (let tries = 0; tries < 200 && !alpaca.pregnancy; tries++) {
    alpaca.lastMating = null;
    assert.ok(mate(state, sireId, damId).ok);
  }
  const { pregnancy } = alpaca;
  assert.ok(pregnancy);
  sleep(state, nights);
  state.herd.news = [];
  return Object.assign(alpaca, { pregnancy });
}

test('an alpaca has a page, with what can be done', () => {
  const { book, panel, names, press, look, female, male } = setUp();
  book.open(female);
  assert.deepEqual(names(), ['Breed', 'Rename', 'Close']);
  const { alpaca } = panel.page;
  assert.equal(alpaca.look.name, look(female).name);
  assert.match(alpaca.words, /^Female · \d+ years? old$/);
  assert.ok(alpaca.facts.some((fact) => /^Mother .+, father .+$/.test(fact)));
  assert.ok(alpaca.notes.includes('Ready to breed'));
  assert.ok(alpaca.notes.includes('Needs hay tonight') === false, 'they graze in Spring');
  press('Close');
  assert.equal(panel.page, null);

  book.open(male);
  assert.deepEqual(names(), ['Rename', 'Close'], 'a male is bred from the page of a female');
});

test('the list of the herd leads to each of them, and back', () => {
  const { state, book, panel, names, press, look, focused } = setUp();
  const ids = herdOf(state);
  let isBack = false;
  book.openList(() => { isBack = true; });
  assert.deepEqual(names(), [...ids.map((id) => look(id).name), 'Back']);
  panel.page.buttons.slice(0, -1).forEach(({ goods }, i) => {
    assert.equal(goods.hearts, look(ids[i]).hearts);
    assert.equal(goods.item.alpaca.id, ids[i]);
  });
  press(look(ids[2]).name);
  assert.equal(panel.page.alpaca.look.id, ids[2]);
  assert.equal(names().at(-1), 'Back');
  press('Back');
  assert.equal(focused(), look(ids[2]).name);
  panel.page.onCancel();
  assert.ok(isBack);

  // From the pen, it is closed again and not taken to the list.
  book.open(ids[0]);
  panel.page = null;
  book.open(ids[0]);
  press('Close');
  assert.equal(panel.page, null);
});

test('a big herd takes more than one page', () => {
  const { state, book, names, press, panel, look } = setUp();
  const { pedigree } = state.genetics.world;
  pedigree.all().filter(({ alive, ownerId }) => alive && ownerId && ownerId !== PLAYER_ID).slice(0, 3)
    .forEach(({ id }) => state.genetics.world.transfer(id, PLAYER_ID));
  const ids = herdOf(state);
  assert.equal(ids.length, 7);
  book.openList(() => {});
  assert.deepEqual([names().length, panel.page.title, names().slice(-2)], [7, 'The herd · 1 of 2', ['More', 'Back']]);
  press('More');
  assert.deepEqual([names().slice(0, 2), panel.page.title], [ids.slice(5).map((id) => look(id).name), 'The herd · 2 of 2']);
  press(look(ids[6]).name);
  press('Back');
  assert.equal(panel.page.title, 'The herd · 2 of 2');
  press('More');
  assert.equal(names()[0], look(ids[0]).name);
});

test('breeding: whose male, which one, and it is paid for', () => {
  const { state, book, panel, names, press, look, female } = setUp();
  book.open(female);
  press('Breed');
  const owners = studsByOwner(state);
  assert.deepEqual(names(), ['Your own', ...owners.slice(1).map(({ label }) => label), 'Back']);
  const { label, studs } = owners[1];
  press(label);
  assert.deepEqual(names(), [...studs.map((id) => look(id).name), 'Back']);
  const fee = studFee(state, studs[1]);
  assert.equal(panel.page.buttons[1].goods.price, fee);
  press(look(studs[1]).name);
  assert.equal(panel.page.alpaca.look.id, studs[1]);
  assert.equal(panel.page.coins, 1000);
  assert.ok(panel.page.alpaca.notes.some((note) => note.includes(`${fee} coins`)));

  press('Back');
  assert.equal(panel.page.title, label);
  press(look(studs[1]).name);
  press(`Breed with ${look(female).name}`);
  assert.equal(state.bag.coins, 1000 - fee);
  assert.ok(panel.page.alpaca.words.includes('got along well'));
  press();
  assert.deepEqual(names(), ['Breed x', 'Rename', 'Close']);
  assert.ok(panel.page.alpaca.notes.some((note) => note.startsWith('Mated')));
});

test('the herd’s own male costs nothing, and being related is said', () => {
  const { state, book, panel, press, look, female, male } = setUp({ coins: 0 });
  // Whatever they are in this game, make them brother and sister.
  const { pedigree } = state.genetics.world;
  Object.assign(pedigree.need(male), { sireId: look(female).parents.sireId, damId: look(female).parents.damId });
  book.open(female);
  press('Breed');
  press('Your own');
  assert.equal(panel.page.buttons[0].goods.price, undefined);
  press(look(male).name);
  assert.equal(panel.page.coins, undefined);
  assert.ok(panel.page.alpaca.notes.some((note) => note.includes('her brother')));
  press();
  assert.ok(panel.page.alpaca.words.includes('got along well'));
  assert.equal(state.bag.coins, 0);
});

test('a stud who is too dear can be looked at, but no more', () => {
  const { state, book, names, press, look, female } = setUp({ coins: 0 });
  const [, { label, studs: [stud] }] = studsByOwner(state);
  book.open(female);
  press('Breed');
  press(label);
  press(look(stud).name);
  assert.deepEqual(names(), [`Breed with ${look(female).name} x`, 'Back']);
});

test('the spit-off test tells, and so does putting her to a male again', () => {
  const { state, book, panel, names, press, look, female, male } = setUp();
  conceive(state, male, female);
  book.open(female);
  assert.deepEqual(names(), ['Breed x', 'Rename', 'Close'], 'too early to tell');
  conceive(state, male, female, BREEDING.spitOff.minDays);
  const other = herdOf(state).find((id) => look(id).sex === 'F' && id !== female);
  book.open(other);
  assert.ok(!names().includes('Spit-off test'));

  // She is put to a male again, and will have none of it.
  const coins = state.bag.coins;
  book.open(female);
  assert.ok(names().includes('Spit-off test'));
  press('Breed');
  press('Your own');
  press();
  press();
  assert.match(panel.page.alpaca.words, /spits/);
  assert.equal(state.bag.coins, coins);
  press();
  assert.deepEqual(names(), ['Breed x', 'Rename', 'Close']);
  assert.ok(panel.page.alpaca.notes.some((note) => note.startsWith('Expecting')));

  // One that isn't sits down, and can be tried again.
  conceive(state, male, other, BREEDING.spitOff.minDays).pregnancy = null;
  book.open(other);
  press('Spit-off test');
  assert.match(panel.page.alpaca.words, /sits down/);
  press();
  assert.deepEqual(names(), ['Breed', 'Spit-off test', 'Rename', 'Close']);
});

test('renaming: a name of their own, one from the list, or never mind', () => {
  const { state, book, panel, names, press, look, changes, female } = setUp();
  const old = look(female).name;
  book.open(female);
  press('Rename');
  assert.deepEqual([names(), panel.page.name.text], [['Done', 'Another name', 'Back'], old]);
  panel.page.name.text = '  Nube   Blanca ';
  press('Done');
  assert.deepEqual([look(female).name, panel.page.alpaca.look.name, changes.length], ['Nube Blanca', 'Nube Blanca', 1]);

  press('Rename');
  press('Another name');
  const { text } = panel.page.name;
  assert.notEqual(text, 'Nube Blanca');
  assert.ok(!herdOf(state).some((id) => look(id).name === text));
  press('Back');
  assert.equal(look(female).name, 'Nube Blanca');

  press('Rename');
  panel.page.name.text = '   ';
  press('Done');
  assert.deepEqual([look(female).name, changes.length], ['Nube Blanca', 1], 'no name is no change');
});

test('a birth is told in the morning, and the cria is given a name', () => {
  const { state, book, panel, press, look, female, male, changes } = setUp();
  const { pedigree } = state.genetics.world;
  let cria = null;
  for (let tries = 0; !cria; tries++) {
    assert.ok(tries < 50);
    const dam = conceive(state, male, female);
    dam.pregnancy.dueDay = state.time.absoluteDay + 1;
    sleep(state, 1);
    cria = state.herd.news.find(({ kind }) => kind === 'born');
    if (!cria) {
      // It did not live: that is told too, in so many words.
      assert.deepEqual(state.herd.news.map(({ kind }) => kind), ['died']);
      book.tellNews();
      assert.match(panel.page.title, /cria did not live/);
      assert.ok(panel.page.note);
      press();
      assert.deepEqual([panel.page, state.herd.news], [null, []]);
      Object.assign(dam, { lastBirthDay: null, lastMating: null });
    }
  }
  book.tellNews();
  assert.ok(panel.page.stay);
  assert.ok(panel.page.alpaca.words.startsWith(`${look(female).name} had her cria`));
  assert.equal(panel.page.alpaca.look.isCria, true);

  // Another name, then on with the day.
  press('Another name');
  panel.page.name.text = 'Kusi';
  press('Done');
  assert.deepEqual([look(cria.id).name, changes.length, panel.page, state.herd.news], ['Kusi', 1, null, []]);
  assert.ok(herdOf(state).includes(cria.id));
  assert.equal(pedigree.need(cria.id).damId, female);
  assert.ok(look(cria.id).ageDays < MIN_BREED_AGE_F);
  book.open(cria.id);
  assert.equal(shear(state, cria.id), null, 'it is too small to shear');
});

test('the news is told one by one, and nothing of it is lost', () => {
  const { state, book, panel, press, look, female } = setUp();
  state.herd.news = [{ kind: 'hungry' }, { kind: 'miscarried', id: female }, { kind: 'deaf', id: female }];
  const told = [];
  book.tellNews();
  while (panel.page) {
    told.push(panel.page.title || panel.page.alpaca.words);
    // Closing the page some other way tells it again.
    const { page } = panel;
    panel.page = null;
    book.tellNews();
    assert.equal(panel.page.title || panel.page.alpaca.words, page.title || page.alpaca.words);
    press();
  }
  assert.equal(told.length, 3);
  assert.match(told[0], /hungry/);
  assert.match(told[1], new RegExp(`${look(female).name} has lost her cria`));
  assert.match(told[2], /deaf/);
  assert.deepEqual(state.herd.news, []);
  book.tellNews();
  assert.equal(panel.page, null);
});
