// The menu's pages, at the title and during play: what the player is offered, that no game is
// written over or left without asking, and that everyone ends up with the rancher they chose.

import test from 'node:test';
import assert from 'node:assert/strict';

import { SAVE } from '../../config.js';
import SaveStore from '../../save/SaveStore.js';
import GameState from '../../state/GameState.js';
import GameMenu from '../GameMenu.js';

const AUTO_KEY = `${SAVE.storageKey}${SAVE.auto}`;
const RANCHERS = ['female', 'male'];

// A store with empty slots, and the menu on a panel that only remembers its page. `press`
// picks the button of that name, `names` lists them (the ones that can't be picked with an
// 'x'), and `done` what the menu had the game do. `canAutosave` is whether that works.
function setUp({ look = 'female', canAutosave = true } = {}) {
  const entries = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => (entries.has(key) ? entries.get(key) : null),
      setItem: (key, value) => { entries.set(key, String(value)); },
    },
  };
  const state = new GameState({ events: [] });
  state.player.look = look;
  const store = new SaveStore(state);
  const panel = { page: null, show(page) { this.page = page; } };
  const done = [];
  const menu = new GameMenu(panel, store, RANCHERS, {
    save: (slot) => { store.save(slot); done.push(`save ${slot}`); },
    load: (slot, rancher) => { store.load(slot); done.push(['load', slot, rancher].filter(Boolean).join(' ')); },
    start: (rancher) => { done.push(`start ${rancher}`); },
    autosave: () => canAutosave,
    leave: () => { done.push('leave'); },
    showHerd: (back) => { done.push('herd'); back(); },
  });
  const nameOf = ({ card, sign, look: rancher, label }) => (card && card.caption) || (sign && sign.name) || rancher || label;
  const names = () => panel.page.buttons.map((b) => `${nameOf(b)}${b.disabled ? ' x' : ''}`);
  const press = (name) => {
    const button = panel.page.buttons.find((b) => nameOf(b) === name);
    assert.ok(button && !button.disabled, `'${name}' can be picked`);
    button.onPick();
  };
  const focused = () => panel.page.buttons[panel.page.focus] && nameOf(panel.page.buttons[panel.page.focus]);
  const atTitle = () => Boolean(panel.page.logo);
  return { entries, state, store, panel, menu, done, names, press, focused, atTitle };
}

test('the autosave has a slot of its own', () => {
  const { entries, state, store } = setUp();
  store.save(SAVE.auto);
  assert.equal(store.describe(SAVE.auto).status, 'ok');
  assert.deepEqual(store.list().map(({ slot, status }) => [slot, status]), [[1, 'empty'], [2, 'empty']]);

  const auto = entries.get(AUTO_KEY);
  state.nextDay();
  store.save(1);
  assert.equal(entries.get(AUTO_KEY), auto);
  assert.equal(store.load(1).sections.time.absoluteDay, 1);
  assert.equal(store.load(SAVE.auto).sections.time.absoluteDay, 0);
});

test('the main menu can only be answered, and offers what there is', () => {
  const { state, store, panel, menu, done, names, press, atTitle } = setUp();
  menu.openTitle();
  assert.deepEqual([atTitle(), panel.page.stay, panel.page.onCancel], [true, true, undefined]);
  assert.deepEqual(names(), ['New game', 'Load game x', 'Controls']);

  store.save(1);
  menu.openTitle();
  assert.deepEqual(names(), ['New game', 'Load game', 'Controls']);

  state.player.place = { scene: 'Ranch', data: {}, name: 'Ranch', rancher: {} };
  store.save(SAVE.auto);
  menu.openTitle();
  assert.deepEqual(names(), ['Continue', 'New game', 'Load game', 'Controls']);
  assert.equal(panel.page.buttons[0].sign.about, 'Monday, Spring 1 · Year 1');
  press('Continue');
  assert.deepEqual(done, ['load auto']);
});

test('a new game starts with the rancher the player picks', () => {
  const { panel, menu, done, names, press, focused, atTitle } = setUp();
  menu.openTitle();
  press('New game');
  assert.equal(panel.page.title, 'Choose your rancher');
  assert.deepEqual([names(), panel.page.stay], [['female', 'male', 'Back'], true]);

  press('Back');
  assert.deepEqual([atTitle(), focused()], [true, 'New game']);
  press('New game');
  panel.page.onCancel();
  assert.ok(atTitle());
  assert.deepEqual(done, []);

  press('New game');
  press('male');
  assert.deepEqual(done, ['start male']);
});

test('a new game asks first if there is an autosave', () => {
  const { store, panel, menu, done, press, atTitle } = setUp();
  store.save(SAVE.auto);
  menu.openTitle();
  press('New game');
  assert.deepEqual(
    [panel.page.title, panel.page.note, panel.page.stay],
    ['Start a new game?', 'The autosave will be replaced.', true],
  );
  press('No');
  assert.ok(atTitle());
  press('New game');
  panel.page.onCancel();
  assert.ok(atTitle());

  press('New game');
  press('Yes');
  assert.deepEqual([panel.page.title, done], ['Choose your rancher', []]);
  press('female');
  assert.deepEqual(done, ['start female']);
});

test('a slot is loaded from the main menu', () => {
  const { store, panel, menu, done, names, press, focused, atTitle } = setUp();
  store.save(2);
  menu.openTitle();
  press('Load game');
  assert.deepEqual(names(), ['Slot 1 x', 'Slot 2', 'Back']);
  press('Back');
  assert.deepEqual([atTitle(), focused()], [true, 'Load game']);
  press('Load game');
  press('Slot 2');
  assert.deepEqual(done, ['load 2'], 'with no autosave there is nothing to lose');

  store.save(SAVE.auto);
  menu.openTitle();
  press('Load game');
  press('Slot 2');
  assert.deepEqual([panel.page.title, panel.page.note], ['Load slot 2?', 'The autosave will be replaced.']);
  press('No');
  assert.deepEqual([panel.page.title, focused()], ['Load game', 'Slot 2']);
  press('Slot 2');
  press('Yes');
  assert.deepEqual(done, ['load 2', 'load 2']);
});

