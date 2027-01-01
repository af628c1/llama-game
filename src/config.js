// Central place for the numbers and colors that define how the game looks and feels.
// The layouts live in world/ranchMap.js and world/townMap.js; terrain + building art (and
// their sizes, collision and palette) come from the art described by assets/manifest.json
// and assets/town.json.

export const TILE = 32; // pixel size of one tile — matches the art pack's 32px grid

// The art pack's manifest. Its `file` paths are relative to the project root.
export const ASSET_MANIFEST = 'assets/manifest.json';

// Buildings are drawn larger than their PNGs so they are in proportion to the rancher.
// At 1.5 a building pixel is exactly 3 or 6 screen pixels when the camera zoom is 2x or
// 4x; at 3x zoom it alternates between 4 and 5, a slight unevenness in the finest details.
// Whole numbers (1, 2) are perfectly even at every zoom.
export const BUILDING_SCALE = 1.5;

// Player movement, in world pixels per second (Arcade Physics velocity).
export const PLAYER_SPEED = 90;

// The hop (Space): how high the rancher rises, in pixels at 1x, and how long they are in
// the air. A press up to `bufferMs` before landing still counts, so hops chain cleanly.
export const JUMP = { height: 10, durationMs: 380, bufferMs: 120 };

// Going through a door: fade to black, hold a beat, fade back in (milliseconds).
// A night's sleep stays black a little longer, and the title screen comes up more slowly.
export const FADE = { outMs: 220, holdMs: 160, inMs: 260, sleepHoldMs: 700, openMs: 700 };

// --- Time and weather ------------------------------------------------------------------
// These are the game's rules. The HUD pack (assets/time_weather_hud.json) ships its own
// example calendar and weather odds; the numbers here are the ones in play.

// Four seasons of 30 days make a year. Weekdays simply keep counting from Monday,
// Spring 1, Year 1, so a season does not always start on a Monday.
export const CALENDAR = {
  seasons: ['Spring', 'Summer', 'Fall', 'Winter'],
  daysPerSeason: 30,
  weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};

// The clock, in minutes since midnight. A day starts at 6:00 am and moves 10 game
// minutes every 7 real seconds (about 14 minutes of play from waking to 2:00 am, when the
// rancher passes out and wakes at home the next morning). Night shows in the cabin window.
export const CLOCK = {
  dayStartMinutes: 6 * 60,
  passOutMinutes: 26 * 60,
  nightStartMinutes: 19 * 60,
  tickGameMinutes: 10,
  tickRealMs: 7000,
};

// Each new day's weather is rolled while the rancher sleeps. The numbers are weights:
// a season's chance of a weather is its weight over that season's total, so they need
// not add up to 100 (Summer and Winter add up to 90).
export const WEATHER = {
  types: ['sunny', 'overcast', 'rainy'],
  firstDay: 'sunny',
  chances: {
    Spring: { rainy: 50, sunny: 40, overcast: 10 },
    Summer: { sunny: 75, overcast: 10, rainy: 5 },
    Fall: { rainy: 60, sunny: 30, overcast: 10 },
    Winter: { sunny: 75, overcast: 10, rainy: 5 },
  },
};

// The HUD art pack: panel, icons, fonts, text layout and the list of festivals and
// birthdays. The interior the rancher wakes up in after a night's sleep.
export const HUD_SPEC = 'assets/time_weather_hud.json';
export const HOME_INTERIOR = 'cabin';

// The town's art: its ground, buildings and decor; and its people.
export const TOWN_SPEC = 'assets/town.json';
export const PEOPLE_SPEC = 'assets/people.json';

// The ranchers the player can choose from, and the picture behind the main menu.
export const RANCHERS_SPEC = 'assets/ranchers.json';
export const TITLE_SPEC = 'assets/title.json';

// A coin, for prices and for what the rancher has.
export const COIN_IMAGE = 'assets/ui/hud/coin.png';

// --- Farming ---------------------------------------------------------------------------

