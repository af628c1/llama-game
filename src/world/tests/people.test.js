// What the people of the town say: that there is always something, that it fits the day, and
// that it fits next to their portrait, in letters the pixel font has.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BOUQUET, CALENDAR, CROPS, GIFT_SEEDS, NOTICES, PRESENTS, TOOL_LEVELS } from '../../config.js';
import GameState from '../../state/GameState.js';
import { TALK_WIDTH } from '../../ui/ChoicePanel.js';
import { MAX_LINES, wordsWidth } from '../../ui/Speaker.js';
import { wrapText } from '../../ui/pixelText.js';
import { toolName } from '../../ui/toolText.js';
import { TOOLS } from '../../state/tools.js';
import { PEOPLE, birthdayOf, greeting } from '../people.js';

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

const festivals = events.filter(({ type }) => type === 'festival').map(({ id }) => id);
const crops = Object.values(CROPS).map(({ name }) => name);
const names = Object.values(PEOPLE).map(({ name }) => name);
const dates = CALENDAR.seasons.map((season) => `${season} ${CALENDAR.daysPerSeason}`);

// What goes into the gaps of the words that have any, by what they are called: the longest
// things there are.
const GAPS = {
  lastDays: CALENDAR.seasons.map((season) => [season]),
  lastDay: CALENDAR.seasons.map((season) => [season]),
  gift: crops.map((crop) => [GIFT_SEEDS, crop]),
  pachamama_day: crops.map((crop) => [PRESENTS.pachamama_day.seeds, crop]),
  soldAll: [[999999]],
  upgraded: TOOLS.flatMap((tool) => TOOL_LEVELS.slice(1).map((_, i) => [toolName(tool, i + 1)])),
  event: events.flatMap(({ label }) => ['today', 'tomorrow', `in ${CALENDAR.daysPerSeason} days`].map((when) => [label, when])),
  aboutBirthday: names.map((name) => [name]),
  notYet: dates.map((date) => [NOTICES.count[1], date]),
  handedIn: names.map((name) => [name, 999]),
};

// Everything someone can say, with the gaps filled in.
function allWords(words, called) {
  if (typeof words === 'string') return [words];
  if (typeof words === 'function') {
    assert.ok(GAPS[called], `what goes into the gaps of '${called}'?`);
    return GAPS[called].map((filling) => words(...filling));
  }
  return Object.entries(words).flatMap(([key, value]) => allWords(value, Array.isArray(words) ? called : key));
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

test('everyone has something to say on a festival, and about being given a bouquet', () => {
  assert.ok(festivals.length > 0);
  Object.entries(PEOPLE).forEach(([id, person]) => {
    assert.deepEqual(Object.keys(person.festivals).sort(), [...festivals].sort(), id);
    assert.deepEqual(Object.keys(person.bouquet).sort(), ['birthday', 'friend', 'thanks'], id);
    festivals.forEach((festival) => {
      const { season, day } = events.find((event) => event.id === festival);
      const state = newGame(CALENDAR.seasons.indexOf(season) * CALENDAR.daysPerSeason + day - 1);
      state.people.meet(id);
      assert.deepEqual(greeting(id, state), { words: person.festivals[festival], mood: 'happy' });
    });
  });
});

test('everyone has a birthday on the calendar, and no two things fall on one day', () => {
  const birthdays = events.filter(({ type }) => type === 'birthday');
  assert.deepEqual(birthdays.map(birthdayOf).sort(), Object.keys(PEOPLE).sort());
  birthdays.forEach((event) => assert.ok(event.label.startsWith(`${PEOPLE[event.villagerId].name}'s`), event.label));
  const days = events.map(({ season, day }) => `${season} ${day}`);
  assert.equal(new Set(days).size, days.length);
  events.forEach(({ id, season, day }) => {
    assert.ok(CALENDAR.seasons.includes(season) && day >= 1 && day <= CALENDAR.daysPerSeason, id);
  });
});

test('what is said about numbers is what the game does', () => {
  // (Words are not put together from config.js, so that they stay easy to write.)
  const { shearing_fair: fair, pukllay, inti_raymi: sun } = PRESENTS;
  const { presents } = PEOPLE.aurelio.trade;
  assert.ok(fair.hay === 10 && presents.shearing_fair.includes('Ten bales'));
  assert.ok(pukllay.bouquets === 2 && presents.pukllay.includes('Two bouquets'));
  assert.ok(sun.coins === 100 && presents.inti_raymi.includes('100 coins'));
  assert.ok(BOUQUET.flowers === 3 && PEOPLE.marisol.lines.any.some((line) => line.startsWith('Three of your own flowers')));
  const silver = TOOL_LEVELS.at(-1);
  assert.ok(silver.abreast * silver.rows === 9 && PEOPLE.pilar.trade.hints.some((line) => line.includes('nine tiles')));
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
