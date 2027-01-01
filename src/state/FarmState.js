// What the farm remembers and the rules it follows: which tiles are tilled, which are wet,
// what grows where, and how much of what was picked is still to be sold. It is the `farm`
// section of the game state (GameState.js), so it is saved and loaded with the game, and it
// knows nothing about drawing. The numbers are FARM and CROPS in config.js.
//
// A plot is { wet, bareNights, crop }, and its crop (or null) is
// { id, phase, nights, dryNights, dead }: `nights` is how many more wet nights this phase
// takes, and `dead` is null, or what killed it: 'thirst' or 'season'.
//
// The season and the weather are the clock's to know, so what depends on them is handed
// the game's TimeState as `time`. Planting uses up a seed, so it is handed the BagState too.

import { CROPS, FARM } from '../config.js';
import Section, { isCount } from './Section.js';

const DEATHS = ['thirst', 'season'];

const keyOf = (col, row) => `${col},${row}`;

export const isRipe = (crop) => crop.phase === CROPS[crop.id].phases.length;

// Growing nights from planting a crop until it is ripe.
export const nightsToGrow = (id) => CROPS[id].phases.reduce((sum, n) => sum + n, 0);

// Growing nights left until a crop is ripe.
export function nightsToRipe(crop) {
  return CROPS[crop.id].phases.slice(crop.phase + 1).reduce((sum, n) => sum + n, crop.nights);
}

// The crops that grow at this time of year.
export function seedsInSeason(time) {
  return Object.keys(CROPS).filter((id) => CROPS[id].seasons.includes(time.date.season));
}

export default class FarmState extends Section {
  static fields() {
    return {
      plots: {}, // 'col,row' -> plot
      picked: {}, // crop id -> how many picked and not yet sold
    };
  }

  plotAt(col, row) { return this.plots[keyOf(col, row)] || null; }

  // Run `fn(plot, col, row)` for every tilled tile.
  eachPlot(fn) {
    Object.entries(this.plots).forEach(([key, plot]) => fn(plot, ...key.split(',').map(Number)));
  }

  // Is anything alive out there?
  get isGrowing() { return Object.values(this.plots).some(({ crop }) => crop && !crop.dead); }

  // What using `item` ({ tool: 'hoe' | 'watering_can' } or { seeds: cropId }) on a tile
  // would do, or null for nothing. A ripe crop is picked and a dead one cleared whatever
  // is in hand. `tillable` says whether the tile, if it isn't tilled, could be.
  actionFor(item, col, row, { time, bag, tillable }) {
    const plot = this.plotAt(col, row);
    if (!plot) return item.tool === 'hoe' && tillable ? 'till' : null;
    if (plot.crop && plot.crop.dead) return 'clear';
    if (plot.crop && isRipe(plot.crop)) return 'pick';
    if (item.tool === 'watering_can' && !plot.wet) return 'water';
    if (item.seeds && !plot.crop && seedsInSeason(time).includes(item.seeds)
      && bag.seedsOf(item.seeds) > 0) return 'plant';
    return null;
  }

  // Do it. Returns the action that was done, or null.
  use(item, col, row, { time, bag, tillable }) {
    const action = this.actionFor(item, col, row, { time, bag, tillable });
    const plot = this.plotAt(col, row);
    if (action === 'till') {
      this.plots[keyOf(col, row)] = { wet: time.weather === 'rainy', bareNights: 0, crop: null };
    } else if (action === 'water') {
      plot.wet = true;
    } else if (action === 'plant') {
      const id = item.seeds;
      bag.useSeed(id);
      plot.crop = { id, phase: 0, nights: CROPS[id].phases[0], dryNights: 0, dead: null };
    } else if (action === 'clear') {
      this.empty(plot);
    } else if (action === 'pick') {
      const { crop } = plot;
      const { phases, regrow } = CROPS[crop.id];
      this.picked[crop.id] = (this.picked[crop.id] || 0) + 1;
      if (regrow) {
        crop.phase = phases.length - 1;
        crop.nights = regrow;
      } else {
        this.empty(plot);
      }
    }
    return action;
  }

  empty(plot) {
    plot.crop = null;
    plot.bareNights = 0;
  }

  // The night that has just passed (called by GameState.nextDay()). `time` is already on
  // the new day, while the soil still holds yesterday's water.
  newDay(time) {
    this.eachPlot((plot, col, row) => {
      const wasWet = plot.wet;
      plot.wet = time.weather === 'rainy';

      if (!plot.crop) {
        plot.bareNights = wasWet ? 0 : plot.bareNights + 1;
        if (plot.bareNights >= FARM.bareNightsToGrass) delete this.plots[keyOf(col, row)];
      } else if (!plot.crop.dead) {
        this.passNight(plot.crop, wasWet, time.date.season);
      }
    });
  }

  passNight(crop, wasWet, season) {
    const { seasons, phases } = CROPS[crop.id];
    crop.dryNights = wasWet ? 0 : crop.dryNights + 1;
    if (!seasons.includes(season)) {
      crop.dead = 'season';
    } else if (crop.dryNights >= FARM.dryNightsToDie) {
      crop.dead = 'thirst';
    } else if (wasWet && !isRipe(crop)) {
      crop.nights -= 1;
      if (crop.nights <= 0) {
        crop.phase += 1;
        crop.nights = phases[crop.phase] || 0; // ripe crops have no nights left to wait
      }
    }
  }

  // Forget the soil on tiles for which `canStay(col, row)` is false.
  keepOnly(canStay) {
    this.eachPlot((plot, col, row) => {
      if (!canStay(col, row)) delete this.plots[keyOf(col, row)];
    });
  }

  // Take a saved farm over. CROPS may have changed since the save was made: a crop that is
  // no longer in the game leaves its soil bare, and one that now has fewer phases is ripe.
  // Anything else out of order throws, which makes the save unloadable.
  load(data) {
    super.load(data);
    Object.entries(this.plots).forEach(([key, plot]) => {
      const { crop } = plot;
      const good = /^\d+,\d+$/.test(key) && typeof plot.wet === 'boolean' && isCount(plot.bareNights)
        && (crop === null || (typeof crop.id === 'string' && isCount(crop.phase) && isCount(crop.nights)
          && isCount(crop.dryNights) && (crop.dead === null || DEATHS.includes(crop.dead))));
      if (!good) throw new Error(`the soil at ${key} makes no sense`);

      if (crop && !Object.hasOwn(CROPS, crop.id)) this.empty(plot);
      else if (crop) crop.phase = Math.min(crop.phase, CROPS[crop.id].phases.length);
    });
    if (!Object.values(this.picked).every(isCount)) throw new Error('the picked crops make no sense');
  }
}