// The farm's art: soil, crops, produce and tools. A crop's id is its key in here.
export const FARM_SPEC = 'assets/farm.json';

export const FARM = {
  tillable: ['grass', 'grass_flowers'], // the terrain a hoe can turn into soil
  dryNightsToDie: 2, // dry nights in a row that kill a crop; the ones before leave it thirsty
  bareNightsToGrass: 3, // dry nights before empty soil goes back to grass
  reachTiles: 1, // how far from the rancher's own tile they can work
  repeatMs: 200, // pause between tiles while the button is held down
};

// The crops. One grows only on nights its soil is wet (watered or rained on that day), and
// only in its seasons: the first morning out of season kills it. `phases` is how many of
// those nights each growing phase takes, first to last; then it is ripe. A crop with
// `regrow` stays in the ground when picked and is ripe again that many nights later; one
// without is gone once picked. Each phase is a column in the crop's sheet (FARM_SPEC).
//
// `seedCost` is what the general store asks for one seed, `price` what it pays for one
// picked. The ones that regrow cost more and pay less a piece, but over a whole season they
// come out ahead: they reward planting early, and not letting them go dry.
export const CROPS = {
  potato: { name: 'Potato', seasons: ['Spring'], phases: [1, 2, 2, 2], seedCost: 10, price: 25 },
  strawberry: { name: 'Strawberry', seasons: ['Spring'], phases: [1, 2, 3, 3], regrow: 3, seedCost: 40, price: 20 },
  choclo: { name: 'Choclo corn', seasons: ['Summer'], phases: [1, 2, 3, 3, 3], seedCost: 15, price: 45 },
  aji: { name: 'Ají pepper', seasons: ['Summer', 'Fall'], phases: [2, 3, 3, 3], regrow: 4, seedCost: 50, price: 25 },
  quinoa: { name: 'Quinoa', seasons: ['Fall'], phases: [1, 2, 3, 4], seedCost: 15, price: 42 },
  goldenberry: { name: 'Goldenberry', seasons: ['Fall'], phases: [2, 3, 3, 4], regrow: 3, seedCost: 50, price: 24 },
  maca: { name: 'Maca', seasons: ['Winter'], phases: [2, 3, 3], seedCost: 15, price: 38 },
  muna: { name: 'Muña mint', seasons: ['Winter'], phases: [1, 2, 2], regrow: 2, seedCost: 45, price: 11 },
};

// What the rancher sets out with. (A save from before there were coins gets this too.)
export const START = { coins: 50, seeds: { potato: 8 } };

// With nothing left to plant, grow, sell or buy with, the store gives this many seeds away.
export const GIFT_SEEDS = 5;

// --- Alpacas ---------------------------------------------------------------------------
// How the herd lives from day to day (state/HerdState.js, state/alpacas.js). What the
// animals are like and how they breed is the genetics' business: genetics/config.js.

// The alpacas' art: their sheets, every coat, and the things that go with them.
export const ALPACAS_SPEC = 'assets/alpacas.json';

// Moods run from 0 to 100, and are shown as five hearts.
export const HERD = {
  startMood: 30,
  // The first time each day that one is petted it is this much happier, and more or less so
  // for each point its docility is away from the average of 50.
  petting: { mood: 6, perDocility: 0.1, min: 3, max: 10 },
  // What a night does to their mood: hay in the trough, nothing to eat at all, no water, a
  // shed nobody has swept, and a day on which nobody came to see them.
  night: { hay: 2, hungry: -10, thirsty: -5, dung: -3, alone: -1 },

  // They graze by day, out in the pen, unless it rains or is one of these seasons. Hay in the
  // trough feeds the whole herd for a night, and makes the difference between getting by and
  // being well fed: each night brings them this share of the way from how they were.
  noGrazing: ['Winter'],
  nightsToShow: 0.25,
  startHay: 10,
  hayCost: 5,
  basinNights: 2, // how long a full basin lasts
  dungAtMost: 2, // it piles up night by night, until someone clears it

  // A fleece grows every night that they haven't gone hungry. The herd a game starts with has
  // these many nights of it already, so that there is one to shear on the first day.
  fleeceNights: 10,
  halfFleeceNights: 4, // from here on it looks half grown
  startFleeces: [10, 7, 4, 1],
  grownAtDays: 90, // a cria until then, and not shorn
};

