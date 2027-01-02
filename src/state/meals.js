// Eating at the inn, as changes to the game state: one meal a day, and the good it does until the
// rancher goes to bed. The meals are MEALS in config.js.

import { MEALS } from '../config.js';
import { asks } from './friends.js';

const INNKEEPER = 'pilar';

// What the rancher has had today: an id of MEALS, or null.
export function mealToday({ player: { meal }, time }) {
  return meal && meal.day === time.absoluteDay && Object.hasOwn(MEALS, meal.id) ? meal.id : null;
}

const goodOf = (state) => MEALS[mealToday(state)] || {};

export const mealCost = (state, id) => asks(state, INNKEEPER, MEALS[id].price);
export const canEat = (state, id) => mealToday(state) === null && state.bag.coins >= mealCost(state, id);

// Have one. Returns whether they did.
export function eat(state, id) {
  if (!canEat(state, id)) return false;
  state.bag.coins -= mealCost(state, id);
  state.player.meal = { id, day: state.time.absoluteDay, crops: 0 };
  return true;
}

// How many times as fast they walk, and how many times as much the alpacas like their petting.
export const paceToday = (state) => goodOf(state).pace || 1;
export const pettingToday = (state) => goodOf(state).petting || 1;

// They have just picked a crop. Returns whether the meal has brought them one more of it.
export function pickedOneMore(state, cropId) {
  const { everyCrops } = goodOf(state);
  if (!everyCrops) return false;
  const { player: { meal }, farm: { picked } } = state;
  meal.crops += 1;
  if (meal.crops % everyCrops !== 0) return false;
  picked[cropId] += 1;
  return true;
}
