// What the people of the town say: that there is always something, that it fits the day, and
// that it fits next to their portrait, in letters the pixel font has.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { CALENDAR, CROPS, GIFT_SEEDS } from '../../config.js';
import GameState from '../../state/GameState.js';
import { TALK_WIDTH } from '../../ui/ChoicePanel.js';
import { MAX_LINES, wordsWidth } from '../../ui/Speaker.js';
import { wrapText } from '../../ui/pixelText.js';
import { PEOPLE, greeting } from '../people.js';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const art = JSON.parse(read('assets/people.json')).people;
const { events: { list: events } } = JSON.parse(read('assets/time_weather_hud.json'));

// The font as Phaser would have it: letter code -> how far it moves the next one.
const letters = Object.fromEntries([...read('assets/ui/fonts/kantu.xml').matchAll(/<char id="(\d+)".*?xadvance="(\d+)"/g)]
  .map(([, code, xAdvance]) => [code, { xAdvance: Number(xAdvance) }]));
const scene = { cache: { bitmapFont: { get: () => ({ data: { chars: letters } }) } } };

const newGame = (firstDay = 0) => new GameState({ events, firstDay });
const YEAR = CALENDAR.seasons.length * CALENDAR.daysPerSeason;

// Everything someone can say, with the longest things in the gaps.
function allWords({ hello, birthday, lastDays, lastDay, lines, trade }) {
  const { gift, soldAll, ...plain } = trade;
  const crops = Object.values(CROPS).map(({ name }) => name);
  return [
    hello, birthday,
    ...CALENDAR.seasons.flatMap((season) => [lastDays(season), lastDay(season)]),
    ...Object.values(lines).flat(),
    ...Object.values(plain), ...crops.map((name) => gift(GIFT_SEEDS, name)), soldAll(999999),
  ];
}

test('whatever people say fits next to their portrait', () => {
  Object.entries(PEOPLE).forEach(([id, person]) => {
    const width = wordsWidth(TALK_WIDTH, art[id].portrait.frameSize[0]);
    allWords(person).forEach((words) => {
      [...words].forEach((ch) => assert.ok(letters[ch.codePointAt(0)], `the font has no '${ch}': ${words}`));
      const lines = wrapText(scene, 'kantu', words, width);
      assert.ok(lines.length <= MAX_LINES, `${lines.length} lines: ${lines.join(' / ')}`);
    });
  });
});

test('they say hello once, then something every day and every night of the year', () => {
  Object.entries(PEOPLE).forEach(([id, person]) => {
    const said = new Set();
    for (let day = 0; day < YEAR; day++) {
      const state = newGame(day);
      assert.equal(greeting(id, state).words, person.hello);
      state.people.meet(id);
      ['sunny', 'rainy'].forEach((weather) => [9 * 60, 22 * 60].forEach((minutes) => {
        Object.assign(state.time, { weather, minutes });
        const { words, mood } = greeting(id, state);
        assert.ok(words && Object.hasOwn(art[id].portrait.moods, mood), `day ${day}: ${words} (${mood})`);
        said.add(words);
      }));
    }
    Object.values(person.lines).flat().forEach((line) => assert.ok(said.has(line), `never said: ${line}`));
    assert.ok(!said.has(person.hello));
  });
});

test('the end of a season and a birthday are worth a word', () => {
  const after = (day) => {
    const state = newGame(day - 1);
    state.people.meet('rosa');
    return greeting('rosa', state).words;
  };
  const { birthday, lastDay, lastDays } = PEOPLE.rosa;
  assert.equal(after(9), birthday); // Spring 9, as on the time board
  assert.notEqual(after(10), birthday);
  assert.equal(after(CALENDAR.daysPerSeason - 1), lastDays('Spring'));
  assert.equal(after(CALENDAR.daysPerSeason), lastDay('Spring'));
  assert.equal(after(CALENDAR.daysPerSeason * 2), lastDay('Summer'));
});
