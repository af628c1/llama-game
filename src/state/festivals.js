// The town's calendar: what is coming up, and what the mayor has for the rancher on a festival
// day. The festivals and birthdays are the HUD pack's (time.events), the presents are PRESENTS in
// config.js.

import { PRESENTS } from '../config.js';
import { DAYS_PER_YEAR } from './TimeState.js';
import { giveSeeds } from './trade.js';

// The next festivals and birthdays, today's first and `most` at the most: [{ event, inDays }].
export function comingUp({ time }, most) {
  const found = [];
  for (let inDays = 0; inDays < DAYS_PER_YEAR && found.length < most; inDays++) {
    time.eventsOn(time.absoluteDay + inDays).forEach((event) => found.push({ event, inDays }));
  }
  return found.slice(0, most);
}

// Take the present there is today. Returns { festival, seeds }: the festival's id and, if it was
// seeds, what giveSeeds() says of them; or null if there is none, or they have had it.
export function takePresent(state) {
  const { bag, herd, time, town } = state;
  const today = time.absoluteDay;
  const event = time.eventsToday.find(({ id }) => Object.hasOwn(PRESENTS, id) && town.presents[id] !== today);
  if (!event) return null;
  town.presents[event.id] = today;
  const { coins = 0, hay = 0, bouquets = 0, seeds = 0 } = PRESENTS[event.id];
  bag.coins += coins;
  bag.bouquets += bouquets;
  herd.hay += hay;
  return { festival: event.id, seeds: seeds > 0 ? giveSeeds(state, seeds) : null };
}
