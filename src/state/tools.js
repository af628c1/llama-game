// Better tools, as changes to the game state: what the blacksmith asks for the next level of one,
// and what it can do. The numbers are TOOL_LEVELS in config.js.

import { TOOL_LEVELS } from '../config.js';
import { asks } from './friends.js';

export const TOOLS = ['hoe', 'watering_can', 'shears'];
const SMITH = 'mateo';

// How good a tool is now, and how good it can be made next (undefined if that is all).
export const toolLevel = ({ bag }, tool) => TOOL_LEVELS[bag.levelOf(tool)];
export const nextLevel = ({ bag }, tool) => TOOL_LEVELS[bag.levelOf(tool) + 1];

export const upgradeCost = (state, tool) => asks(state, SMITH, nextLevel(state, tool).cost);

export const canUpgrade = (state, tool) => nextLevel(state, tool) !== undefined
  && state.bag.coins >= upgradeCost(state, tool);

// Have a tool made better. Returns whether it was.
export function upgrade(state, tool) {
  if (!canUpgrade(state, tool)) return false;
  const { bag } = state;
  bag.coins -= upgradeCost(state, tool);
  bag.tools[tool] = bag.levelOf(tool) + 1;
  return true;
}

// The tiles that a tool of a level works in one go, as [col, row]: the one it is aimed at first,
// those next to it, and the same in the rows behind. `ahead` is the way the rancher is working,
// as a step: [0, -1] for up.
export function tilesWorked({ abreast, rows }, [col, row], [dc, dr]) {
  const sides = [0, -1, 1].slice(0, abreast);
  return Array.from({ length: rows }, (_, far) => sides.map((side) => [
    col + dc * far + Math.abs(dr) * side,
    row + dr * far + Math.abs(dc) * side,
  ])).flat();
}
