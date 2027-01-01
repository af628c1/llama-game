// Small bits of text about crops, shared by the tool tray and the shop.

import { CROPS } from '../config.js';
import { nightsToGrow } from '../state/FarmState.js';

export const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;

// 'ripe in 7 days', or 'ripe in 9 days, then every 3' for a crop that keeps growing back.
export function ripeIn(id) {
  const { regrow } = CROPS[id];
  return `ripe in ${days(nightsToGrow(id))}${regrow ? `, then every ${regrow}` : ''}`;
}
