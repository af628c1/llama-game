// The innkeeper's pages of the ShopMenu (`menu`): something to eat, and what is new in town.

import { MEALS } from '../../config.js';
import { birthdayOf } from '../../world/people.js';
import { comingUp } from '../../state/festivals.js';
import { canEat, eat, mealCost, mealToday } from '../../state/meals.js';
import { whenText } from '../dayText.js';

export function showMeals(menu, said) {
  const { state, trade } = menu;
  const buttons = Object.entries(MEALS).map(([id, { name, about }]) => ({
    goods: { item: { meal: id }, name, about, price: mealCost(state, id), isLong: true },
    disabled: !canEat(state, id),
    onPick: () => {
      eat(state, id);
      showMeals(menu, { words: trade.eaten, mood: 'happy' });
    },
  }));

  let words = trade.meals;
  if (mealToday(state)) words = trade.full;
  else if (buttons.every(({ disabled }) => disabled)) words = trade.noCoins;
  menu.showList(said || { words }, { buttons });
}

// What she knows today: the weather to come and what is on next, and then something else every
// day.
function news({ state, trade, keeper }) {
  const { absoluteDay, tomorrowWeather } = state.time;
  const next = comingUp(state, 3).find(({ event }) => birthdayOf(event) !== keeper);
  const hints = trade.hints.map((_, i) => trade.hints[(absoluteDay + i) % trade.hints.length]);
  return [
    trade.weather[tomorrowWeather],
    ...(next ? [trade.event(next.event.label, whenText(next.inDays))] : []),
    ...hints,
  ];
}

// The `nth` thing she has to tell; after the last she starts over.
export function showGossip(menu, nth = 0) {
  const told = news(menu);
  const back = () => menu.back();
  menu.show({ words: told[nth % told.length] }, {
    buttons: [
      { label: 'And what else?', onPick: () => showGossip(menu, nth + 1) },
      { label: 'Back', onPick: back },
    ],
    onCancel: back,
  });
}
