// What a fleece is like and what it is worth, from what the animal under it is like. The
// numbers are WOOL in config.js.

import { WOOL } from '../config.js';

// What wool of a fineness is called.
export const gradeOf = (microns) => WOOL.grades.find(({ below }) => below === undefined || microns < below).name;

// The fleece of an animal with these traits (the genetics' phenotype): { grade, kg, coins }.
// `mood` is the animal's, from 0 to 100, and good shears get `more` times as much off it.
export function fleeceFrom({ fiberDiameter, density, stapleLength, size }, { mood, suri = false, more = 1 }) {
  const { average, halving, microns } = WOOL;
  const { worst, best } = WOOL.mood;
  const kg = WOOL.kg * more
    * (density / average.density) * (stapleLength / average.stapleLength) * (size / average.size);
  const perKg = WOOL.perKg * 2 ** ((microns - fiberDiameter) / halving) * (suri ? WOOL.suri : 1);
  return {
    grade: gradeOf(fiberDiameter),
    kg: Math.round(kg * 10) / 10,
    coins: Math.max(1, Math.round(kg * perKg * (worst + (best - worst) * (mood / 100)))),
  };
}
