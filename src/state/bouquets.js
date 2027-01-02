// Bouquets, as changes to the game state: tied from the rancher's own flowers, or bought from the
// florist. (Giving them away is in friends.js, and flowers by the piece in trade.js.) The numbers
// are BOUQUET in config.js.

import { BOUQUET, CROPS } from '../config.js';
import { asks } from './friends.js';
import { cropsToSell } from './trade.js';

const FLORIST = 'marisol';

// The flowers that the rancher has picked.
export const flowersPicked = (state) => cropsToSell(state, FLORIST).reduce((sum, { count }) => sum + count, 0);

export const canTie = (state) => flowersPicked(state) >= BOUQUET.flowers;

// Tie one, out of those there are most of, and of the cheapest among them. Returns whether there
// were enough.
export function tieBouquet(state) {
  if (!canTie(state)) return false;
  for (let i = 0; i < BOUQUET.flowers; i++) {
    const [{ id }] = cropsToSell(state, FLORIST)
      .sort((a, b) => b.count - a.count || CROPS[a.id].price - CROPS[b.id].price);
    state.farm.picked[id] -= 1;
  }
  state.bag.bouquets += 1;
  return true;
}

export const bouquetCost = (state) => asks(state, FLORIST, BOUQUET.price);
export const canBuyBouquet = (state) => state.bag.coins >= bouquetCost(state);

export function buyBouquet(state) {
  if (!canBuyBouquet(state)) return false;
  state.bag.coins -= bouquetCost(state);
  state.bag.bouquets += 1;
  return true;
}
