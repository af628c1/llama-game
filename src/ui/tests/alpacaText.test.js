// What the game says about the alpacas: that it reads well, that it fits on the herd book's
// pages, and that it is in letters the pixel fonts have. Tried on every animal in a few games,
// and on whatever there can be that none of them happens to have.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { TRAITS } from '../../genetics/config.js';
import { allColorKeys } from '../../genetics/color.js';
import { HEARTS, lookAt } from '../../state/alpacas.js';
import { NAMES } from '../../state/names.js';
import GameState from '../../state/GameState.js';
import { textRoom } from '../AlpacaCard.js';
import { TALK_WIDTH } from '../ChoicePanel.js';
import { MAX_NAME } from '../HerdBook.js';
import { NAME_WIDTH } from '../NameField.js';
import {
  ageText, breedingText, coatText, flawText, fleeceText, listText, natureText, needsText, studText, woolText,
} from '../alpacaText.js';
import { aboutRoom } from '../panelButtons.js';
import { textWidth, wrapText } from '../pixelText.js';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');

// The fonts as Phaser would have them: letter code -> how far it moves the next one.
const fonts = Object.fromEntries(['kantu', 'kantu_small'].map((font) => [font, { data: {
  chars: Object.fromEntries([...read(`assets/ui/fonts/${font}.xml`).matchAll(/<char id="(\d+)".*?xadvance="(\d+)"/g)]
    .map(([, code, xAdvance]) => [code, { xAdvance: Number(xAdvance) }])),
} }]));
const scene = { cache: { bitmapFont: { get: (font) => fonts[font] } } };

const room = textRoom(TALK_WIDTH, JSON.parse(read('assets/title.json')).backdrop.size[0]);
const widthOf = (str) => {
  [...str].forEach((ch) => Object.entries(fonts).forEach(([font, { data }]) => {
    assert.ok(data.chars[ch.codePointAt(0)], `${font} has no '${ch}': ${str}`);
  }));
  return textWidth(scene, 'kantu_small', str);
};
const linesOf = (str) => {
  widthOf(str);
  return wrapText(scene, 'kantu_small', str, room).length;
};
const fits = (str, width) => assert.ok(widthOf(str) <= width, `too long by ${widthOf(str) - width}: ${str}`);

const words = (trait) => TRAITS[trait].words;
const longest = (list) => [...list].sort((a, b) => widthOf(b) - widthOf(a))[0];

test('ages are in days, then seasons, then years', () => {
  assert.deepEqual([0, 1, 29, 30, 89, 119, 120, 239, 240, 1300].map(ageText), [
    'born today', '1 day old', '29 days old', '1 season old', '2 seasons old', '3 seasons old', '1 year old',
    '1 year old', '2 years old', '10 years old',
  ]);
});

test('what is no different from most goes without saying', () => {
  const traits = { fiberDiameter: 'very fine', density: 'average', stapleLength: 'average', size: 'average', docility: 'calm', hardiness: 'healthy' };
  assert.deepEqual([fleeceText({ traits }), natureText({ traits })], ['Very fine wool', 'Calm']);
  Object.assign(traits, { density: 'dense', stapleLength: 'long', size: 'very large', hardiness: 'sturdy' });
  assert.deepEqual([fleeceText({ traits }), natureText({ traits })], ['Very fine wool, dense and long', 'Very large, calm, sturdy']);
  assert.equal(flawText({ defects: [], deaf: false }), null);
  assert.equal(flawText({ defects: ['short_ears'], deaf: false }), 'Born with short ears');
  assert.equal(flawText({ defects: ['wry_face'], deaf: true }), 'Born with a crooked face and deaf');
});

test('every alpaca can be put into words that fit', () => {
  for (let game = 0; game < 4; game++) {
    const state = new GameState({ events: [] });
    state.adopt(state.build({}));
    const all = state.genetics.world.pedigree.all().map(({ id }) => lookAt(state, id)).filter(({ recorded }) => recorded);
    assert.ok(all.length > 20);
    all.forEach((look) => {
      fits(studText(look), aboutRoom(TALK_WIDTH));
      [coatText(look), fleeceText(look), natureText(look)].forEach((str) => assert.ok(linesOf(str) <= 2, str));
    });
  }
});

test('so can the ones with the longest words for everything', () => {
  const traits = Object.fromEntries(['fiberDiameter', 'density', 'stapleLength', 'size', 'docility', 'hardiness']
    .map((trait) => [trait, longest(words(trait))]));
  const coats = allColorKeys().map((colorKey) => ({ color: { colorKey }, fleece: 'huacaya', traits }));
  coats.forEach((look) => {
    assert.equal(linesOf(coatText(look)), 1, coatText(look));
    fits(studText(look), aboutRoom(TALK_WIDTH));
  });
  const name = longest(Object.values(NAMES).flat());
  const facts = [
    coatText(coats[0]), fleeceText({ traits }), natureText({ traits }),
    flawText({ defects: ['choanal_atresia', 'polydactyly'], deaf: true }), `Mother ${name}, father ${name}`,
  ];
  const lines = facts.reduce((sum, fact) => sum + linesOf(fact), 0);
  assert.ok(lines <= 9, `${lines} lines`);
  Object.values(NAMES).flat().forEach((one) => {
    assert.ok([...one].length <= MAX_NAME, one);
    fits(one, NAME_WIDTH);
  });
});

test('how things stand fits on a line', () => {
  const age = { sex: 'F', ageDays: 89 };
  fits(listText({ ...age, isCria: false, isWoolly: false, woolNights: 30 }), aboutRoom(TALK_WIDTH));
  fits(listText({ ...age, isCria: false, isWoolly: true, woolNights: 0 }), aboutRoom(TALK_WIDTH));
  [true, false].forEach((isCria) => fits(woolText({ isCria, isWoolly: false, woolNights: 99 }), TALK_WIDTH - 20));

  const statuses = ['expecting', 'young', 'old', 'resting', 'waiting'].map((why) => ({ can: false, why, days: 99 }));
  [...statuses, { can: true }].forEach((status) => [true, false].forEach((maybe) => {
    fits(breedingText(status, maybe), TALK_WIDTH - 20);
  }));
  assert.equal(breedingText({ can: false, why: 'male' }, false), null);

  assert.equal(needsText([], 'They need'), null);
  assert.equal(needsText(['hay'], 'Needs'), 'Needs hay tonight');
  fits(needsText(['hay', 'water', 'clearing'], 'They need'), TALK_WIDTH - 20);
  assert.equal(HEARTS, 5); // as many as the card draws
});
