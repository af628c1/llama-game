// Mating the alpacas, as changes to the game state: which males there are for a female, what
// the other families ask for the use of theirs, and what the player can know of how it went.
// How it goes is the genetics' business (genetics/breeding.js); the fee is STUD_FEE in
// config.js.

import { STUD_FEE } from '../config.js';
import {
  BLOODLINES, BREEDING, GESTATION_DAYS, MAX_BREED_AGE, MIN_BREED_AGE_F, MIN_BREED_AGE_M, PLAYER_ID,
  POSTPARTUM_REST_DAYS, WORLD_HERDS,
} from '../genetics/config.js';
import { QUIPU_LEVEL } from './alpacas.js';
import { fleeceFrom } from './wool.js';

const MILD_MOOD = 50; // other people's alpacas are neither happy nor unhappy

const viewOf = ({ genetics, time }, id) => genetics.world.quipu.getPlayerView(id, QUIPU_LEVEL, time.absoluteDay);

// What the player can tell about a female and breeding today: { can: true } if she can be
// mated, or else { why, days }, with `days` how long that will last:
//   'male'       it isn't a female
//   'young'      until she is old enough
//   'old'
//   'expecting'  until about when her cria comes
//   'resting'    after her last one
//   'waiting'    until it can show whether the last mating took
export function breedingStatus(state, damId) {
  const today = state.time.absoluteDay;
  const { ageDays, sex, pregnancy, lastMating, lastBirthDay } = viewOf(state, damId);
  const no = (why, until) => ({ can: false, why, days: until === undefined ? undefined : Math.max(1, until - today) });

  if (sex !== 'F') return no('male');
  if (pregnancy) return no('expecting', pregnancy.sinceDay + GESTATION_DAYS);
  if (ageDays < MIN_BREED_AGE_F) return no('young', today + MIN_BREED_AGE_F - ageDays);
  if (ageDays > MAX_BREED_AGE) return no('old');
  const isSince = (day, days) => day !== null && today < day + days;
  if (isSince(lastBirthDay, POSTPARTUM_REST_DAYS)) return no('resting', lastBirthDay + POSTPARTUM_REST_DAYS);
  if (lastMating && isSince(lastMating.day, BREEDING.spitOff.minDays)) {
    return no('waiting', lastMating.day + BREEDING.spitOff.minDays);
  }
  return { can: true };
}

// Could a female be expecting without the player knowing? She has been with a male, long
// enough ago for it to show, and not so long that there would be a cria by now.
export function mayBeExpecting(state, damId) {
  const { lastMating, lastBirthDay, pregnancy, sex } = viewOf(state, damId);
  if (sex !== 'F' || pregnancy || !lastMating) return false;
  const days = state.time.absoluteDay - lastMating.day;
  return lastMating.day > (lastBirthDay ?? -Infinity)
    && days >= BREEDING.spitOff.minDays && days <= GESTATION_DAYS + POSTPARTUM_REST_DAYS;
}

// What an owner asks for the use of a stud: nothing, if he is the player's own.
export function studFee({ genetics, time }, sireId) {
  const { world } = genetics;
  if (world.pedigree.need(sireId).ownerId === PLAYER_ID) return 0;
  const suri = world.quipu.getPlayerView(sireId, QUIPU_LEVEL, time.absoluteDay).fleece === 'suri';
  const { coins } = fleeceFrom(world.phenotype(sireId, time.absoluteDay), { mood: MILD_MOOD, suri });
  const { share, step, least } = STUD_FEE;
  return Math.max(least, Math.round((coins * share) / step) * step);
}

// The males old enough to breed, owner by owner, the player's own first:
// [{ ownerId, label, studs: [id, ...] }], the cheapest of each first.
export function studsByOwner(state) {
  const { genetics, time } = state;
  return WORLD_HERDS.map(({ ownerId, bloodline }) => ({
    ownerId,
    label: BLOODLINES[bloodline].label,
    studs: genetics.world.pedigree.herdOf(ownerId)
      .filter(({ sex, birthDay }) => {
        const age = time.absoluteDay - birthDay;
        return sex === 'M' && age >= MIN_BREED_AGE_M && age <= MAX_BREED_AGE;
      })
      .map(({ id }) => id)
      .sort((a, b) => studFee(state, a) - studFee(state, b)),
  })).filter(({ studs }) => studs.length > 0);
}

// What a male is to a female, as far as the quipu names their parents: 'father', 'son',
// 'brother', 'half brother', 'grandfather', 'uncle', 'cousin', or null.
export function kinOf(state, sireId, damId) {
  const sire = viewOf(state, sireId);
  const dam = viewOf(state, damId);
  const parentsOf = (id) => {
    const view = id === null ? null : viewOf(state, id);
    return view ? [view.parents.sireId, view.parents.damId] : [null, null];
  };
  const hers = [dam.parents.sireId, dam.parents.damId];
  const his = [sire.parents.sireId, sire.parents.damId];
  const both = (a, b) => a.filter((id) => id !== null && b.includes(id)).length;

  if (hers[0] === sireId) return 'father';
  if (his[1] === damId) return 'son';
  const shared = both(hers, his);
  if (shared > 0) return shared === 2 ? 'brother' : 'half brother';
  const herGrandparents = hers.flatMap(parentsOf);
  if (herGrandparents.includes(sireId)) return 'grandfather';
  if (both(his, herGrandparents) > 0) return 'uncle';
  return both(herGrandparents, his.flatMap(parentsOf)) > 0 ? 'cousin' : null;
}

// Put a pair together, and pay for it. Returns
//   { ok: true }                     they have mated. Whether it took will show later
//   { ok: false, reason: 'coins' }   the rancher can't pay the fee
//   { ok: false, reason: 'spits' }   she won't have him: she is expecting already, and now
//                                    the player knows. Nothing is paid
//   { ok: false, reason, who }       they can't be mated: see canBreed in genetics/breeding.js
export function mate(state, sireId, damId) {
  const { bag, genetics, time } = state;
  const { breeding, pedigree, quipu } = genetics.world;
  const fee = studFee(state, sireId);
  const { canBreed } = quipu.getPairingForecast(sireId, damId, QUIPU_LEVEL, time.absoluteDay);
  if (!canBreed.ok) return canBreed;
  if (fee > bag.coins) return { ok: false, reason: 'coins' };

  const { ok } = breeding.attemptConception(sireId, damId, time.absoluteDay);
  if (!ok) {
    pedigree.need(damId).pregnancy.known = true;
    return { ok: false, reason: 'spits' };
  }
  bag.coins -= fee;
  return { ok: true };
}

// The spit-off test: does she spit at a male? If so she is expecting. If not, she probably
// isn't.
export const spitOff = ({ genetics, time }, damId) => (
  genetics.world.breeding.spitOffTest(damId, time.absoluteDay).spits
);
