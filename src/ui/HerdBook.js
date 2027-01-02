// The herd book: a set of pages about the player's alpacas on the HUD's ChoicePanel, so the
// game is held still for as long as it is open.
//
//   (the herd, from the menu) ─ one of them, whom the rancher can also turn to where it stands
//        ├ Breed ─ whose male ─ which one ─ a look at him ─ how it went
//        ├ Spit-off test ─ how it went
//        ├ Rename ─ type a name, or take another from the list
//        └ Back
//
// And in the morning it tells what the night has brought: a cria and its name, or a loss.
//
// Esc goes back a page; the menu button, or a click outside the panel, closes the book. What
// there is to know and to do is state/alpacas.js and state/studs.js, and how it is put into
// words alpacaText.js.

import { PLAYER_ID } from '../genetics/config.js';
import { herdOf, lookAt, needsOf, rename } from '../state/alpacas.js';
import { suggestName } from '../state/names.js';
import {
  breedingStatus, kinOf, mate, mayBeExpecting, spitOff, studFee, studsByOwner,
} from '../state/studs.js';
import {
  breedingText, coatText, flawText, fleeceText, listText, natureText, needsText, sexAndAge, studText, their, them,
  they, woolText,
} from './alpacaText.js';

const PER_PAGE = 5; // of the herd
export const MAX_NAME = 12; // letters

const OURS = 'Your own'; // males
const NEVER = ['male', 'young', 'old']; // why one can't be bred at all, or not for a long time
const capitalized = (str) => str[0].toUpperCase() + str.slice(1);

// What took one, by the cause the genetics give.
const CAUSES = {
  'defect:choanal_atresia': 'It could not breathe: a fault that runs in families.',
  inbreeding_weakness: 'The parents were too closely related.',
  weak_cria: 'Some are too weak for this world.',
};

export default class HerdBook {
  // `onChange` is run when one of them has another name.
  constructor(panel, state, { onChange = () => {} } = {}) {
    this.panel = panel;
    this.state = state;
    this.onChange = onChange;
    this.listPage = null; // the page of the list that the player has come from, if they have
  }

  look(id) { return lookAt(this.state, id); }

  // The rancher has turned to one of their alpacas.
  open(id) {
    this.listPage = null;
    this.showAlpaca(id);
  }

  // The whole herd. `back` is where the list goes back to.
  openList(back) {
    this.backFromList = back;
    this.showList(0);
  }

  showList(page, focus = 0) {
    const ids = herdOf(this.state);
    const pages = Math.max(1, Math.ceil(ids.length / PER_PAGE));
    const shown = ids.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    const buttons = shown.map((id) => {
      const look = this.look(id);
      return {
        goods: {
          item: { alpaca: look },
          name: look.name,
          about: listText(look),
          hearts: look.hearts,
        },
        onPick: () => {
          this.listPage = page;
          this.showAlpaca(id);
        },
      };
    });
    if (pages > 1) buttons.push({ label: 'More', onPick: () => this.showList((page + 1) % pages) });
    buttons.push({ label: 'Back', onPick: this.backFromList });
    this.panel.show({
      title: pages > 1 ? `The herd · ${page + 1} of ${pages}` : 'The herd',
      wide: true,
      buttons,
      focus,
      note: needsText(needsOf(this.state), 'They need') || '',
      onCancel: this.backFromList,
    });
  }

  // Back from an alpaca's own page: to the list, or else out of the book.
  leave(id) {
    if (this.listPage !== null) this.showList(this.listPage, herdOf(this.state).indexOf(id) % PER_PAGE);
  }

  // What there is to say about one, at the top of a page: more than what it is at the moment
  // is in `notes`.
  card(id, { words, notes = [] } = {}) {
    const look = this.look(id);
    const { damId, sireId } = look.parents;
    const parents = [['mother', damId], ['father', sireId]]
      .filter(([, parent]) => parent !== null)
      .map(([what, parent]) => `${what} ${this.look(parent).name}`);
    const facts = [coatText(look), fleeceText(look), natureText(look), flawText(look), parents.join(', ')];
    return {
      look,
      words: words || sexAndAge(look),
      facts: facts.filter(Boolean).map(capitalized),
      notes: notes.filter(Boolean),
    };
  }

