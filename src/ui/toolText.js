// What the tools are called and what they do, by how good they are (TOOL_LEVELS in config.js):
// for the tool tray and the smithy.

import { TOOL_LEVELS } from '../config.js';

const NAMES = { hoe: 'Hoe', watering_can: 'Watering can', shears: 'Shears' };

export function toolName(tool, level) {
  const { name } = TOOL_LEVELS[level];
  return name ? `${name} ${NAMES[tool].toLowerCase()}` : NAMES[tool];
}

export function toolUse(tool, level) {
  const { abreast, rows } = TOOL_LEVELS[level];
  const tiles = abreast * rows;
  const isBest = level === TOOL_LEVELS.length - 1;
  if (tool === 'hoe') return tiles > 1 ? `turns ${tiles} tiles into soil at once` : 'turns grass into soil';
  if (tool === 'watering_can') return tiles > 1 ? `waters ${tiles} tiles at once` : 'every crop, every day';
  if (level === 0) return 'for an alpaca with a full fleece';
  return isBest ? 'the most wool from every alpaca' : 'more wool from every alpaca';
}
