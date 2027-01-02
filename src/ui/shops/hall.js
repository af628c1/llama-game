// The mayor's pages of the ShopMenu (`menu`): what is coming up in the town, and the notices on
// its board. The board can also be read without him.

import { CROPS } from '../../config.js';
import { PEOPLE, birthdayOf } from '../../world/people.js';
import { comingUp } from '../../state/festivals.js';
import { canHandIn, handIn, haveFor, noticesOf } from '../../state/notices.js';
import { dayText, whenText } from '../dayText.js';

const EVENTS = 5; // how many are on the page

// What the small line says when there is only the board.
const BOARD = {
  notices: 'Pick one to hand in what it asks for',
  noNotices: 'Nobody needs anything today',
  notYet: (missing, date) => `${missing} more to go, by ${date}`,
  handedIn: (name, coins) => `${name} thanks you: ${coins} coins`,
};

// `row` is the one to start on.
export function showEvents(menu, said, row = 0) {
  const { state, trade, keeper } = menu;
  const buttons = comingUp(state, EVENTS).map(({ event, inDays }, i) => {
    const person = birthdayOf(event);
    let words = trade.about[event.id];
    if (person) words = person === keeper ? trade.aboutMine : trade.aboutBirthday(PEOPLE[person].name);
    return {
      goods: {
        item: { event: event.type },
        name: event.label,
        about: `${dayText(state.time.absoluteDay + inDays)} · ${whenText(inDays)}`,
      },
      onPick: () => showEvents(menu, { words: words || event.label, mood: 'happy' }, i),
    };
  });
  menu.showList(said || { words: trade.events }, { focus: row, buttons, coins: undefined });
}

export function showNotices(menu, said, row = 0) {
  const { state, keeper } = menu;
  const words = keeper ? menu.trade : BOARD;
  const notices = noticesOf(state);
  const buttons = notices.map((notice, i) => {
    const { from, crop, count, coins, due } = notice;
    const { name } = PEOPLE[from];
    const have = haveFor(state, notice);
    return {
      goods: {
        item: { crop },
        name: `${CROPS[crop].name} ${Math.min(have, count)}/${count}`,
        about: `for ${from === keeper ? 'me' : name}, by ${dayText(due)}`,
        price: coins,
      },
      onPick: () => {
        if (!canHandIn(state, notice)) {
          showNotices(menu, { words: words.notYet(count - have, dayText(due)) }, i);
          return;
        }
        handIn(state, notice);
        showNotices(menu, { words: words.handedIn(name, coins), mood: 'happy' });
      },
    };
  });
  menu.showList(said || { words: notices.length > 0 ? words.notices : words.noNotices }, { focus: row, buttons });
}
