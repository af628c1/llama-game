// The blacksmith's page of the ShopMenu (`menu`): the next level of every tool.

import { TOOLS, canUpgrade, nextLevel, upgrade, upgradeCost } from '../../state/tools.js';
import { toolName, toolUse } from '../toolText.js';

// `row` is the one to start on.
export function showTools(menu, said, row = 0) {
  const { state, trade } = menu;
  const buttons = TOOLS.map((tool, i) => {
    const hasNext = nextLevel(state, tool) !== undefined;
    const level = state.bag.levelOf(tool) + (hasNext ? 1 : 0);
    return {
      goods: {
        item: { tool, level },
        name: toolName(tool, level),
        about: hasNext ? toolUse(tool, level) : 'as good as it gets',
        price: hasNext ? upgradeCost(state, tool) : undefined,
      },
      disabled: !canUpgrade(state, tool),
      onPick: () => {
        upgrade(state, tool);
        showTools(menu, { words: trade.upgraded(toolName(tool, level)), mood: 'happy' }, i);
      },
    };
  });

  let words = trade.tools;
  if (TOOLS.every((tool) => !nextLevel(state, tool))) words = trade.best;
  else if (buttons.every(({ disabled }) => disabled)) words = trade.noCoins;
  menu.showList(said || { words }, {
    focus: buttons[row].disabled && said ? buttons.length : row, // after the last one it can pay for: Back
    buttons,
  });
}