// What a fleece is worth. It weighs `kg` for an animal of average density, staple and size,
// and a kilo of it brings `perKg` when it is as fine as `microns`: twice that for each
// `halving` microns finer, half for each coarser. An unhappy herd's wool is poorer.
export const WOOL = {
  kg: 2.5,
  average: { density: 50, stapleLength: 10, size: 65 },
  perKg: 80,
  microns: 25,
  halving: 4,
  mood: { worst: 0.8, best: 1.2 },
  suri: 1.5,
  // What wool is called, finest first: the first grade it is finer than `below` for.
  grades: [
    { name: 'Royal', below: 19.5 },
    { name: 'Baby', below: 22.5 },
    { name: 'Superfine', below: 26 },
    { name: 'Medium', below: 30 },
    { name: 'Coarse' },
  ],
};

// The other families lend their studs. What they ask goes by what his own fleece is worth:
// this share of it, in steps of 5 coins, and never less than the least.
export const STUD_FEE = { share: 0.5, step: 5, least: 20 };

// Interiors, by id, and the art pack file that describes each one. A spec's
// `exteriorLink.building` says which building's door leads to it.
export const INTERIORS = {
  cabin: 'assets/cabin_interior.json',
  shed: 'assets/shed_interior.json',
  store: 'assets/store_interior.json',
};

// Saving. `slots` is how many save slots the menu offers, numbered from 1, and `auto` is
// the slot the game saves itself in. Each is one entry in the browser's localStorage, named
// `storageKey` + the slot. `format` is the version of the save file's outer layout
// (save/SaveStore.js) — the state inside it is versioned section by section
// (state/GameState.js).
export const SAVE = {
  slots: 2,
  auto: 'auto',
  game: 'alpaca-rancher',
  storageKey: 'alpaca-rancher:save:',
  format: 1,
};

// Interior art is drawn for a rancher about one tile wide and 1.4 tall: twice the size they
// are outdoors, so indoors they have a bigger sheet. Walking speed is raised with them, a
// little less than in proportion so small rooms don't feel frantic.
export const INTERIOR_CHARACTER = { scale: 2, speedScale: 1.5 };

// Pixel art must be scaled by whole numbers only. Pick the largest integer zoom (within
// 2x–4x) that still shows roughly 15x10 tiles, then bump it if the window would otherwise
// be bigger than the whole world.
export function pickZoom(viewW, viewH, worldW, worldH) {
  const fit = Math.floor(Math.min(viewW / 480, viewH / 320));
  const zoom = Math.min(4, Math.max(2, fit));
  return Math.max(zoom, Math.ceil(viewW / worldW), Math.ceil(viewH / worldH));
}

// The HUD's pixel art is scaled the same way and depends only on the window, so it
// doesn't change size between the ranch and a room. Small windows drop to 1x.
export function pickUiScale(viewW, viewH) {
  return Math.min(4, Math.max(1, Math.floor(Math.min(viewW / 480, viewH / 320))));
}

// Palette for the signposts, which are still drawn in code. The woods are taken from the
// art pack's palette so they sit naturally next to the buildings.
export const COLORS = {
  wood: 0xb07a3e,
  woodLight: 0xc48f52,
  woodDark: 0x8a5d2c,
  woodSeam: 0x5a3619,
};

// Texture keys for the code-drawn sprites. Terrain and building textures are keyed by
// their manifest ids ('grass', 'water', 'cabin', 'run_in_shelter', ...).
export const TEX = {
  sign: 'sign',
  speck: 'speck',
};
