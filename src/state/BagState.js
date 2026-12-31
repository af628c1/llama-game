// What the rancher carries: coins, and seeds to plant. It is the `bag` section of the game
// state (GameState.js), so it is saved and loaded with the game. (What has been picked is
// the farm's: FarmState.picked.) Buying and selling are in trade.js.

import { START } from '../config.js';
import Section, { isCount } from './Section.js';

export default class BagState extends Section {
  static fields() {
    return {
      coins: START.coins,
      seeds: { ...START.seeds }, // crop id -> how many
    };
  }

  seedsOf(id) { return this.seeds[id] || 0; }

  addSeeds(id, count) { this.seeds[id] = this.seedsOf(id) + count; }

  // One seed goes into the ground.
  useSeed(id) { this.seeds[id] = Math.max(0, this.seedsOf(id) - 1); }

  load(data) {
    super.load(data);
    if (!isCount(this.coins) || !Object.values(this.seeds).every(isCount)) {
      throw new Error('the coins or the seeds make no sense');
    }
  }
}
