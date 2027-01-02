// Looking after the alpacas, as changes to the game state: what they get to eat and drink,
// petting, shearing, and what a night does to them. (Mating them is in studs.js, selling
// their wool in trade.js.) The numbers are HERD in config.js.
//
// The screen knows an alpaca only by what lookAt() gives: what the genetics' quipu lets the
// player see of it, and how it is kept.

import { HERD } from '../config.js';
import { PLAYER_ID } from '../genetics/config.js';
import { genetics as shared } from './GeneticsState.js';
import { pettingToday } from './meals.js';
import { nameAnimals } from './names.js';
import { toolLevel } from './tools.js';
import { fleeceFrom } from './wool.js';

// How much of an animal the player can read in the quipu: 0 to 3. The story will raise it.
export const QUIPU_LEVEL = 0;

const MAX_MOOD = 100;
export const HEARTS = 5;

// The herd's home, by the id of its interior, and the things in there that matter to them:
// how each is until someone changes it, as in the room's spec.
const SHED = 'shed';
const AT_FIRST = { feed_trough: 'empty', water_basin: 'full', dung_pile: '0' };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// --- The herd ----------------------------------------------------------------------------

// The ids of the player's living alpacas, oldest first.
export function herdOf({ genetics, herd }) {
  const ids = genetics.world.pedigree.herdOf(PLAYER_ID)
    .sort((a, b) => a.birthDay - b.birthDay || a.id - b.id)
    .map(({ id }) => id);
  herd.welcome(ids);
  return ids;
}

// Are they in the shed, or out in the pen? They come in at dusk and stay in when it rains.
export const isHerdIn = ({ time }) => time.isNight || time.weather === 'rainy';

// Everything the screen may show of an animal: what the quipu says of it (getPlayerView in
// genetics/quipu.js) and, if it is the player's, how it is kept:
//   isCria      still small, and not shorn
//   wool        how long its coat looks: 'shorn', 'half' or 'full'
//   woolNights  how many more nights until it can be shorn
//   isWoolly    is its fleece ready?
//   hearts      how happy it is, 0 to 5, in halves
//   isPetted    has it been petted today?
export function lookAt({ genetics, herd, time }, id) {
  const today = time.absoluteDay;
  const view = genetics.world.quipu.getPlayerView(id, QUIPU_LEVEL, today);
  if (!view) return null;
  const isCria = view.ageDays < HERD.grownAtDays;
  const care = herd.careOf(id);
  if (!care) return { ...view, isCria, wool: 'full' };

  const { mood, pettedOn, nights } = care;
  let wool = 'shorn';
  if (nights >= HERD.fleeceNights) wool = 'full';
  else if (nights >= HERD.halfFleeceNights) wool = 'half';
  return {
    ...view,
    isCria,
    wool,
    woolNights: Math.max(HERD.fleeceNights - nights, HERD.grownAtDays - view.ageDays, 0),
    isWoolly: !isCria && wool === 'full',
    hearts: Math.round((mood / MAX_MOOD) * HEARTS * 2) / 2,
    isPetted: pettedOn === today,
  };
}

// --- With an alpaca ----------------------------------------------------------------------

// Pet one. Only the first time each day makes it happier. Returns whether it did.
export function pet(state, id) {
  const { genetics, herd, time } = state;
  const care = herd.careOf(id);
  if (care.pettedOn === time.absoluteDay) return false;
  const { mood, perDocility, min, max } = HERD.petting;
  const { docility } = genetics.world.phenotype(id, time.absoluteDay);
  care.pettedOn = time.absoluteDay;
  const happier = clamp(mood + (docility - 50) * perDocility, min, max) * pettingToday(state);
  care.mood = clamp(care.mood + happier, 0, MAX_MOOD);
  return true;
}

// Shear one, if its fleece is ready. Returns the fleece, which is now the player's to sell, or
// null.
export function shear(state, id) {
  const { genetics, herd, time } = state;
  const { isWoolly, fleece: kind, name, color } = lookAt(state, id);
  if (!isWoolly) return null;
  const care = herd.careOf(id);
  const fleece = {
    from: name,
    colorKey: color.colorKey,
    ...fleeceFrom(genetics.world.phenotype(id, time.absoluteDay), {
      mood: care.mood, suri: kind === 'suri', more: toolLevel(state, 'shears').wool,
    }),
  };
  care.nights = 0;
  herd.wool.push(fleece);
  return fleece;
}

// Call one something else.
export function rename({ genetics }, id, name) {
  genetics.world.pedigree.need(id).name = name;
}

// --- In the shed -------------------------------------------------------------------------

// How the trough ('empty' or 'full'), the basin (the same) or the dung pile ('0' to '2') is.
export const inShed = ({ world }, thing) => world.objectState(SHED, thing) ?? AT_FIRST[thing];
const put = ({ world }, thing, how) => world.setObjectState(SHED, thing, how);

