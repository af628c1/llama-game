// Small bits of text about days to come.

import { dateOf } from '../state/TimeState.js';
import { days } from './cropText.js';

// 'today', 'tomorrow' or 'in 5 days'.
export function whenText(inDays) {
  if (inDays === 0) return 'today';
  return inDays === 1 ? 'tomorrow' : `in ${days(inDays)}`;
}

// 'Fall 23', for a day counted from the first one of the game.
export function dayText(absoluteDay) {
  const { season, day } = dateOf(absoluteDay);
  return `${season} ${day}`;
}
