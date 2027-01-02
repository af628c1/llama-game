// What the alpacas are called. Some names suit a coat, some a male or a female, and the rest
// suit anyone; most are words from the highlands, in Quechua or Spanish. The player can give
// their own another name (state/alpacas.js).

import Rng from '../genetics/rng.js';
import { ofAlpaca as coatOf } from '../genetics/color.js';

export const NAMES = {
  // By coat...
  pale: ['Nube', 'Nieve', 'Copo', 'Algodón', 'Riti', 'Yuraq', 'Garúa', 'Merengue', 'Espuma'],
  golden: ['Canela', 'Miel', 'Lúcuma', 'Qori', 'Trigo', 'Panela', 'Choclo', 'Kiwicha', 'Mazorca'],
  brown: ['Cacao', 'Café', 'Castaña', 'Nuez', 'Chancaca', 'Allpa', 'Chumpi', 'Canchita'],
  black: ['Tuta', 'Yana', 'Carbón', 'Mora', 'Noche', 'Sombra', 'Capulí'],
  grey: ['Uqi', 'Ceniza', 'Puyu', 'Niebla', 'Llovizna', 'Plata'],
  spotted: ['Pinto', 'Pecas', 'Allqa', 'Lunares', 'Mancha', 'Mosaico'],
  // ...by sex...
  F: ['Killa', 'Sisa', 'Tika', 'Ñusta', 'Urpi', 'Chaska', 'Paloma', 'Flor', 'Violeta', 'Amaya', 'Luna', 'Perla', 'Nina', 'Sara'],
  M: ['Inti', 'Rumi', 'Apu', 'Amaru', 'Kuntur', 'Chaski', 'Ayar', 'Yaku', 'Illapa', 'Mallku', 'Wari', 'Lucero', 'Mayta'],
  // ...and for any of them.
  any: [
    'Sumaq', 'Misky', 'Wayra', 'Kusi', 'Illa', 'Sami', 'Mayu', 'Pacha', 'Quinoa', 'Muña', 'Oca',
    'Maca', 'Ichu', 'Quena', 'Tarka', 'Charango', 'Poncho', 'Chullo', 'Pompón', 'Colca', 'Puno', 'Munay',
    'Ayni', 'Sonqo', 'Pisco',
  ],
};

const COAT_NAMES = { fawn: 'golden', brown: 'brown', black: 'black' };
const SUITS = { coat: 0.45, sex: 0.3 }; // how often a name goes by either

function namesForCoat({ bew, colorKey, family, grey, spotted }) {
  if (bew || colorKey === 'white') return NAMES.pale;
  if (spotted) return NAMES.spotted;
  return grey ? NAMES.grey : NAMES[COAT_NAMES[family]];
}

// A name for an animal that nobody else in its herd has, now or in the past.
function pickName(pedigree, alpaca, rng) {
  const taken = new Set(pedigree.all().filter((other) => other.ownerId === alpaca.ownerId).map(({ name }) => name));
  const free = (names) => names.filter((name) => !taken.has(name));
  const byCoat = free(namesForCoat(coatOf(alpaca)));
  const bySex = free(NAMES[alpaca.sex]);
  const roll = rng.next();
  let names = free(NAMES.any);
  if (roll < SUITS.coat) names = byCoat;
  else if (roll < SUITS.coat + SUITS.sex) names = bySex;
  if (names.length === 0) names = [...byCoat, ...bySex, ...free(NAMES.any)];
  if (names.length > 0) return rng.pick(names);

  // All of them are taken: someone is named after an ancestor.
  const name = rng.pick(NAMES.any);
  let nth = 2;
  while (taken.has(`${name} ${nth}`)) nth += 1;
  return `${name} ${nth}`;
}

// Give a name to every living animal that has none yet, and to its parents. Which name goes
// by the animal itself, not by the world's random numbers: naming must not change what those
// bring.
export function nameAnimals({ pedigree }) {
  const living = pedigree.living();
  const parents = living.flatMap(({ sireId, damId }) => [sireId, damId])
    .filter((id) => id !== null)
    .map((id) => pedigree.get(id));
  [...new Set([...living, ...parents])].filter(({ name }) => name === null).forEach((alpaca) => {
    const seed = alpaca.id + Math.round(Math.abs(alpaca.permEnv.size) * 1e6);
    alpaca.name = pickName(pedigree, alpaca, new Rng(seed));
  });
}

// Another name an animal could have.
export function suggestName({ pedigree }, id) {
  return pickName(pedigree, pedigree.need(id), new Rng(Math.floor(Math.random() * 2 ** 31)));
}
