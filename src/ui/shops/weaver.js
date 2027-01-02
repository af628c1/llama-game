// The weaver's ponchos: pages of the ShopMenu (`menu`). One that the rancher doesn't have yet can
// be seen on them first; the others are put on and taken off here.

import { PONCHOS } from '../../config.js';
import { buyPoncho, canBuyPoncho, hasPoncho, isWearing, ponchoCost, wear } from '../../state/ponchos.js';

// `row` is the one to start on.
export function showPonchos(menu, said, row = 0) {
  const { state, trade } = menu;
  const buttons = Object.entries(PONCHOS).map(([id, { name, about }], i) => {
    const isOn = isWearing(state, id);
    if (!hasPoncho(state, id)) {
      return {
        goods: { item: { poncho: id }, name, about, price: ponchoCost(state, id) },
        onPick: () => tryOn(menu, id, i),
      };
    }
    return {
      goods: { item: { poncho: id }, name, about: isOn ? 'you have it on: take it off' : 'yours: put it on' },
      onPick: () => {
        wear(state, isOn ? null : id);
        showPonchos(menu, { words: isOn ? trade.takenOff : trade.putOn, mood: 'happy' }, i);
      },
    };
  });
  menu.showList(said || { words: trade.ponchos }, { focus: row, buttons });
}

// How it looks on the rancher, before they buy it.
function tryOn(menu, id, row) {
  const { panel, state, trade } = menu;
  const back = () => showPonchos(menu, { words: trade.ponchos }, row);
  panel.show({
    title: PONCHOS[id].name,
    buttons: [
      { tryOn: id, disabled: true },
      {
        label: `Buy it: ${ponchoCost(state, id)} coins`,
        disabled: !canBuyPoncho(state, id),
        onPick: () => {
          buyPoncho(state, id);
          showPonchos(menu, { words: trade.boughtPoncho, mood: 'happy' }, row);
        },
      },
      { label: 'Back', onPick: back },
    ],
    note: canBuyPoncho(state, id) ? undefined : `You have ${state.bag.coins} coins`,
    onCancel: back,
  });
}
