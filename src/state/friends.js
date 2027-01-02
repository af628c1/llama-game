// Making friends in the town, and what friends are good for, as changes to the game state. The
// numbers are FRIENDS in config.js.

import { FRIENDS } from '../config.js';

// What `keeper` asks of the rancher for something that costs so many coins, and what they pay
// them for something that is worth so many. Friends ask less and pay more, by a coin at least.
export function asks({ people }, keeper, coins) {
  return people.isFriend(keeper) ? Math.floor((coins * (100 - FRIENDS.percent)) / 100) : coins;
}

export function pays({ people }, keeper, coins) {
  return people.isFriend(keeper) ? Math.ceil((coins * (100 + FRIENDS.percent)) / 100) : coins;
}

const isBirthday = ({ time }, id) => time.eventsToday.some(({ villagerId }) => villagerId === id);

// Is there a bouquet to give them, and would it make a difference? One a day does.
export function canGiveBouquet({ bag, people, time }, id) {
  return bag.bouquets > 0 && !people.isFriend(id) && people.gifts[id] !== time.absoluteDay;
}

// Give them one. Returns what it is to them: 'birthday' (which makes a friend at once), 'friend'
// if it is the one that does, or 'thanks'; or null if it can't be given.
export function giveBouquet(state, id) {
  if (!canGiveBouquet(state, id)) return null;
  const { bag, people, time } = state;
  bag.bouquets -= 1;
  people.gifts[id] = time.absoluteDay;
  people.hearts[id] = isBirthday(state, id) ? FRIENDS.hearts : people.heartsOf(id) + 1;
  if (isBirthday(state, id)) return 'birthday';
  return people.isFriend(id) ? 'friend' : 'thanks';
}
