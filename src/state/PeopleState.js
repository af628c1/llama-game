// What has passed between the rancher and the people of the town (world/people.js): whether they
// have met, and how good friends they are. What makes friends, and what friends are good for, is
// in friends.js.

import { FRIENDS } from '../config.js';
import Section, { isCount } from './Section.js';

export default class PeopleState extends Section {
  static fields() {
    return {
      met: {}, // person id -> true, once the rancher has talked to them
      hearts: {}, // person id -> how many, up to FRIENDS.hearts
      gifts: {}, // person id -> the day on which they were last given something
    };
  }

  hasMet(id) { return this.met[id] === true; }

  meet(id) { this.met[id] = true; }

  heartsOf(id) { return Math.min(this.hearts[id] || 0, FRIENDS.hearts); }

  isFriend(id) { return this.heartsOf(id) === FRIENDS.hearts; }

  load(data) {
    super.load(data);
    if (![...Object.values(this.hearts), ...Object.values(this.gifts)].every(isCount)) {
      throw new Error('the hearts or the gifts make no sense');
    }
  }
}
