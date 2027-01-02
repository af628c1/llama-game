// What the town remembers: what its people have asked for on the notice board, and when the mayor
// last had a present for the rancher. What happens with it is in notices.js and festivals.js.

import Section, { isCount } from './Section.js';

const isNotice = (notice) => notice !== null && typeof notice === 'object'
  && typeof notice.from === 'string' && typeof notice.crop === 'string'
  && [notice.count, notice.coins, notice.due].every(isCount);

export default class TownState extends Section {
  static fields() {
    return {
      // What is on the board: { from, crop, count, coins, due }. Somebody (their id in
      // world/people.js) wants so many of a crop, pays so many coins, and the last day for it.
      notices: [],
      asked: 0, // how many there have been so far
      nextOn: 0, // the day from which there may be another

      presents: {}, // festival id -> the day on which the rancher last got one for it
    };
  }

  load(data) {
    super.load(data);
    if (!this.notices.every(isNotice) || !isCount(this.asked) || !isCount(this.nextOn)
      || !Object.values(this.presents).every(isCount)) {
      throw new Error('the town makes no sense');
    }
  }
}
