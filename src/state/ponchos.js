// The weaver's ponchos, as changes to the game state: buying one, and putting it on. They are
// PONCHOS in config.js.

import { PONCHOS } from '../config.js';
import { asks } from './friends.js';

const WEAVER = 'jacinta';

export const hasPoncho = ({ player }, id) => player.ponchos.includes(id);
export const isWearing = ({ player }, id) => player.poncho === id;
export const ponchoCost = (state, id) => asks(state, WEAVER, PONCHOS[id].price);
export const canBuyPoncho = (state, id) => !hasPoncho(state, id) && state.bag.coins >= ponchoCost(state, id);

// Buy one and put it on. Returns whether it was bought.
export function buyPoncho(state, id) {
  if (!canBuyPoncho(state, id)) return false;
  state.bag.coins -= ponchoCost(state, id);
  state.player.ponchos.push(id);
  state.player.poncho = id;
  return true;
}

// Put on one that they have; or with null, their own clothes.
export function wear(state, id) {
  if (id === null || hasPoncho(state, id)) state.player.poncho = id;
}