  // `focus` is the label of the button to start on.
  showAlpaca(id, focus) {
    const { state } = this;
    const look = this.look(id);
    const status = breedingStatus(state, id);
    const canTest = mayBeExpecting(state, id);
    const goBack = () => this.leave(id);

    const buttons = [];
    if (!NEVER.includes(status.why)) {
      buttons.push({ label: 'Breed', disabled: !status.can, onPick: () => this.showOwners(id) });
    }
    if (canTest) buttons.push({ label: 'Spit-off test', onPick: () => this.test(id) });
    buttons.push({ label: 'Rename', onPick: () => this.askName(id, () => this.showAlpaca(id, 'Rename')) });
    buttons.push({ label: this.listPage === null ? 'Close' : 'Back', onPick: goBack });

    const mayWant = this.listPage === null ? needsText(needsOf(state), 'Needs') : null;
    this.panel.show({
      alpaca: this.card(id, {
        notes: [capitalized(woolText(look)), breedingText(status, canTest), mayWant],
      }),
      buttons,
      focus: buttons.findIndex(({ label }) => label === (focus || (canTest ? 'Spit-off test' : 'Breed'))),
      onCancel: goBack,
    });
  }

  // --- Breeding --------------------------------------------------------------------------

  // Whose male is it to be?
  showOwners(damId, focus = 0) {
    const { state } = this;
    const back = () => this.showAlpaca(damId, 'Breed');
    const owners = studsByOwner(state);
    const buttons = owners.map(({ ownerId, label, studs }, i) => {
      const isOurs = ownerId === PLAYER_ID;
      const fee = studFee(state, studs[0]);
      const males = `${studs.length} ${studs.length === 1 ? 'male' : 'males'}`;
      return {
        goods: {
          item: { alpaca: this.look(studs[0]) },
          name: isOurs ? OURS : label,
          about: isOurs ? males : `${males}, from ${fee} coins`,
        },
        onPick: () => this.showStuds(damId, i),
      };
    });
    buttons.push({ label: 'Back', onPick: back });
    this.panel.show({
      title: `Who should ${this.look(damId).name} meet?`, wide: true, buttons, focus, onCancel: back,
    });
  }

  // The males of one owner: the `nth` there is.
  showStuds(damId, nth, focus = 0) {
    const { state } = this;
    const back = () => this.showOwners(damId, nth);
    const { ownerId, label, studs } = studsByOwner(state)[nth];
    const buttons = studs.map((id, i) => {
      const look = this.look(id);
      return {
        goods: {
          item: { alpaca: look },
          name: look.name,
          about: studText(look),
          isLong: true,
          price: ownerId === PLAYER_ID ? undefined : studFee(state, id),
        },
        onPick: () => this.showStud(damId, id, () => this.showStuds(damId, nth, i)),
      };
    });
    buttons.push({ label: 'Back', onPick: back });
    this.panel.show({
      title: ownerId === PLAYER_ID ? OURS : label, wide: true, buttons, focus, onCancel: back,
    });
  }

  // A look at a male before it is settled.
  showStud(damId, sireId, back) {
    const { state } = this;
    const dam = this.look(damId);
    const fee = studFee(state, sireId);
    const kin = kinOf(state, sireId, damId);
    const canPay = fee <= state.bag.coins;
    this.panel.show({
      alpaca: this.card(sireId, {
        notes: [
          kin && `He is ${their(dam)} ${kin}: a cria could be weak`,
          fee > 0 && `His owner asks ${fee} coins${canPay ? '' : ', more than you have'}`,
        ],
      }),
      coins: fee > 0 ? state.bag.coins : undefined,
      buttons: [
        { label: `Breed with ${dam.name}`, disabled: !canPay, onPick: () => this.mate(sireId, damId) },
        { label: 'Back', onPick: back },
      ],
      onCancel: back,
    });
  }

