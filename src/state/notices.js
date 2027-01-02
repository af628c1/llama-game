// What the people of the town ask for on the notice board, as changes to the game state: some of
// a crop that is in season, by a day, for more than it would bring in a shop. What is up is in
// the `town` section (TownState.js), and the numbers are NOTICES in config.js.

import { CROPS, NOTICES } from '../config.js';
import { PEOPLE } from '../world/people.js';
import { nightsToGrow, seedsInSeason } from './FarmState.js';
import { seededRandom } from './TimeState.js';
import { dealerOf, ripensInTime } from './trade.js';

// One that isn't up yet, or null if nothing would be ripe in time any more. The game's own seed
// and how many there have been decide what it is.
function newNotice({ time, town }) {
  const roll = (nth) => seededRandom(time.seed + town.asked * 16 + nth);
  const oneOf = (list, nth) => list[Math.floor(roll(nth) * list.length)];
  const between = ([min, max], nth) => min + Math.floor(roll(nth) * (max - min + 1));
  const isNew = (what, id) => town.notices.every((notice) => notice[what] !== id);

  const crop = oneOf(seedsInSeason(time).filter((id) => ripensInTime(id, time) && isNew('crop', id)), 0);
  if (!crop) return null;
  const from = oneOf(Object.keys(PEOPLE).filter((id) => id !== dealerOf(crop) && isNew('from', id)), 1);
  const count = between(NOTICES.count, 2);
  return {
    from,
    crop,
    count,
    coins: Math.round((count * CROPS[crop].price * NOTICES.pays) / NOTICES.step) * NOTICES.step,
    due: time.absoluteDay + nightsToGrow(crop) + between(NOTICES.spareDays, 3),
  };
}

// Take down what it is too late for, and put up another if it is time for one. Doing it again on
// the same day changes nothing.
export function tidyNotices(state) {
  const { time, town } = state;
  const today = time.absoluteDay;
  town.notices = town.notices
    .filter(({ from, crop, due }) => due >= today && Object.hasOwn(CROPS, crop) && Object.hasOwn(PEOPLE, from));
  if (town.notices.length >= NOTICES.atOnce || today < town.nextOn) return;
  const notice = newNotice(state);
  if (!notice) return;
  town.notices.push(notice);
  town.asked += 1;
  town.nextOn = today + NOTICES.everyDays;
}

// What is up today, the oldest first.
export function noticesOf(state) {
  tidyNotices(state);
  return state.town.notices;
}

// How many of what one asks for the rancher has.
export const haveFor = ({ farm }, { crop }) => farm.picked[crop] || 0;
export const canHandIn = (state, notice) => haveFor(state, notice) >= notice.count;

// Hand it in. Returns the coins paid for it: 0 if there isn't enough. Another isn't put up before
// tomorrow.
export function handIn(state, notice) {
  const { bag, farm, time, town } = state;
  if (!town.notices.includes(notice) || !canHandIn(state, notice)) return 0;
  farm.picked[notice.crop] -= notice.count;
  bag.coins += notice.coins;
  town.notices = town.notices.filter((other) => other !== notice);
  town.nextOn = Math.max(town.nextOn, time.absoluteDay + 1);
  return notice.coins;
}