// Each of these returns whether there was anything to do.
export function fillTrough(state) {
  if (inShed(state, 'feed_trough') === 'full' || state.herd.hay === 0) return false;
  state.herd.hay -= 1;
  put(state, 'feed_trough', 'full');
  return true;
}

export function fillBasin(state) {
  if (inShed(state, 'water_basin') === 'full') return false;
  state.herd.basinNights = 0;
  put(state, 'water_basin', 'full');
  return true;
}

export function clearDung(state) {
  if (inShed(state, 'dung_pile') === '0') return false;
  put(state, 'dung_pile', '0');
  return true;
}

// --- A night -----------------------------------------------------------------------------

// Can they feed themselves today?
export const canGraze = ({ weather, date }) => weather !== 'rainy' && !HERD.noGrazing.includes(date.season);

const isTooMuch = (dung) => dung >= HERD.dungAtMost; // to have a good night

// What they will miss tonight, as things are now: any of 'hay', 'water' and 'clearing'.
export function needsOf(state) {
  const needs = [];
  if (inShed(state, 'feed_trough') === 'empty' && !canGraze(state.time)) needs.push('hay');
  if (inShed(state, 'water_basin') === 'empty') needs.push('water');
  if (isTooMuch(Number(inShed(state, 'dung_pile')))) needs.push('clearing');
  return needs;
}

// What there was to eat and drink, and how the shed was. Returns how that leaves them:
// { food, water, clean }, with `food` 1 for hay, 0 for what they grazed and -1 for nothing.
function spendNight(state, grazed) {
  const { herd } = state;
  let food = grazed ? 0 : -1;
  if (inShed(state, 'feed_trough') === 'full') {
    food = 1;
    put(state, 'feed_trough', 'empty');
  }

  const water = inShed(state, 'water_basin') === 'full';
  if (water) {
    herd.basinNights += 1;
    if (herd.basinNights >= HERD.basinNights) put(state, 'water_basin', 'empty');
  }

  const dung = Number(inShed(state, 'dung_pile'));
  put(state, 'dung_pile', String(Math.min(HERD.dungAtMost, dung + 1)));
  return { food, water, clean: !isTooMuch(dung) };
}

// What to tell the player of what has happened to their animals: a list of { kind, id }, with
// `kind` one of 'born', 'died' (and its `cause`; `isNewborn` if it never saw the morning),
// 'miscarried' and 'deaf'.
function newsFrom(happened, { pedigree }) {
  const news = [];
  const isOurs = (id) => pedigree.need(id).ownerId === PLAYER_ID;
  happened.forEach(({ name, alpacaId, criaId, damId, cause, known }) => {
    if (name === 'cria_born' && isOurs(criaId)) {
      news.push({ kind: 'born', id: criaId });
    } else if (name === 'cria_died' && isOurs(alpacaId)) {
      const birth = news.findIndex(({ kind, id }) => kind === 'born' && id === alpacaId);
      if (birth >= 0) news.splice(birth, 1);
      news.push({ kind: 'died', id: alpacaId, cause, isNewborn: birth >= 0 });
    } else if (name === 'miscarriage' && known && isOurs(damId)) {
      news.push({ kind: 'miscarried', id: damId });
    } else if (name === 'deafness_detected' && isOurs(alpacaId)) {
      news.push({ kind: 'deaf', id: alpacaId });
    }
  });
  return news;
}

// The night that has just passed (called by GameState.nextDay(), with the clock already on
// the new day). `grazed` is whether they could feed themselves on the day before.
export function passNight(state, grazed) {
  const { genetics, herd, time } = state;
  const { world } = genetics;
  const today = time.absoluteDay;
  const ids = herdOf(state);
  let hungry = false;

  if (ids.length > 0) {
    const { food, water, clean } = spendNight(state, grazed);
    hungry = food < 0;
    herd.fed = Math.round((herd.fed + (food - herd.fed) * HERD.nightsToShow) * 1000) / 1000;

    const night = HERD.night;
    const forAll = (food > 0 ? night.hay : 0) + (hungry ? night.hungry : 0)
      + (water ? 0 : night.thirsty) + (clean ? 0 : night.dung);
    ids.map((id) => herd.careOf(id)).forEach((care) => {
      const wasSeen = care.pettedOn === today - 1;
      care.mood = clamp(care.mood + forAll + (wasSeen ? 0 : night.alone), 0, MAX_MOOD);
      if (!hungry) care.nights = Math.min(HERD.fleeceNights, care.nights + 1);
    });
  }

  // Their day, and everyone else's, as far as breeding goes.
  const happened = [];
  const stop = shared.events.on('*', (what, name) => happened.push({ name, ...what }));
  try {
    world.tick(today);
  } finally {
    stop();
  }
  nameAnimals(world);
  herdOf(state); // the newborn are the player's too
  herd.news = newsFrom(happened, world);
  if (hungry) herd.news.push({ kind: 'hungry' });
}
