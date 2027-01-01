// The people of the town: what they are called and what they say. How they look is in
// assets/people.json, and where they stand is in the spec of the room they are in.
//
// Words are kept short: next to a portrait there is room for three lines (ui/Speaker.js),
// which a test checks.

import { CALENDAR } from '../config.js';

// From this day on, a season is as good as over.
const LAST_DAYS = CALENDAR.daysPerSeason - 4;

export const PEOPLE = {
  rosa: {
    name: 'Rosa',

    // The first time they meet, on her birthday (the calendar has it: Spring 9), and as a
    // season ends.
    hello: "The new rancher! I'm Rosa. I sell seeds and hay, and buy your crops and wool.",
    birthday: "It's my birthday! There's cake behind the blankets, if the cat left any.",
    lastDays: (season) => `${season} is nearly over. Mind what you plant now.`,
    lastDay: (season) => `It's the last day of ${season}. Pick what's ripe before tonight!`,

    // Otherwise one of these a day: `any`, and what fits the season and the weather. After
    // dark, one of `night`.
    lines: {
      any: [
        'Water every day. A crop forgives one dry night, never two.',
        'Those potatoes come in forty colors. I stopped counting.',
        "The cat doesn't work here. The cat owns the place.",
        'Everything on these shelves came up the mountain on a llama.',
        "Plant what you can water. A big field is no use if it's dry.",
        'Pet your alpacas every day. A happy one grows better wool.',
        "Alpacas won't graze in the rain. Keep some hay in the shed!",
        'Two alpacas from one family? Best not. Borrow a male from elsewhere.',
      ],
      Spring: [
        'Potatoes are quick money. Strawberries keep giving all Spring.',
        'Strawberries want an early start. Plant them in the first week.',
      ],
      Summer: [
        'Choclo takes its time, but I pay well for it.',
        "Ají planted now will still be giving in Fall. Don't let it go dry!",
      ],
      Fall: [
        'Quinoa season! The whole valley turns pink.',
        'Goldenberries are slow to start. After that you can hardly keep up.',
      ],
      Winter: [
        "Maca doesn't mind the frost. I do.",
        'A little muña in hot water, and Winter is not so bad.',
        "No grass till Spring. You'll want a bale of hay every night.",
      ],
      rainy: [
        "Good rain! That's your watering done for today.",
        'Leave your boots by the door, would you? I just swept.',
      ],
      night: [
        'Still up? Mind the road home, it gets dark out there.',
        'I was about to close. Oh, go on, what do you need?',
      ],
    },

    // At her counter (ui/ShopMenu.js).
    trade: {
      gift: (count, crop) => `Nothing left to plant? Take ${count} ${crop.toLowerCase()} seeds, on the house!`,
      buy: 'What do you need?',
      bought: 'Good choice. Anything else?',
      noCoins: 'Short on coins? Bring me something to sell!',
      sell: "Let's see what you've picked.",
      sold: 'Lovely. What else have you got?',
      soldLast: "And that's the last of it. A pleasure!",
      soldAll: (coins) => `${coins} coins for the lot. A pleasure!`,
      nothing: "Nothing to sell? Come back when something's ripe.",
      wool: 'Oh, let me feel that wool!',
      soldWool: 'Like a cloud. What else have you got?',
      noWool: "No wool? Take your shears to an alpaca when its coat is full.",
      back: 'Anything else I can do for you?',
    },
  },
};

// What someone says when the rancher walks up to them, and how they look saying it: a mood
// of their portrait.
export function greeting(id, { time, people }) {
  const { hello, birthday, lastDays, lastDay, lines } = PEOPLE[id];
  if (!people.hasMet(id)) return { words: hello, mood: 'happy' };
  if (time.eventsToday.some(({ villagerId }) => villagerId === id)) return { words: birthday, mood: 'happy' };

  const { season, day } = time.date;
  const calmly = (words) => ({ words, mood: 'calm' });
  const oneOf = (choices) => calmly(choices[time.absoluteDay % choices.length]);
  if (time.isNight) return oneOf(lines.night);
  if (day === CALENDAR.daysPerSeason) return calmly(lastDay(season));
  if (day >= LAST_DAYS) return calmly(lastDays(season));
  return oneOf([...lines.any, ...lines[season], ...(lines[time.weather] || [])]);
}
