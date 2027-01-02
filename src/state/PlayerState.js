// Who the rancher is, where they are, what they are holding and wearing, and what they have
// had to eat. During play it is the world scene on screen that knows where they are, so `place`
// is only filled in at the moment of saving (by that scene's savePlace()), and read once after
// loading, to start the right scene with the rancher where they were.

import Section, { isCount, isObject } from './Section.js';

export default class PlayerState extends Section {
  static version = 2;
  static migrations = {
    // The ranch was laid out anew: whoever was out there is at its front door now, where it puts a
    // rancher who doesn't say where they are.
    1: (data) => (isObject(data.place) && data.place.scene === 'Ranch'
      ? { ...data, place: { ...data.place, rancher: {} } } : data),
  };

  static fields() {
    return {
      // Which of the ranchers in assets/ranchers.json the player is, by id. null if they
      // haven't chosen: a save from before there was a choice. They are asked when it is
      // loaded (ui/GameMenu.js).
      look: null,

      // null in a new game (the rancher starts at the ranch's spawn tile). Otherwise:
      //   scene    the key of the world scene to start
      //   data     what to start it with (for a room: { id })
      //   name     what the menu calls the place
      //   rancher  the rancher there, as Player.save() gave it
      place: null,

      // What is in the rancher's hands, one of the tool tray's items (ui/ToolTray.js):
      // { tool: 'hoe' }, { tool: 'watering_can' } or { seeds: <crop id> }.
      held: { tool: 'hoe' },

      // The ponchos they have bought (ids of PONCHOS), and the one they have on: null for their
      // own clothes. See ponchos.js.
      ponchos: [],
      poncho: null,

      // The last thing they had at the inn: null, or { id, day, crops }, with the day they had it
      // and how many crops they have picked since. See meals.js.
      meal: null,
    };
  }

  load(data) {
    super.load(data);
    const { look, place, poncho, ponchos, meal } = this;
    if (look !== null && typeof look !== 'string') throw new Error("'look' is not a rancher");
    if ((poncho !== null && typeof poncho !== 'string') || !ponchos.every((id) => typeof id === 'string')) {
      throw new Error('the ponchos make no sense');
    }
    if (meal !== null && !(isObject(meal) && typeof meal.id === 'string' && isCount(meal.day) && isCount(meal.crops))) {
      throw new Error("'meal' is not a meal");
    }
    if (place === null) return;
    if (!isObject(place) || typeof place.scene !== 'string' || !isObject(place.data)
      || !isObject(place.rancher)) {
      throw new Error("'place' is not a place");
    }
  }
}