  // Put them together, and say how it went.
  mate(sireId, damId) {
    const dam = this.look(damId).name;
    const sire = this.look(sireId).name;
    const { ok, reason } = mate(this.state, sireId, damId);
    if (ok) this.tell(damId, `${dam} and ${sire} got along well!`);
    else if (reason === 'spits') this.tell(damId, `${dam} spits at ${sire}! She is expecting already.`);
    else this.tell(damId, `${dam} and ${sire} won't do today.`);
  }

  // The farmer's test: show her a male. One that is expecting wants none of him.
  test(id) {
    const { name } = this.look(id);
    this.tell(id, spitOff(this.state, id)
      ? `${name} spits at him! She is expecting a cria.`
      : `${name} sits down for him: it seems she isn't expecting.`);
  }

  // Say something that has happened to one, and go back to its page.
  tell(id, words) {
    const back = () => this.showAlpaca(id);
    this.panel.show({
      alpaca: this.card(id, { words, notes: [breedingText(breedingStatus(this.state, id), mayBeExpecting(this.state, id))] }),
      buttons: [{ label: 'All right', onPick: back }],
      onCancel: back,
    });
  }

  // --- Names -----------------------------------------------------------------------------

  // Ask what one is to be called. `then` is where to go afterwards; `text` what is in the
  // field at first.
  askName(id, then, text = this.look(id).name) {
    const look = this.look(id);
    const name = { text, max: MAX_NAME };
    this.panel.show({
      alpaca: this.card(id, { words: `What will you call ${them(look)}?` }),
      name,
      buttons: [
        {
          label: 'Done',
          onPick: () => {
            const chosen = name.text.trim().replace(/ +/g, ' ');
            if (chosen && chosen !== look.name) {
              rename(this.state, id, chosen);
              this.onChange();
            }
            then();
          },
        },
        {
          label: 'Another name',
          onPick: () => this.askName(id, then, suggestName(this.state.genetics.world, id)),
        },
        { label: 'Back', onPick: then },
      ],
      onCancel: then,
    });
  }

  // --- In the morning --------------------------------------------------------------------

  // Tell the first thing the night has brought, and then the next.
  tellNews() {
    const { news } = this.state.herd;
    const [item] = news;
    if (!item) return;
    const next = () => {
      news.shift();
      this.tellNews();
    };
    const tellers = {
      born: () => this.tellBirth(item, next),
      died: () => this.tellDeath(item, next),
      miscarried: () => this.say(`${this.look(item.id).name} has lost her cria.`, 'She needs some rest now.', next),
      deaf: () => this.tellDeaf(item, next),
      hungry: () => this.say('The herd went hungry last night.', 'No grass in Winter or in the rain: fill their trough!', next),
    };
    (tellers[item.kind] || next)();
  }

  // Something to know, without a picture.
  say(title, note, next) {
    this.panel.show({
      title, note, wide: true, buttons: [{ label: 'All right', onPick: next }], onCancel: next, stay: true,
    });
  }

  tellBirth({ id }, next) {
    const look = this.look(id);
    const mother = this.look(look.parents.damId).name;
    this.panel.show({
      alpaca: this.card(id, { words: `${mother} had her cria last night. It's a ${look.sex === 'F' ? 'girl' : 'boy'}!` }),
      buttons: [
        { label: `Call ${them(look)} ${look.name}`, onPick: next },
        { label: 'Another name', onPick: () => this.askName(id, next) },
      ],
      onCancel: next,
      stay: true,
    });
  }

  tellDeath({ id, cause, isNewborn }, next) {
    const look = this.look(id);
    const title = isNewborn
      ? `${this.look(look.parents.damId).name}'s cria did not live through the night.`
      : `${look.name} died last night.`;
    this.say(title, CAUSES[cause] || '', next);
  }

  tellDeaf({ id }, next) {
    const look = this.look(id);
    this.panel.show({
      alpaca: this.card(id, { words: `${look.name} doesn't look up when you call: ${they(look)} is deaf.` }),
      buttons: [{ label: 'All right', onPick: next }],
      onCancel: next,
      stay: true,
    });
  }
}
