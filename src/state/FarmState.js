// What the farm remembers and the rules it follows: which tiles are tilled, which are wet,
// what grows where, and how much of each crop has been picked. Like TimeState it knows
// nothing about drawing, and its `plots` and `picked` are plain data that a save file will
// be able to store. The numbers are FARM and CROPS in config.js.
//
// A plot is { wet, bareNights, crop }, and its crop (or null) is
// { id, phase, nights, dryNights, dead }: `nights` is how many more wet nights this phase
// takes, and `dead` is null, or what killed it: 'thirst' or 'season'.

import { CROPS, FARM } from '../config.js';

const keyOf = (col, row) => `${col},${row}`;

export const isRipe = (crop) => crop.phase === CROPS[crop.id].phases.length;

// Growing nights left until a crop is ripe.
export function nightsToRipe(crop) {
  return CROPS[crop.id].phases.slice(crop.phase + 1).reduce((sum, n) => sum + n, crop.nights);
}

export default class FarmState {
  // `time` is the game's TimeState: the farm reads the season and the weather from it.
  constructor(time) {
    this.time = time;
    this.plots = {}; // 'col,row' -> plot
    this.picked = {}; // crop id -> how many picked
  }

  plotAt(col, row) { return this.plots[keyOf(col, row)] || null; }

  // Run `fn(plot, col, row)` for every tilled tile.
  eachPlot(fn) {
    Object.entries(this.plots).forEach(([key, plot]) => fn(plot, ...key.split(',').map(Number)));
  }

  // The crops that can be planted today.
  get seedsInSeason() {
    const { season } = this.time.date;
    return Object.keys(CROPS).filter((id) => CROPS[id].seasons.includes(season));
  }

  // What using `item` ({ tool: 'hoe' | 'watering_can' } or { seeds: cropId }) on a tile
  // would do, or null for nothing. A ripe crop is picked and a dead one cleared whatever
  // is in hand. `tillable` says whether the tile, if it isn't tilled, could be.
  actionFor(item, col, row, tillable) {
    const plot = this.plotAt(col, row);
    if (!plot) return item.tool === 'hoe' && tillable ? 'till' : null;
    if (plot.crop && plot.crop.dead) return 'clear';
    if (plot.crop && isRipe(plot.crop)) return 'pick';
    if (item.tool === 'watering_can' && !plot.wet) return 'water';
    if (item.seeds && !plot.crop && this.seedsInSeason.includes(item.seeds)) return 'plant';
    return null;
  }

  // Do it. Returns the action that was done, or null.
  use(item, col, row, tillable) {
    const action = this.actionFor(item, col, row, tillable);
    const plot = this.plotAt(col, row);
    if (action === 'till') {
      this.plots[keyOf(col, row)] = { wet: this.time.weather === 'rainy', bareNights: 0, crop: null };
    } else if (action === 'water') {
      plot.wet = true;
    } else if (action === 'plant') {
      const id = item.seeds;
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

  // The night that has just passed. Called once the new day has begun, so the soil still
  // holds yesterday's water while the season and the weather are already today's.
  newDay() {
    const { time } = this;
    this.eachPlot((plot, col, row) => {
      const wasWet = plot.wet;
      plot.wet = time.weather === 'rainy';

      if (!plot.crop) {
        plot.bareNights = wasWet ? 0 : plot.bareNights + 1;
        if (plot.bareNights >= FARM.bareNightsToGrass) delete this.plots[keyOf(col, row)];
      } else if (!plot.crop.dead) {
        this.passNight(plot.crop, wasWet);
      }
    });
  }

  passNight(crop, wasWet) {
    const { seasons, phases } = CROPS[crop.id];
    crop.dryNights = wasWet ? 0 : crop.dryNights + 1;
    if (!seasons.includes(this.time.date.season)) {
      crop.dead = 'season';
    } else if (crop.dryNights >= FARM.dryNightsToDie) {
      crop.dead = 'thirst';
    } else if (wasWet && !isRipe(crop)) {
      crop.nights -= 1;
      if (crop.nights === 0) {
        crop.phase += 1;
        crop.nights = phases[crop.phase] || 0; // ripe crops have no nights left to wait
      }
    }
  }
}
