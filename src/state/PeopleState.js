// What has passed between the rancher and the people of the town (world/people.js). For now
// that is only whether they have met.

import Section from './Section.js';

export default class PeopleState extends Section {
  static fields() {
    return {
      met: {}, // person id -> true, once the rancher has talked to them
    };
  }

  hasMet(id) { return this.met[id] === true; }

  meet(id) { this.met[id] = true; }
}
