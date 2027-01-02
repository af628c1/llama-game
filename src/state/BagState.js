// What the rancher carries: coins, seeds to plant, bouquets to give, and how good their tools
// are. It is the `bag` section of the game state (GameState.js), so it is saved and loaded with
// the game. (What has been picked is the farm's: FarmState.picked.) Buying and selling are in
// trade.js, and what better tools do in tools.js.

import { START, TOOL_LEVELS } from '../config.js';
import Section, { isCount } from './Section.js';

export default class BagState extends Section {
  static fields() {
    return {
      coins: START.coins,
      seeds: { ...START.seeds }, // crop id -> how many
      bouquets: 0,
      tools: {}, // tool -> which of TOOL_LEVELS it has been brought to, if any
    };
  }

  seedsOf(id) { return this.seeds[id] || 0; }

  addSeeds(id, count) { this.seeds[id] = this.seedsOf(id) + count; }

  // One seed goes into the ground.
  useSeed(id) { this.seeds[id] = Math.max(0, this.seedsOf(id) - 1); }

  levelOf(tool) { return Math.min(this.tools[tool] || 0, TOOL_LEVELS.length - 1); }

  load(data) {
    super.load(data);
    if (!isCount(this.coins) || !isCount(this.bouquets)
      || !Object.values(this.seeds).every(isCount) || !Object.values(this.tools).every(isCount)) {
      throw new Error('what is in the bag makes no sense');
    }
  }
}
