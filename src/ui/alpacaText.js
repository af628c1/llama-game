// What the game says about an alpaca, from what the screen knows of it: lookAt() in
// state/alpacas.js. Everything is short enough for the card in the herd book
// (ui/AlpacaCard.js), which a test checks.

import { YEAR_DAYS, SEASON_DAYS } from '../genetics/config.js';
import { days } from './cropText.js';

const capitalized = (str) => str[0].toUpperCase() + str.slice(1);

// 'a', 'a and b', 'a, b and c'.
const listed = (words) => [words.slice(0, -1).join(', '), ...words.slice(-1)].filter(Boolean).join(' and ');

// The coats, by colorKey: see genetics/color.js. Breeders call a grey one rose or silver by
// what it would be otherwise.
const COATS = {
  white: 'white',
  fawn_light: 'light fawn',
  fawn: 'fawn',
  fawn_dark: 'dark fawn',
  brown_light: 'light brown',
  brown: 'brown',
  brown_dark: 'dark brown',
  black_charcoal: 'charcoal',
  black: 'black',
  black_true: 'jet black',
  brown_light_grey: 'light rose grey',
  brown_grey: 'rose grey',
  brown_dark_grey: 'dark rose grey',
  black_charcoal_grey: 'light silver grey',
  black_grey: 'silver grey',
  black_true_grey: 'dark silver grey',
  bew: 'blue-eyed white',
};

const SPOTTED = '_spotted';

export function coatName(colorKey) {
  const isSpotted = colorKey.endsWith(SPOTTED);
  const name = COATS[isSpotted ? colorKey.slice(0, -SPOTTED.length) : colorKey];
  if (!name) throw new Error(`There is no name for the coat '${colorKey}'`);
  return isSpotted ? `spotted ${name}` : name;
}

// 'Spotted brown huacaya'
export const coatText = ({ color: { colorKey }, fleece }) => `${capitalized(coatName(colorKey))} ${fleece}`;

// 'Very fine wool, dense and long': what is no different from most goes without saying.
export function fleeceText({ traits: { fiberDiameter, density, stapleLength } }) {
  const more = [density, stapleLength].filter((word) => word !== 'average');
  return [`${capitalized(fiberDiameter)} wool`, listed(more)].filter(Boolean).join(', ');
}

// 'Very large, gentle, sturdy'
export function natureText({ traits: { size, docility, hardiness } }) {
  return capitalized([size, docility, hardiness].filter((word) => word !== 'average' && word !== 'healthy').join(', '));
}

const DEFECTS = {
  choanal_atresia: 'with a closed nose',
  wry_face: 'with a crooked face',
  short_ears: 'with short ears',
  polydactyly: 'with extra toes',
};

// 'Born with short ears, and deaf', or null if there is nothing wrong with it.
export function flawText({ defects, deaf }) {
  const flaws = [...defects.map((id) => DEFECTS[id]), ...(deaf ? ['deaf'] : [])];
  return flaws.length > 0 ? `Born ${listed(flaws)}` : null;
}

// How old one is: in days, then seasons, then years.
export function ageText(ageDays) {
  if (ageDays === 0) return 'born today';
  const old = (n, what) => `${n} ${what}${n === 1 ? '' : 's'} old`;
  if (ageDays < SEASON_DAYS) return old(ageDays, 'day');
  if (ageDays < YEAR_DAYS) return old(Math.floor(ageDays / SEASON_DAYS), 'season');
  return old(Math.floor(ageDays / YEAR_DAYS), 'year');
}

const SEXES = { F: 'Female', M: 'Male' };

export const sexAndAge = ({ sex, ageDays }) => `${SEXES[sex]} · ${ageText(ageDays)}`;

// Words for a male or a female.
export const they = ({ sex }) => (sex === 'F' ? 'she' : 'he');
export const them = ({ sex }) => (sex === 'F' ? 'her' : 'him');
export const their = ({ sex }) => (sex === 'F' ? 'her' : 'his');

// How one's fleece is coming along.
export function woolText({ isCria, isWoolly, woolNights }) {
  if (isWoolly) return 'ready to shear!';
  return `${isCria ? 'first fleece' : 'wool ready'} in ${days(woolNights)}`;
}

// One of the herd, in a list: 'Female · 2 years old · wool in 3 days'.
export const listText = (look) => (
  `${sexAndAge(look)} · ${look.isWoolly ? woolText(look) : `wool in ${days(look.woolNights)}`}`
);

// A male to choose from, in a list: 'Light fawn suri, very fine'.
export const studText = (look) => `${coatText(look)}, ${look.traits.fiberDiameter}`;

// How breeding stands with one, given breedingStatus() and mayBeExpecting() in state/studs.js,
// or null if there is nothing to say.
export function breedingText({ can, why, days: left }, mayBeExpecting) {
  if (mayBeExpecting) return 'Is she expecting? A spit-off test will tell';
  if (can) return 'Ready to breed';
  return {
    expecting: `Expecting: about ${days(left)} to go`,
    young: `Old enough to breed in ${days(left)}`,
    old: 'Too old to breed',
    resting: `Resting after her cria: ${days(left)}`,
    waiting: `Mated: a spit-off test will tell in ${days(left)}`,
  }[why] || null;
}

// What the herd will miss tonight: see needsOf() in state/alpacas.js. `who` is 'They need', or
// 'Needs' for one of them.
const NEEDS = { hay: 'hay', water: 'fresh water', clearing: 'a clean shed' };

export const needsText = (needs, who) => (
  needs.length > 0 ? `${who} ${listed(needs.map((need) => NEEDS[need]))} tonight` : null
);
