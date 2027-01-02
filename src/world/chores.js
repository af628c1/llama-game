// What there is to do for the alpacas in their shed, by the `interact.action` of the room's
// spec (assets/shed_interior.json): fetch hay, put it in the trough, fill the basin, and
// clear the dung. What each of them comes to is state/alpacas.js's business.
//
//   isDue(room)   is there something to do here now? Then it comes before petting whoever
//                 is standing next to it
//   use(room)     do it, or say why not
//   tag(room)     what it says over it when the rancher comes up
//
// `room` is the InteriorScene. It has the rancher carry the hay, for as long as they stay.

import { clearDung, fillBasin, fillTrough, inShed } from '../state/alpacas.js';

const isFull = ({ state }, thing) => inShed(state, thing) === 'full';

export const CHORES = {
  take_hay: {
    isDue: (room) => !room.hasHay && room.state.herd.hay > 0 && !isFull(room, 'feed_trough'),
    use(room) {
      if (room.hasHay) room.say('Put this in the trough first');
      else if (room.state.herd.hay === 0) room.say('No hay left: Rosa sells it');
      else if (isFull(room, 'feed_trough')) room.say('There is hay in the trough');
      else room.carryHay(true);
    },
    tag: ({ hasHay, state: { herd: { hay } } }) => {
      const left = hasHay ? hay - 1 : hay;
      if (left === 0) return 'No hay left';
      return `Hay · ${left} ${left === 1 ? 'bale' : 'bales'}`;
    },
  },

  fill_feeder: {
    isDue: (room) => room.hasHay && !isFull(room, 'feed_trough'),
    use(room) {
      if (isFull(room, 'feed_trough')) {
        room.say('There is hay in the trough');
      } else if (!room.hasHay) {
        room.say('Bring some hay');
      } else if (fillTrough(room.state)) {
        room.carryHay(false);
        room.showObjects();
        room.herd.comeToEat();
      }
    },
    tag: (room) => (isFull(room, 'feed_trough') ? 'Trough · full' : 'Trough · empty'),
  },

  fill_water: {
    isDue: (room) => !isFull(room, 'water_basin'),
    use(room) {
      if (!fillBasin(room.state)) {
        room.say('There is water enough');
        return;
      }
      room.showObjects();
      room.herd.comeToDrink();
    },
    tag: (room) => (isFull(room, 'water_basin') ? 'Water · full' : 'Water · empty'),
  },

  clear_dung: {
    isDue: ({ state }) => inShed(state, 'dung_pile') !== '0',
    use(room) {
      if (clearDung(room.state)) room.showObjects();
    },
    tag: ({ state }) => (inShed(state, 'dung_pile') === '0' ? null : 'Dung · clear it away'),
  },
};
