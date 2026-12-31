// The autosave's slot and the menu pages around it: what the player is offered, and that no
// game is written over without asking.

import test from 'node:test';
import assert from 'node:assert/strict';

import { SAVE } from '../../config.js';
import GameState from '../../state/GameState.js';
import SaveMenu from '../../ui/SaveMenu.js';
import SaveStore from '../SaveStore.js';

const AUTO_KEY = `${SAVE.storageKey}${SAVE.auto}`;

// A store with empty slots, and the menu on a panel that only remembers its page. `press`
// picks the button (or card) of that name, and `done` lists what the menu had the game do.
function setUp() {
  const entries = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => (entries.has(key) ? entries.get(key) : null),
      setItem: (key, value) => { entries.set(key, String(value)); },
    },
  };
  const store = new SaveStore(new GameState({ events: [] }));
  const panel = { page: null, show(page) { this.page = page; } };
  const done = [];
  const menu = new SaveMenu(panel, store, {
    save: (slot) => { store.save(slot); done.push(`save ${slot}`); },
    load: (slot) => { store.load(slot); done.push(`load ${slot}`); },
    play: () => { done.push('play'); },
  });
  const names = () => panel.page.buttons.map(({ card, label }) => (card ? card.caption : label));
  const press = (name) => {
    const button = panel.page.buttons[names().indexOf(name)];
    assert.ok(button && !button.disabled, `'${name}' can be picked`);
    button.onPick();
  };
  return { entries, store, panel, menu, done, names, press };
}

test('the autosave has a slot of its own', () => {
  const { entries, store } = setUp();
  store.save(SAVE.auto);
  assert.equal(store.describe(SAVE.auto).status, 'ok');
  assert.deepEqual(store.list().map(({ slot, status }) => [slot, status]), [[1, 'empty'], [2, 'empty']]);

  const auto = entries.get(AUTO_KEY);
  store.state.nextDay();
  store.save(1);
  assert.equal(entries.get(AUTO_KEY), auto);
  assert.equal(store.load(1).sections.time.absoluteDay, 1);
  assert.equal(store.load(SAVE.auto).sections.time.absoluteDay, 0);
});

test('during play the autosave can be loaded, but not saved over', () => {
  const { store, panel, menu, done, names, press } = setUp();
  store.save(SAVE.auto);
  menu.open();
  assert.equal(panel.page.stay, false);
  press('Save');
  assert.deepEqual(names(), ['Slot 1', 'Slot 2', 'Back']);
  press('Back');
  press('Load');
  assert.deepEqual(names(), ['Autosave', 'Slot 1', 'Slot 2', 'Back']);
  press('Autosave');
  assert.equal(panel.page.title, 'Load the autosave?');
  assert.deepEqual(done, []);
  press('Yes');
  assert.deepEqual(done, ['load auto']);
});

test('the start page can only be answered, and a new game asks first', () => {
  const { store, panel, menu, done, names, press } = setUp();
  store.save(SAVE.auto);
  menu.openStart();
  assert.deepEqual(names(), ['Continue', 'Load', 'New game']);
  assert.equal(panel.page.buttons[1].disabled, true, 'there is nothing in the slots');
  assert.deepEqual([panel.page.stay, panel.page.onCancel], [true, undefined]);

  press('New game');
  assert.deepEqual([panel.page.title, panel.page.stay], ['Start a new game?', true]);
  press('No');
  assert.equal(panel.page.title, 'Welcome back');
  press('New game');
  panel.page.onCancel();
  assert.equal(panel.page.title, 'Welcome back');
  assert.deepEqual(done, []);

  press('Continue');
  assert.deepEqual(done, ['load auto']);
  menu.openStart();
  press('New game');
  press('Yes');
  assert.deepEqual(done, ['load auto', 'play']);
});

test('the start page leads to the slots and back', () => {
  const { store, panel, menu, done, names, press } = setUp();
  store.save(SAVE.auto);
  store.save(2);
  menu.openStart();
  press('Load');
  assert.deepEqual(names(), ['Slot 1', 'Slot 2', 'Back']);
  press('Back');
  assert.equal(panel.page.title, 'Welcome back');
  press('Load');
  press('Slot 2');
  assert.deepEqual([panel.page.note, panel.page.stay], ['The autosave will be replaced.', true]);
  press('Yes');
  assert.deepEqual(done, ['load 2']);

  menu.open();
  assert.equal(panel.page.stay, false, 'the menu is itself again once a game is on');
});

test('an autosave that cannot be read is shown as such, and not continued', () => {
  const { entries, store, panel, menu, press } = setUp();
  store.save(SAVE.auto);
  const good = entries.get(AUTO_KEY);
  [
    ['{"game":', 'Damaged save'],
    [good.replace(`"format":${SAVE.format}`, '"format":99'), 'Newer version'],
  ].forEach(([text, says]) => {
    entries.set(AUTO_KEY, text);
    menu.openStart();
    const [card] = panel.page.buttons;
    assert.deepEqual([card.card.lines, card.disabled], [[says], true]);
    press('New game');
    assert.equal(panel.page.title, 'Start a new game?');
  });
});
