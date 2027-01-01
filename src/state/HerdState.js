// How the player's alpacas are kept: each one's mood and how far its fleece has grown, how
// well fed they are, the hay in the shed, and the fleeces that are still to be sold. It is the
// `herd` section of the game state (GameState.js), so it is saved and loaded with the game.
//
// What the animals themselves are like, who their parents are and who is expecting, is the
// genetics' (GeneticsState.js), and whether the shed's trough and basin are full is the
// world's (WorldState.js). What can be done with the herd, and what a night does to it,
// takes all of them, and is in alpacas.js.

import { HERD } from '../config.js';
import Section, { isCount } from './Section.js';

const isBetween = (n, min, max) => typeof n === 'number' && n >= min && n <= max;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export default class HerdState extends Section {
  static fields() {
    return {
      // alpaca id -> { mood, pettedOn, nights }: 0 to 100, the day it was last petted (or
      // null), and how many nights its fleece has been growing.
      care: {},
      fed: 0, // how well fed they have been lately: -1 (starving) to 1
      hay: HERD.startHay, // bales in the shed
      basinNights: 0, // how many nights the water has lasted since it was last filled
      wool: [], // the fleeces to sell: { from, colorKey, grade, kg, coins }
      news: [], // what the player is to hear of this morning: see passNight() in alpacas.js
    };
  }

  // How an animal is kept, or undefined if it isn't one of theirs: see welcome().
  careOf(id) { return Object.hasOwn(this.care, id) ? this.care[id] : undefined; }

  // These are the player's animals: begin to keep track of those that are new. The first ones
  // ever come with some wool on them.
  welcome(ids) {
    const isFirstHerd = Object.keys(this.care).length === 0;
    ids.filter((id) => !this.careOf(id)).forEach((id, i) => {
      const nights = isFirstHerd ? HERD.startFleeces[i % HERD.startFleeces.length] : 0;
      this.care[id] = { mood: HERD.startMood, pettedOn: null, nights };
    });
  }

  // For the genetics: how well fed an animal is, -1 to 1. Other people's are their own care.
  nutritionOf(id) { return this.careOf(id) ? this.fed : 0; }

  load(data) {
    super.load(data);
    Object.entries(this.care).forEach(([id, care]) => {
      const good = /^\d+$/.test(id) && isObject(care) && isBetween(care.mood, 0, 100) && isCount(care.nights)
        && (care.pettedOn === null || isCount(care.pettedOn));
      if (!good) throw new Error(`the care of alpaca ${id} makes no sense`);
    });
    const goodWool = ({ from, colorKey, grade, kg, coins }) => [from, colorKey, grade].every((s) => typeof s === 'string')
      && isBetween(kg, 0, 1000) && isCount(coins);
    if (!isBetween(this.fed, -1, 1) || !isCount(this.hay) || !isCount(this.basinNights)
      || !this.wool.every((fleece) => isObject(fleece) && goodWool(fleece))
      || !this.news.every((item) => isObject(item) && typeof item.kind === 'string')) {
      throw new Error('the herd makes no sense');
    }
  }
}
