// The florist's bouquets: a page of the ShopMenu (`menu`). Giving one away is on the first page
// of whoever is to get it.

import { BOUQUET } from '../../config.js';
import { bouquetCost, buyBouquet, canBuyBouquet, canTie, flowersPicked, tieBouquet } from '../../state/bouquets.js';

// `row` is the one to start on.
export function showBouquets(menu, said, row = 0) {
  const { state, trade } = menu;
  const { bouquets } = state.bag;
  const get = (way, i) => () => {
    way(state);
    showBouquets(menu, { words: trade.tied, mood: 'happy' }, i);
  };
  menu.showList(said || { words: trade.bouquets }, {
    focus: row,
    buttons: [
      {
        goods: {
          item: { bouquet: true },
          name: 'Tie a bouquet',
          about: `from ${BOUQUET.flowers} of your own flowers: you have ${flowersPicked(state)}`,
        },
        disabled: !canTie(state),
        onPick: get(tieBouquet, 0),
      },
      {
        goods: {
          item: { bouquet: true },
          name: 'Ready-made',
          about: 'from the garden behind the shop',
          price: bouquetCost(state),
        },
        disabled: !canBuyBouquet(state),
        onPick: get(buyBouquet, 1),
      },
    ],
    note: bouquets > 0 ? `You have ${bouquets} ${bouquets === 1 ? 'bouquet' : 'bouquets'} to give` : undefined,
  });
}
