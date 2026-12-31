// The menu behind the button in the top-left corner: Save and Load, each leading to the
// list of save slots. It is a set of pages shown on the HUD's ChoicePanel, so the game is
// held still for as long as it is up.
//
//   Menu ─ Save ─ pick a slot ─ (Overwrite? if it holds a save) ─ saved, back at the slots
//        └ Load ─ pick a slot ─ Load? ─ the screen fades over to the loaded game
//
// Esc goes back a page; the menu button, or a click outside the panel, closes the menu.
//
// When there is an autosave, the game opens on a start page, which stays up until the
// player has picked what to play:
//
//   Welcome back ─ Continue ─ the screen fades over to the autosave
//                ├ Load ─ the slots, as above
//                └ New game ─ Start a new game? ─ play

import { SAVE } from '../config.js';
import SaveError from '../save/SaveError.js';

// What to say when saving or loading can't be done, by SaveError kind.
const PROBLEMS = {
  blocked: 'This browser is blocking saves.',
  full: 'The browser has no room left.',
  failed: 'That did not work. Try again?',
  damaged: 'That save is damaged.',
  newer: 'That save needs a newer version.',
  empty: 'That slot is empty.',
};

// What a slot's card says when it doesn't hold a save that can be loaded.
const CARD_TEXT = {
  empty: 'Empty',
  damaged: 'Damaged save',
  newer: 'Newer version',
  blocked: 'Unavailable',
};

const TITLES = { save: 'Save game', load: 'Load game' };

const isAuto = (slot) => slot === SAVE.auto;

// The card for a slot, given what SaveStore.describe() says is in it.
const cardFor = ({ status, summary }, caption) => ({
  caption,
  lines: status === 'ok'
    ? [String(summary.date), [summary.year, summary.clock, summary.place].filter(Boolean).join(' · ')]
    : [CARD_TEXT[status]],
});

export default class SaveMenu {
  // `store` is the SaveStore, for listing the slots. `save(slot)` and `load(slot)` do the
  // saving and loading (HudScene's saveGame and loadGame); they throw a SaveError when
  // they can't. `play()` is for a new game picked on the start page, which is the one
  // already waiting behind it.
  constructor(panel, store, { save, load, play }) {
    this.panel = panel;
    this.store = store;
    this.actions = { save, load, play };
    this.starting = false; // on the start page, or on a page that was reached from it
  }

  // The menu, during play.
  open() {
    this.starting = false;
    this.showMain();
  }

  // The start page, when the game opens.
  openStart() {
    this.starting = true;
    this.showStart();
  }

  show(page) {
    this.panel.show({ ...page, stay: this.starting });
  }

  showStart({ note = '', focus } = {}) {
    const auto = this.store.describe(SAVE.auto);
    const canLoad = this.store.list().some(({ status }) => status === 'ok');
    this.show({
      title: 'Welcome back',
      focus,
      note,
      buttons: [
        {
          card: cardFor(auto, 'Continue'),
          disabled: auto.status !== 'ok',
          onPick: () => this.run('load', SAVE.auto),
        },
        { label: 'Load', disabled: !canLoad, onPick: () => this.showSlots('load') },
        { label: 'New game', onPick: () => this.askNewGame() },
      ],
    });
  }

  askNewGame() {
    const back = () => this.showStart({ focus: 2 });
    this.show({
      title: 'Start a new game?',
      buttons: [{ label: 'Yes', onPick: () => this.actions.play() }, { label: 'No', onPick: back }],
      note: 'The autosave will be replaced.',
      onCancel: back,
    });
  }

  showMain(focus = 0) {
    this.show({
      title: 'Menu',
      focus,
      buttons: [
        { label: 'Save', onPick: () => this.showSlots('save') },
        { label: 'Load', onPick: () => this.showSlots('load') },
        { label: 'Close' },
      ],
    });
  }

  // The slots, to save into or to load from. `note` is shown under them, and `focus` is
  // the slot to start on (otherwise the first that can be picked). The autosave is there
  // to load, but not from the start page, which has it already.
  showSlots(mode, { note = '', focus } = {}) {
    const slots = this.store.list();
    if (mode === 'load' && !this.starting) slots.unshift(this.store.describe(SAVE.auto));
    const back = () => {
      if (this.starting) this.showStart({ focus: 1 });
      else this.showMain(mode === 'save' ? 0 : 1);
    };

    const buttons = slots.map((found) => ({
      card: cardFor(found, isAuto(found.slot) ? 'Autosave' : `Slot ${found.slot}`),
      // Any slot can be saved over; only a good save can be loaded.
      disabled: mode === 'load' && found.status !== 'ok',
      onPick: () => this.pick(mode, found.slot, found.status),
    }));
    buttons.push({ label: 'Back', onPick: back });

    this.show({
      title: TITLES[mode],
      buttons,
      note,
      focus: focus === 'back' ? buttons.length - 1 : slots.findIndex((s) => s.slot === focus),
      onCancel: back,
    });
  }

  pick(mode, slot, status) {
    const again = () => this.showSlots(mode, { focus: slot });
    if (mode === 'save' && status === 'empty') {
      this.run(mode, slot); // nothing to lose: no need to ask
      return;
    }
    const name = isAuto(slot) ? 'the autosave' : `slot ${slot}`;
    const loss = this.starting ? 'The autosave will be replaced.' : 'Unsaved progress will be lost.';
    this.show({
      title: mode === 'save' ? `Overwrite ${name}?` : `Load ${name}?`,
      buttons: [{ label: 'Yes', onPick: () => this.run(mode, slot) }, { label: 'No', onPick: again }],
      note: mode === 'load' ? loss : '',
      onCancel: again,
    });
  }

  run(mode, slot) {
    try {
      this.actions[mode](slot);
    } catch (e) {
      if (!(e instanceof SaveError)) throw e;
      console.error(`Could not ${mode} slot ${slot}:`, e.kind, e.cause || '');
      const note = PROBLEMS[e.kind];
      if (this.starting && isAuto(slot)) this.showStart({ note });
      else this.showSlots(mode, { note, focus: slot });
      return;
    }
    // A loaded game fades in with the menu gone. A saved one shows up in its slot.
    if (mode === 'save') this.showSlots(mode, { note: `Saved to slot ${slot}.`, focus: 'back' });
  }
}
