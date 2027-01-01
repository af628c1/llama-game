// Who the rancher is, where they are and what they are holding. During play it is the world
// scene on screen that knows where they are, so `place` is only filled in at the moment of
// saving (by that scene's savePlace()), and read once after loading, to start the right
// scene with the rancher where they were.

import Section from './Section.js';

export default class PlayerState extends Section {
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
    };
  }

  load(data) {
    super.load(data);
    const { look, place } = this;
    if (look !== null && typeof look !== 'string') throw new Error("'look' is not a rancher");
    if (place === null) return;
    const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    if (!isObject(place) || typeof place.scene !== 'string' || !isObject(place.data)
      || !isObject(place.rancher)) {
      throw new Error("'place' is not a place");
    }
  }
}
