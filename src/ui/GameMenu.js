// The menu's pages: the main menu at the title screen, and the menu behind the button in the
// top-left corner during play. They are shown on the HUD's ChoicePanel, so a game on screen
// is held still for as long as the menu is up.
//
// At the title, where a page is up until the player has picked what to play:
//
//   Main menu ─ Continue ─ the screen fades over to the autosave
//             ├ New game ─ (Start a new game? if there is an autosave) ─ Choose your rancher
//             │            ─ the screen fades over to the ranch
//             ├ Load game ─ pick a slot ─ (Load? if there is an autosave) ─ and over to it
//             └ Controls
//
// During play:
//
//   Menu ─ Alpacas ─ the herd book: see ui/HerdBook.js
//        ├ Save ─ pick a slot ─ (Overwrite? if it holds a save) ─ saved, back at the slots
//        ├ Load ─ pick a slot ─ Load? ─ the screen fades over to the loaded game
//        └ Main menu ─ (Leave without saving? if it can't be autosaved) ─ and over to the title
//
// Esc goes back a page; the menu button, or a click outside the panel, closes the menu.
//
// A save from before there were ranchers to choose from doesn't say which one the player is,
// so they are asked before it is loaded.

import { SAVE } from '../config.js';
import SaveError from '../save/SaveError.js';
import { TITLE_TEX } from '../world/titleArt.js';

// What to say when saving or loading can't be done, by SaveError kind.
const PROBLEMS = {
  blocked: 'This browser is blocking saves.',
  full: 'The browser has no room left.',
  failed: 'That did not work. Try again?',
  damaged: 'That save is damaged.',
  newer: 'That save needs a newer version.',
  empty: 'That slot is empty.',
};

// What a slot says when it doesn't hold a save that can be loaded.
const SLOT_TEXT = {
  empty: 'Empty',
  damaged: 'Damaged save',
  newer: 'Newer version',
  blocked: 'Unavailable',
};

const TITLES = { save: 'Save game', load: 'Load game' };
const AUTOSAVE_LOST = 'The autosave will be replaced.';
const PROGRESS_LOST = 'Unsaved progress will be lost.';

// What the keys do, for the controls page: see ui/keyRows.js.
const CONTROLS = [
  ['Walk', '[W] [A] [S] [D] or arrows'],
  ['Jump', '[Space]'],
  ['Work, talk, sleep', '[E] or click'],
  ['Switch tools', '[1] to [9] or click'],
  ['Menu, go back', '[Esc]'],
];

const isAuto = (slot) => slot === SAVE.auto;

// A date over the rest of what there is to say about the game in a slot, given what
// SaveStore.describe() says is in it.
function linesFor({ status, summary }) {
  if (status !== 'ok') return [SLOT_TEXT[status]];
  const { date, year, clock, place } = summary;
  return [String(date), [year, clock, place].filter(Boolean).join(' · ')];
}

const cardFor = (found, caption) => ({ caption, lines: linesFor(found) });
const dayOf = ({ summary: { date, year } }) => [date, year].filter(Boolean).join(' · ');

// Is there something in the slot, if perhaps nothing that can be loaded?
const isUsed = ({ status }) => status !== 'empty' && status !== 'blocked';

export default class GameMenu {
  // `store` is the SaveStore, for looking into the slots, and `ranchers` are the ids of those
  // there are to choose from. What the menu has the game do is up to HudScene:
  //   save(slot)          these two throw a SaveError when they can't; `rancher` is given
  //   load(slot, rancher)   for a save that doesn't say who the player is
  //   start(rancher)      a new game
  //   autosave()          returns whether it could
  //   leave()             for the title screen
  //   showHerd(back)      the herd book; `back` brings this menu up again
  constructor(panel, store, ranchers, { save, load, start, autosave, leave, showHerd }) {
    this.panel = panel;
    this.store = store;
    this.ranchers = ranchers;
    this.actions = { save, load, start, autosave, leave, showHerd };
    this.atTitle = false;
  }

  // The menu, during play.
  open() {
    this.atTitle = false;
    this.showMenu();
  }

  // The main menu, at the title screen.
  openTitle() {
    this.atTitle = true;
    this.showTitle();
  }

  show(page) {
    this.panel.show({ ...page, stay: this.atTitle });
  }

  // `focus` is the name of the button to start on, and `note` something to say under them.
  showTitle({ note, focus } = {}) {
    const auto = this.store.describe(SAVE.auto);
    const canLoad = this.store.list().some(({ status }) => status === 'ok');
    const buttons = [
      { sign: { name: 'New game' }, onPick: () => this.askNewGame() },
      { sign: { name: 'Load game' }, disabled: !canLoad, onPick: () => this.showSlots('load') },
      { sign: { name: 'Controls' }, onPick: () => this.showControls() },
    ];
    if (isUsed(auto)) {
      buttons.unshift({
        sign: { name: 'Continue', about: auto.status === 'ok' ? dayOf(auto) : SLOT_TEXT[auto.status] },
        disabled: auto.status !== 'ok',
        onPick: () => this.run('load', SAVE.auto),
      });
    }
    this.show({
      logo: TITLE_TEX.logo,
      buttons,
      focus: buttons.findIndex(({ sign }) => sign.name === focus),
      note: note || (auto.status === 'blocked' ? PROBLEMS.blocked : ''),
    });
  }

