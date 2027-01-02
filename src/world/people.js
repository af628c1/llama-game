// The people of the town: what they are called and what they say. How they look is in
// assets/people.json, and where they stand is in the spec of the room they are in.
//
// Words are kept short: next to a portrait there is room for three lines (ui/Speaker.js),
// which a test checks.

import { CALENDAR } from '../config.js';

// From this day on, a season is as good as over.
const LAST_DAYS = CALENDAR.daysPerSeason - 4;

// Everyone has:
//   hello      the first time they meet
//   birthday   on theirs, which the calendar has (assets/time_weather_hud.json)
//   festivals  on a festival day, by its id in the calendar
//   lastDays, lastDay   as a season ends
//   lines      otherwise one of these a day: `any`, and what fits the season and the weather.
//              After dark, one of `night`
//   bouquet    when they are given one: `thanks`, `friend` if it makes them one, and `birthday`
//   trade      what they say as they do business (ui/ShopMenu.js and ui/shops/)
export const PEOPLE = {
  rosa: {
    name: 'Rosa',
    hello: "The new rancher! I'm Rosa. I sell seeds and hay, and buy your crops and wool.",
    birthday: "It's my birthday! There's cake behind the blankets, if the cat left any.",
    lastDays: (season) => `${season} is nearly over. Mind what you plant now.`,
    lastDay: (season) => `It's the last day of ${season}. Pick what's ripe before tonight!`,
    festivals: {
      shearing_fair: "Shearing Fair! I've sold more string today than all year.",
      pukllay: 'Happy Carnival! If you must throw flour, buy it here first.',
      inti_raymi: 'Happy Inti Raymi! Even the cat went out to see the sun.',
      pachamama_day: "Pachamama Day. I put my best seeds aside for her, every year.",
    },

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

    bouquet: {
      thanks: "For me? They're going right here on the counter. Cat, no!",
      friend: "You spoil me. From now on you get my price for friends!",
      birthday: 'You remembered! Friends get a better price here, you know.',
    },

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

  mateo: {
    name: 'Mateo',
    hello: "Mateo. I make good tools better. Bring coins, and mind the sparks.",
    birthday: "It's my birthday. Nobody told the forge, so here I am.",
    lastDays: (season) => `${season} is almost done. Good time to get your tools seen to.`,
    lastDay: (season) => `Last day of ${season}. Your hoe has work tomorrow.`,
    festivals: {
      shearing_fair: 'Shearing Fair! I sharpened forty pairs of shears. Forty.',
      pukllay: 'Somebody threw flour into my forge. Happy Carnival.',
      inti_raymi: 'Festival of the Sun. Finally, somebody hotter than my forge.',
      pachamama_day: 'All my iron came out of the ground once. Today I say thank you.',
    },
    lines: {
      any: [
        'Bronze is a good start. Silver is for when you mean it.',
        "Three tiles with one swing. That's what a good hoe does.",
        'A sharp pair of shears leaves no wool behind.',
        'Start with the watering can. Your back will thank me.',
        'I made a llama a bell once. Now I hear it everywhere.',
        'The anvil is heavier than it looks. And it looks heavy.',
      ],
      Spring: ['Everybody digs in Spring. Everybody breaks something, too.'],
      Summer: ["Summer, next to a forge. Don't ask how I am."],
      Fall: ["Fall is quiet. I make nails. You'd be amazed how many nails."],
      Winter: ['Best place in town in Winter: right next to this fire.'],
      rainy: ['Rain on a hot roof. I like that sound.'],
      night: ['I work late. The fire decides when we stop.'],
    },
    bouquet: {
      thanks: "Flowers? In a smithy? ...I'll find a bucket for them.",
      friend: "You're all right. You get my price for friends now.",
      birthday: 'You remembered. Huh. Friends pay less here. Get used to it.',
    },
    trade: {
      tools: 'Which one goes in the fire?',
      upgraded: (tool) => `There. One ${tool.toLowerCase()}. Feel the difference?`,
      best: 'All silver. I have nothing left to teach them.',
      noCoins: 'Good metal costs. Sell some wool and come back.',
      back: "Anything else? The iron's getting cold.",
    },
  },

  jacinta: {
    name: 'Jacinta',
    hello: "I'm Jacinta, and I weave. Bring me fine wool: I pay more than Rosa.",
    birthday: "It's my birthday! I wove myself a present. It's a blanket again.",
    lastDays: (season) => `${season} is nearly used up, like the end of a good skein.`,
    lastDay: (season) => `The last day of ${season}. I weave one red thread for each.`,
    festivals: {
      shearing_fair: 'Shearing Fair! So much wool, and only two hands.',
      pukllay: 'Carnival! Wear something you can wash. So not a poncho.',
      inti_raymi: 'I wove the sun for Inti Raymi. Gold thread, three weeks.',
      pachamama_day: 'For Pachamama I bury a bit of every color I dyed this year.',
    },
    lines: {
      any: [
        'The finer the wool, the more I pay. Royal wool makes me dance.',
        'Breed fine with fine. The crias will be softer than both.',
        'Coarse wool is for ropes. Rosa will take it.',
        'Red is from beetles, yellow from flowers, and blue from patience.',
        'The guinea pigs listen while I weave. They have opinions.',
        "You can feel it in the wool when an alpaca is happy.",
      ],
      Spring: ["Spring wool is the cleanest. That doesn't make it clean."],
      Summer: ['Wash wool in Summer. It dries before you turn around.'],
      Fall: ['I dye in Fall, when the hills show me how it is done.'],
      Winter: ["Nobody asks what a poncho costs when it's snowing."],
      rainy: ['Listen to that rain. The loom keeps time with it.'],
      night: ["I shouldn't weave by candlelight. Just one more row."],
    },
    bouquet: {
      thanks: 'Oh! That pink would make a lovely dye. I mean: thank you.',
      friend: 'I keep my best prices for friends. That means you, now.',
      birthday: "Flowers, today! You're a friend, and friends get better prices.",
    },
    trade: {
      wool: 'Let me hold it up to the light.',
      soldWool: 'Oh, this will be a shawl. What else have you got?',
      soldLast: "That's all? My fingers can hardly wait.",
      soldAll: (coins) => `${coins} coins for all of it. My fingers can hardly wait.`,
      noWool: 'No wool today? Then sit down and look around.',
      coarse: 'This is too coarse for my loom. Rosa will take it.',
      ponchos: 'All woven right here. Which one calls you?',
      tryOn: 'Go on, try it on.',
      boughtPoncho: 'It was made for you. I just did not know it yet.',
      putOn: 'There. That suits you.',
      takenOff: 'Your own clothes again? They have their charm.',
      back: 'What else would you like to see?',
    },
  },

  pilar: {
    name: 'Pilar',
    hello: "I'm Pilar! Sit, sit. I cook, I pour, and I hear everything.",
    birthday: "It's my birthday, so tonight somebody else does the dishes!",
    lastDays: (season) => `${season} is almost over. It's all they talk about in here.`,
    lastDay: (season) => `The last night of ${season}! I'm making soup for everyone.`,
    festivals: {
      shearing_fair: 'Shearing Fair! Every bed is taken, and there is wool in the soup.',
      pukllay: 'Happy Carnival! Wipe the flour off before you sit, please.',
      inti_raymi: 'Inti Raymi! We were up before the sun to welcome it.',
      pachamama_day: 'Today the first spoonful goes to Pachamama. Then you.',
    },
    lines: {
      any: [
        'Nobody works well on an empty stomach. Not even you.',
        "The dog has the spot by the hearth. You'd have to be quicker.",
        "Have a hot api in the morning and you'll run all day.",
        'Big harvest today? Have the locro first. Trust me.',
        'Off to see your alpacas? They love the smell of humitas.',
        'Have a bite, and then tell me everything.',
      ],
      Spring: ['Spring means new potatoes. And new gossip.'],
      Summer: ['Too hot for soup? It is never too hot for soup.'],
      Fall: ['Squash season! You can tell by the locro. And by my arms.'],
      Winter: ['Come in, come in, and shut the door! Api for the cold?'],
      rainy: ["Rain brings them all in here. I'm not complaining."],
      night: ['The kitchen is still warm. What can I get you?'],
    },
    bouquet: {
      thanks: 'For my tables? Oh, you! Everyone will ask who brought them.',
      friend: "You're family now. Family pays less. And does the dishes.",
      birthday: "Flowers on my birthday! That's it: you get my price for friends.",
    },
    trade: {
      meals: 'What will it be? Only one a day, I want you hungry tomorrow.',
      eaten: "Good, hm? You'll feel that until you go to bed.",
      full: "You've had yours today! Come back hungry tomorrow.",
      noCoins: 'No coins? Go and sell something, then come and eat.',
      back: 'Anything else?',
      // What is new in town: tomorrow's weather, what is on next, and then whatever she knows.
      // `when` is 'today', 'tomorrow' or 'in 5 days'.
      weather: {
        sunny: 'Clear sky tomorrow, they say. Your crops will be thirsty.',
        overcast: "Clouds tomorrow, but no rain. Don't put the can away.",
        rainy: "Rain tomorrow. My knee is never wrong. Got some hay in the shed?",
      },
      event: (name, when) => `${name} is ${when}! Nobody talks about anything else.`,
      hints: [
        "Jacinta pays more than Rosa for fine wool. You didn't hear it from me.",
        'Three bouquets, and anyone here is your friend. Friends pay less.',
        "On a birthday, one bouquet is enough. The mayor has all the dates.",
        'See the board by the town hall? People pay well for what they need.',
        'The mayor has something for you on every festival day. Go and see!',
        'Marisol ties you a bouquet from three of your own flowers, for free.',
        "Mateo's silver hoe does nine tiles at once. I've seen it. Nine!",
        "An alpaca lets you shear it every ten days. It won't say thank you.",
      ],
    },
  },

  aurelio: {
    name: 'Aurelio',
    hello: "Welcome! I'm Aurelio, the mayor. Festivals, notices, handshakes: that's me.",
    birthday: "It's my birthday! I have a speech ready. Shall I? ...No? Very well.",
    lastDays: (season) => `${season} ends soon. It is in the calendar. I wrote the calendar.`,
    lastDay: (season) => `The last day of ${season}! I declare it a good one.`,
    festivals: {
      shearing_fair: 'A fine Shearing Fair! Do have a look around the plaza.',
      pukllay: 'Carnival! There is flour in my hat. I do not wish to talk about it.',
      inti_raymi: 'The sun came up for us again. I take no credit. Well, a little.',
      pachamama_day: 'Today we thank the earth. I kept my speech short, for her.',
    },
    lines: {
      any: [
        'People put up notices when they need something. They pay well.',
        'Come and see me on a festival day. The town has a gift for you.',
        'The tower clock is right. Twice a day, for certain.',
        'The alpaca in the painting? My grandmother had it. Difficult animal.',
        'A town is its people. And its paperwork. But mostly its people.',
        'I shake every hand. It is in the rules. I wrote the rules.',
      ],
      Spring: ['Spring! The year begins, and so does the paperwork.'],
      Summer: ['In Summer I hold meetings in the shade. They last longer.'],
      Fall: ['The valley turns gold in Fall. I had nothing to do with it.'],
      Winter: ['We keep the stove on all Winter. You may stand next to it.'],
      rainy: ['Rain! Good for the crops, bad for the flags.'],
      night: ['A mayor never sleeps. Well. He naps.'],
    },
    bouquet: {
      thanks: 'Flowers for the town hall? I shall put it in the minutes.',
      friend: 'In the name of the town: you are my friend. It is official.',
      birthday: 'For me? I... thank you. I had a speech for this, too.',
    },
    trade: {
      presents: {
        shearing_fair: 'Happy Shearing Fair! Ten bales of hay, from all of us to you.',
        pukllay: "Happy Carnival! Two bouquets for you. They're for giving away.",
        inti_raymi: 'Happy Inti Raymi! The town has a gift for you: 100 coins.',
        pachamama_day: (count, crop) => `Pachamama Day! ${count} ${crop.toLowerCase()} seeds for you, to put in the ground.`,
      },
      events: 'I know every date by heart. Ask me about one.',
      about: {
        shearing_fair: 'Wool, songs, and hay for everyone. Come and see me that day.',
        pukllay: 'Carnival! Flour, water and flowers. Wear something old.',
        inti_raymi: 'We thank the sun, and it always comes out for it. Always.',
        pachamama_day: 'We give something back to the earth that day. Come for seeds.',
      },
      aboutBirthday: (name) => `${name}'s day! One bouquet then, and you have a friend.`,
      aboutMine: "Ah, that one is mine. I'm told one bouquet is customary.",
      notices: 'Here is what people are asking for. Can you help?',
      noNotices: 'Nobody needs anything today. Come back in a few days.',
      notYet: (missing, date) => `${missing} more to go. There is time until ${date}.`,
      handedIn: (name, coins) => `I'll take it to ${name} myself. Here are your ${coins} coins!`,
      back: 'What else can the town do for you?',
    },
  },

  marisol: {
    name: 'Marisol',
    hello: "I'm Marisol! Grow my flowers, and bring them back when they bloom.",
    birthday: "It's my birthday, and everyone brings me flowers. I love it!",
    lastDays: (season) => `The ${season} flowers are nearly done. Don't plant too late!`,
    lastDay: (season) => `Last day of ${season}! Cut what's in bloom before tonight.`,
    festivals: {
      shearing_fair: 'Shearing Fair! I put a flower behind every alpaca ear.',
      pukllay: 'Happy Carnival! This is the one day I run out of petals.',
      inti_raymi: 'Inti Raymi! Gold flowers for the sun, all over town.',
      pachamama_day: 'For Pachamama I plant one, and never pick it.',
    },
    lines: {
      any: [
        'Three of your own flowers make a bouquet. I tie it for free.',
        'A bouquet for a friend beats one for the window.',
        'Kantutas look like little bells. I always listen, just in case.',
        'Flowers want what crops want: water, every single day.',
        'The butterflies come in on their own. I never charge them.',
        "Talk to your flowers. They don't answer, but they lean in.",
      ],
      Spring: ['Peruvian lilies in Spring! They last and last in a vase.'],
      Summer: ['Sunflowers! They turn their heads when I walk by. Almost.'],
      Fall: ['Lupines in Fall: the whole hillside goes purple.'],
      Winter: ["Kantutas bloom in the cold. That's why I love them best."],
      rainy: ['Rain! I put all the pots outside. Look how happy they are.'],
      night: ['Shh, half of them are asleep. What can I do for you?'],
    },
    bouquet: {
      thanks: 'Somebody brings ME flowers? I think I might cry.',
      friend: "You're a true friend! And friends get better prices.",
      birthday: 'The best bouquet today! From now on you get my price for friends.',
    },
    trade: {
      buy: 'This is what does well at this time of year.',
      bought: 'That one will be lovely! Another?',
      noCoins: 'Flowers can wait. Come back when you have the coins!',
      sell: 'Oh, did you bring me some? Let me smell!',
      sold: 'Gorgeous. Are there more?',
      soldLast: 'And that was the last one. Thank you!',
      soldAll: (coins) => `${coins} coins for all of them. My window will be so pretty!`,
      nothing: 'No flowers yet? They bloom when they are ready.',
      bouquets: 'Shall I tie your own flowers, or is it one of mine?',
      tied: 'There! Somebody is going to be very happy with that.',
      back: 'What else can I do for you?',
    },
  },
};

// Whose birthday it is, if an event of the calendar is one.
export const birthdayOf = ({ villagerId }) => (villagerId && PEOPLE[villagerId] ? villagerId : null);

// What someone says when the rancher walks up to them, and how they look saying it: a mood
// of their portrait.
export function greeting(id, { time, people }) {
  const { hello, birthday, festivals, lastDays, lastDay, lines } = PEOPLE[id];
  const gladly = (words) => ({ words, mood: 'happy' });
  const calmly = (words) => ({ words, mood: 'calm' });
  if (!people.hasMet(id)) return gladly(hello);

  const { eventsToday } = time;
  if (eventsToday.some((event) => birthdayOf(event) === id)) return gladly(birthday);
  const festival = eventsToday.find((event) => festivals[event.id]);
  if (festival) return gladly(festivals[festival.id]);

  const { season, day } = time.date;
  const oneOf = (choices) => calmly(choices[time.absoluteDay % choices.length]);
  if (time.isNight) return oneOf(lines.night);
  if (day === CALENDAR.daysPerSeason) return calmly(lastDay(season));
  if (day >= LAST_DAYS) return calmly(lastDays(season));
  return oneOf([...lines.any, ...lines[season], ...(lines[time.weather] || [])]);
}