test('the controls are listed, with a way back', () => {
  const { panel, menu, press, focused, atTitle } = setUp();
  menu.openTitle();
  press('Controls');
  assert.ok(panel.page.rows.length > 3);
  press('Back');
  assert.deepEqual([atTitle(), focused()], [true, 'Controls']);
});

test('an autosave that cannot be read is shown as such, and not continued', () => {
  const { entries, store, panel, menu, names, press } = setUp();
  store.save(SAVE.auto);
  const good = entries.get(AUTO_KEY);
  [
    ['{"game":', 'Damaged save'],
    [good.replace(`"format":${SAVE.format}`, '"format":99'), 'Newer version'],
  ].forEach(([text, says]) => {
    entries.set(AUTO_KEY, text);
    menu.openTitle();
    assert.equal(names()[0], 'Continue x');
    assert.equal(panel.page.buttons[0].sign.about, says);
    press('New game');
    assert.equal(panel.page.title, 'Start a new game?');
  });
});

test('the main menu says so when the browser keeps no saves', () => {
  const { panel, menu, names, press, done } = setUp();
  globalThis.window = { get localStorage() { throw new Error('no'); } };
  menu.openTitle();
  assert.deepEqual(names(), ['New game', 'Load game x', 'Controls']);
  assert.equal(panel.page.note, 'This browser is blocking saves.');
  press('New game');
  press('male');
  assert.deepEqual(done, ['start male']);
});

test('during play the autosave can be loaded, but not saved over', () => {
  const { store, panel, menu, done, names, press, focused } = setUp();
  store.save(SAVE.auto);
  menu.open();
  assert.deepEqual([names(), panel.page.stay], [['Alpacas', 'Save', 'Load', 'Main menu', 'Close'], false]);
  press('Save');
  assert.deepEqual(names(), ['Slot 1', 'Slot 2', 'Back']);
  press('Back');
  press('Load');
  assert.deepEqual(names(), ['Autosave', 'Slot 1 x', 'Slot 2 x', 'Back']);
  press('Autosave');
  assert.deepEqual([panel.page.title, panel.page.note], ['Load the autosave?', 'Unsaved progress will be lost.']);
  press('No');
  assert.equal(focused(), 'Autosave');
  press('Autosave');
  assert.deepEqual(done, []);
  press('Yes');
  assert.deepEqual(done, ['load auto']);
});

test('a slot is only saved over when the player says so', () => {
  const { panel, menu, done, press } = setUp();
  menu.open();
  press('Save');
  press('Slot 1');
  assert.deepEqual([done, panel.page.note], [['save 1'], 'Saved to slot 1.']);
  press('Slot 1');
  assert.deepEqual([panel.page.title, done], ['Overwrite slot 1?', ['save 1']]);
  press('No');
  press('Slot 1');
  press('Yes');
  assert.deepEqual(done, ['save 1', 'save 1']);
});

test('leaving for the main menu autosaves, or asks if it cannot', () => {
  const saved = setUp();
  saved.menu.open();
  saved.press('Main menu');
  assert.deepEqual(saved.done, ['leave']);

  const { panel, menu, done, press, focused } = setUp({ canAutosave: false });
  menu.open();
  press('Main menu');
  assert.deepEqual([panel.page.title, panel.page.note], ['Leave without saving?', 'Unsaved progress will be lost.']);
  press('No');
  assert.deepEqual([panel.page.title, focused(), done], ['Menu', 'Main menu', []]);
  press('Main menu');
  press('Yes');
  assert.deepEqual(done, ['leave']);
});

test('a save that does not say who the player is asks before it is loaded', () => {
  // From before there was a choice, and from a version with a rancher that this one doesn't have.
  [null, 'someone_new'].forEach((look) => {
    const { store, panel, menu, done, press, atTitle, focused } = setUp({ look });
    store.save(SAVE.auto);
    store.save(2);

    menu.openTitle();
    press('Continue');
    assert.equal(panel.page.title, 'Choose your rancher');
    press('Back');
    assert.deepEqual([atTitle(), focused(), done], [true, 'Continue', []]);
    press('Continue');
    press('male');
    assert.deepEqual(done, ['load auto male']);

    menu.open();
    press('Load');
    press('Slot 2');
    press('Yes');
    assert.deepEqual([panel.page.title, panel.page.stay], ['Choose your rancher', false]);
    panel.page.onCancel();
    assert.deepEqual([panel.page.title, focused()], ['Load game', 'Slot 2']);
    press('Slot 2');
    press('Yes');
    press('female');
    assert.deepEqual(done, ['load auto male', 'load 2 female']);
  });
});

test('the rancher is part of the save, and a save from before has none', () => {
  const { entries, state, store } = setUp({ look: 'male' });
  store.save(1);
  state.player.look = 'female';
  assert.equal(store.load(1).sections.player.look, 'male');

  const key = `${SAVE.storageKey}1`;
  const file = JSON.parse(entries.get(key));
  delete file.sections.player.data.look;
  entries.set(key, JSON.stringify(file));
  assert.equal(store.load(1).sections.player.look, null);

  file.sections.player.data.look = { id: 'male' };
  entries.set(key, JSON.stringify(file));
  assert.equal(store.describe(1).status, 'damaged');
});