  showControls() {
    const back = () => this.showTitle({ focus: 'Controls' });
    this.show({
      title: 'Controls',
      rows: CONTROLS,
      buttons: [{ label: 'Back', onPick: back }],
      onCancel: back,
    });
  }

  askNewGame() {
    const back = () => this.showTitle({ focus: 'New game' });
    const choose = () => this.askWho((rancher) => this.actions.start(rancher), back);
    if (isUsed(this.store.describe(SAVE.auto))) {
      this.ask('Start a new game?', AUTOSAVE_LOST, choose, back);
    } else {
      choose();
    }
  }

  // Which rancher does the player want to be? `onPick` gets its id.
  askWho(onPick, back) {
    const looks = this.ranchers.map((id) => ({ look: id, onPick: () => onPick(id) }));
    this.show({
      title: 'Choose your rancher',
      buttons: [...looks, { label: 'Back', onPick: back }],
      onCancel: back,
    });
  }

  // Yes or no. `onNo` is where to go back to.
  ask(title, note, onYes, onNo) {
    this.show({
      title,
      buttons: [{ label: 'Yes', onPick: onYes }, { label: 'No', onPick: onNo }],
      note,
      onCancel: onNo,
    });
  }

  showMenu(focus) {
    const buttons = [
      { label: 'Alpacas', onPick: () => this.actions.showHerd(() => this.showMenu('Alpacas')) },
      { label: 'Save', onPick: () => this.showSlots('save') },
      { label: 'Load', onPick: () => this.showSlots('load') },
      { label: 'Main menu', onPick: () => this.leave() },
      { label: 'Close' },
    ];
    this.show({ title: 'Menu', buttons, focus: buttons.findIndex(({ label }) => label === focus) });
  }

  // Back to the title screen. The game waits there, as the autosave.
  leave() {
    const { autosave, leave } = this.actions;
    if (autosave()) leave();
    else this.ask('Leave without saving?', PROGRESS_LOST, leave, () => this.showMenu('Main menu'));
  }

  // The slots, to save into or to load from. `note` is shown under them, and `focus` is
  // the slot to start on (otherwise the first that can be picked). The autosave is there
  // to load, but not at the title, which has it on the main menu.
  showSlots(mode, { note = '', focus } = {}) {
    const slots = this.store.list();
    if (mode === 'load' && !this.atTitle) slots.unshift(this.store.describe(SAVE.auto));
    const back = () => {
      if (this.atTitle) this.showTitle({ focus: 'Load game' });
      else this.showMenu(mode === 'save' ? 'Save' : 'Load');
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

  // A slot has been picked. If something would be lost, ask first.
  pick(mode, slot, status) {
    const run = () => this.run(mode, slot);
    const again = () => this.showSlots(mode, { focus: slot });
    const name = isAuto(slot) ? 'the autosave' : `slot ${slot}`;
    if (mode === 'save') {
      if (status === 'empty') run();
      else this.ask(`Overwrite ${name}?`, '', run, again);
    } else if (!this.atTitle) {
      this.ask(`Load ${name}?`, PROGRESS_LOST, run, again);
    } else if (isUsed(this.store.describe(SAVE.auto))) {
      this.ask(`Load ${name}?`, AUTOSAVE_LOST, run, again);
    } else {
      run();
    }
  }

  // Save into a slot or load from it. When that can't be done, say why, back where the slot
  // was picked.
  run(mode, slot, rancher) {
    const goBack = (note) => {
      if (this.atTitle && isAuto(slot)) this.showTitle({ note, focus: 'Continue' });
      else this.showSlots(mode, { note, focus: slot });
    };
    try {
      if (mode === 'load' && !rancher && !this.saysWho(slot)) {
        this.askWho((id) => this.run('load', slot, id), () => goBack());
        return;
      }
      this.actions[mode](slot, rancher);
    } catch (e) {
      if (!(e instanceof SaveError)) throw e;
      console.error(`Could not ${mode} slot ${slot}:`, e.kind, e.cause || '');
      goBack(PROBLEMS[e.kind]);
      return;
    }
    // A loaded game fades in with the menu gone. A saved one shows up in its slot.
    if (mode === 'save') this.showSlots(mode, { note: `Saved to slot ${slot}.`, focus: 'back' });
  }

  // Does the game in a slot say which rancher the player is? (One of those there are: a
  // later version may have more.) Throws a SaveError if the slot can't be read.
  saysWho(slot) {
    return this.ranchers.includes(this.store.load(slot).sections.player.look);
  }
}
