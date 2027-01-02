# 🦙 Alpaca Rancher

A 2D ranching game inspired by Stardew Valley, Harvest Moon, and Story of Seasons —
except you're not a farmer, you're an **alpaca rancher**.

This is **v0.16: a new farm**. The ranch has been laid out and painted anew, larger and in
proportion to the people on it: a meadow at the foot of the mountain, with a cart track, a
creek and a pond.

A small herd of alpacas lives on your ranch: out in the pen by day, in the shed by night. Pet
them, keep them in hay and water, shear them when their fleece is long, sell the wool, and
breed them for finer wool and rarer coats. Every one of them has its own genes, and passes
them on.

There's a farm to go with them: hoe a patch of the open highland, plant what the season
allows, water it every day and pick it when it's ripe — or let it go dry and lose it — then
sell it in town and buy seeds for more. Above the field is a **log-cabin farmhouse** you can
walk into and sleep in, and across the track, in the pen's top fence, an open **run-in
shelter** (the barn) with the alpaca shed inside. The track south leads to **town**: terraces,
a plaza, shops, houses and a fairground around a stream. A clock, a calendar and daily weather
run in the top-right corner. You play one of two ranchers, the game saves itself as you go,
and the menu in the top-left saves and loads it in two slots of your own.

The cabin, the shed and the HUD come from the Andes-inspired art pack in `assets/`, and so does
the design of the ranch's two buildings. The rest of the ranch, the ranchers, the alpacas, the
crops, the tools, the town with its shops and people, and the title screen were drawn to match
it. More people are coming, with more places to find them in (see the roadmap below).

## Play it

The game is plain HTML/JS with **no build step**, but it must be served over HTTP (opening
`index.html` directly with `file://` won't work because it loads ES modules).

From the project folder:

```bash
python3 -m http.server 8000
```

Then open **http://localhost:8000** in your browser.

(Any static server works — e.g. `npx serve` — if you'd rather not use Python.)

## Controls

| Action       | Keys                          |
| ------------ | ----------------------------- |
| Move         | `WASD` or Arrows              |
| Jump         | `Space`                       |
| Enter / exit | Walk into the doorway of the cabin or a shop, or the shelter's open front |
| Go to town and back | Walk off the south end of the ranch's cart track, or the north end of the town's road |
| Sleep        | Click the bed, or `E` beside it, then **Yes** |
| Talk, buy, sell, give | Click someone in a shop, or `E` in front of them |
| Read the notice board | Click it, or `E` in front of it: in the town hall, or outside beside it |
| Answer, pick from a list | Click, or `WASD` / Arrows and `E` / `Enter`. Hold to keep buying or selling. `Esc` goes back |
| Switch tool or seeds | The number keys, or click it in the tray |
| Hoe, plant, water, pick, clear | Click a tile next to you, or `E` for the tile you're facing. Hold to keep going |
| Pet an alpaca | Click it, or `E` beside it |
| Shear one    | The same, with the shears in hand (`3`) and its fleece full |
| Look at one, breed it, rename it | Once it's been petted today: click it, or `E`. Or click one that's out of reach, or Menu → **Alpacas** |
| Shed chores  | Click the hay, trough, water or dung, or `E` beside it |
| Menu         | The button in the top-left corner, or `Esc` |
| Save / load  | Menu → **Save** or **Load** → pick a slot |
| Back to the main menu | Menu → **Main menu**. The game is autosaved on the way |

## Farming

1. **Hoe** grass into soil. Soil left empty and dry for three nights turns back to grass.
2. **Plant** a seed. A new game starts with eight potato seeds and 50 coins; more seeds are
   for sale in town: crops at the general store, flowers at the flower shop. They sell what
   grows this season.
3. **Water** it every day. A crop only grows on nights its soil is wet. One dry night
   leaves it wilting; **two in a row kill it**. Rain waters everything for you.
4. **Pick** it when it's ripe, with anything in hand. Some crops are gone once picked;
   others stay in the ground and ripen again, for as long as you keep watering.
5. **Sell** what you've picked, in the shop that has its seeds.

The first morning of a season it doesn't grow in kills a crop, ripe or not. Seeds keep.

| Season | Picked once                    | Keeps growing back                                         | Flowers                                       |
| ------ | ------------------------------ | ---------------------------------------------------------- | --------------------------------------------- |
| Spring | Potato, 7 days (10 → 25)       | Strawberry, 9 days, then every 3 (40 → 20 each)            | Peruvian lily, 7 days (12 → 28)               |
| Summer | Choclo corn, 12 days (15 → 45) | Ají pepper, 11 days, then every 4, Fall too (50 → 25 each) | Sunflower, 9 days (16 → 38)                   |
| Fall   | Quinoa, 10 days (15 → 42)      | Goldenberry, 12 days, then every 3 (50 → 24 each)          | Lupine, 10 days (16 → 42)                     |
| Winter | Maca, 8 days (15 → 38)         | Muña mint, 5 days, then every 2 (45 → 11 each)             | Kantuta, 11 days, then every 4 (40 → 24 each) |

In brackets: what a seed costs, and what a picked crop sells for.

To see another season without playing up to it, add **`?day=31`** to the URL: that skips the
main menu and starts on Summer 1 (61 is Fall 1, 91 is Winter 1), with a few seeds for it. It
isn't autosaved, so it leaves your own game alone.

## Alpacas

You start with three females and a male. By day they're in the pen in front of the shelter,
and come up to the fence or the gate when they see you there. At night, and when it rains,
they're in the shed inside.

**Look after them.** Their hearts show how happy they are.

| Each day                         | Why |
| -------------------------------- | --- |
| Pet each one                     | The one thing that makes them much happier. A day without is a small step back |
| Put a bale of hay in the trough  | One feeds the whole herd for the night. They can get by on grazing, but not in the rain or in Winter; hay every night makes them well fed, which shows in their wool and their crias |
| Fill the basin                   | The water lasts two nights |
| Clear the dung                   | It piles up: leave it for two days and they mind |

**Shear them.** A fleece takes ten nights to grow, and none on a night they go hungry. You
can see it get longer. Its price at Rosa's depends on how fine it is (from Coarse to Royal),
how much of it there is, and how happy its alpaca was. Silky suri fleeces fetch half as much
again.

**Breed them**, from a female's page: with a male of your own for nothing, or for a fee with a
stud of one of the four other families. She has to be a year old, he a year and a half. It
takes more often than not, but it doesn't show. From the fifth day on a **spit-off test**
tells: if she spits at a male she is expecting, and if she sits down for him she very likely
isn't. The cria is there one morning about a season later, perhaps in a coat that neither of
its parents has. Name it as you like. Its mother rests for three seasons, and it is grown,
and ready for its first shearing, after as long.

Mind who is related to whom. Your first four mostly are, and flaws that don't show in the
parents come out in the crias of relatives: about one in five of theirs doesn't live, against
one in fourteen with an unrelated stud. A male's page says what he is to her.

## Town

Six people keep shop, at all hours for now.

| Who         | Where         | What for |
| ----------- | ------------- | -------- |
| **Rosa**    | General store | Seeds and hay. Buys your crops, and wool of any kind |
| **Mateo**   | Blacksmith    | Better tools: bronze for 300 coins, then silver for 1000. A bronze hoe or watering can works 3 tiles at once, a silver one 9. Better shears bring home 15%, then 30% more wool |
| **Jacinta** | Weaver        | Buys wool that is Medium or finer, the finest for half as much again as Rosa does. Four ponchos, from 200 coins: try one on before you buy it |
| **Pilar**   | Inn           | One meal a day, which does some good until you go to bed: you walk faster, petting counts double, or every fourth crop you pick counts twice. And the news: tomorrow's weather, what's on next, and what people say |
| **Aurelio** | Town hall     | Knows when every festival and birthday is, and has a present for you on a festival day. Keeps the notice board |
| **Marisol** | Flower shop   | Flower seeds, and buys the flowers. Ties three of yours into a bouquet, or sells one for 120 coins |

**The notice board.** Every three days someone asks for three to six of a crop that can still
ripen in time, and pays half as much again as the shops. There are three notices up at the
most. Hand in what they ask for, at the board or at Aurelio's desk, by the day it says.

**Friends.** A bouquet is a heart with whoever you give it to, one a day. Three hearts make a
friend, who asks 10% less and pays 10% more from then on. On their birthday, one bouquet does it.

## What's here (v0.16)

- **Alpacas**, as above, in 26 coats from white to black, greys and spotted ones among them,
  and two kinds of fleece: fluffy huacaya and silky suri. Each walks, grazes, lies down and
  looks about in the pen, makes way for the rancher, and looks shorn, half grown or woolly as
  its fleece grows. Happy ones come to see you. Crias are small, and stay near their mothers.
  At dusk they all walk home into the shelter.
- **The shed's chores.** Fetch a bale from the stack and carry it to the trough, fill the
  basin, sweep the dung away: the herd comes over to eat and drink.
- **The herd book**, in the menu and wherever you turn to an alpaca: its picture, hearts,
  coat, fleece, nature, parents and what it needs, and the pages to breed, test and rename it
  from. In the morning it tells what the night has brought: a cria, or a loss.
- **The main menu.** The game opens on a title screen: the ranch below the snow peaks, with
  smoke from the chimney, drifting clouds, a condor, and the ranchers out with two alpacas.
  From there you **Continue** where you left off, start a **New game**, **Load** a slot, or
  look up the **Controls**. It works with the mouse or the keys alone.
- **Two ranchers to choose from**, the woman in the straw hat and the man in the chullo. Each
  walks, hops, breathes and blinks in every direction, drawn once for the town and once,
  bigger, for the ranch and the rooms. Your choice is saved with the game. A save from before
  there was one asks when you load it.
- **Six shops and the people in them**, as above, each in a room of its own: shelves of jars
  and a cat, a forge, a loom, a fireplace with a dog in front of it, the mayor's desk, and
  buckets of flowers. Everyone has something to say about the day, the weather and the time
  of year, and a birthday. Seeds say how long they take, and whether it's too late in the
  season for them to ripen. Rosa helps out with a few if you have nothing left to plant, sell
  or spend.
- **Ponchos**, drawn on both ranchers from every side, in both sizes. What you're wearing is
  saved with the game, and Jacinta's page is where you change.
- **Coins**, on a tag under the time board. The tray counts your seeds.
- **The town**, a 47×35-tile map down the road from the ranch. The road comes in through a
  gate onto a terrace with the **general store**, the **weaver** and the town's planting
  terraces. A grand stair leads down to the **plaza**, a stepped Andean cross paved like a
  weaving, with a spitting alpaca for a fountain. A way leaves from each of its arms: to the
  **town hall**, whose clock tells the game's time; past the **inn** and over the stone
  bridge to the **blacksmith**; to the **flower shop** by the pond; and over the timber
  bridge to the houses and the show ring for the Shearing Fair. The stream runs through all
  of it, from the falls to the pond. The paths make rings, so there is always a second way
  back, and no door is more than about 8 seconds from the plaza.
- The town grows what's in season on its terraces and in a vegetable garden, further along
  as the season goes. There's smoke from the chimneys, butterflies over the flowers and
  glints on the water. Names come up over the shops as you get near. Nobody is home in the
  houses yet.
- **Farming**, as above. Each crop has its own look for every growing phase, plus a wilting
  and a dead version of each; soil darkens when wet and joins up with its neighbours. The
  **tool tray** at the bottom of the screen shows what you're holding, what you've picked,
  and how the crop in front of you is doing.
- **The ranch**, a 48×36-tile meadow at the foot of the mountain. A cart track with grass down
  its middle winds through it, from a pass that a rockfall has shut (signposted **To ???
  (TBD)**) to the gate in the old field wall (**To town**). Left of it are the **farmhouse**,
  with a bench under an old molle tree, a woodpile, flower beds and the washing out, and below
  that the open **field**, more than 200 tiles of it, with a scarecrow. Right of it is the
  alpaca **pen**, its split-rail fence closed by the **shelter**. A waterfall feeds the creek
  that runs down the east side into a **pond** with reeds and lilies, and a footbridge leads
  over it to an apacheta, a traveller's pile of stones. You can farm every patch of open
  meadow, and nowhere is more than about 13 seconds from the front door.
- The meadow is lush by the water and dry by the rock, and grass and flowers grow over the edge
  of every path. There's smoke from the chimney, butterflies over the flowers and glints on the
  water. Signposts tell where they point as you get near.
- The shelter's front is open: walk in and stand on the straw under the roof.
- A rancher you walk around in all directions, with a camera that follows you. What you walk
  behind on the ranch, a roof or a tree, turns see-through while you're there.
- **A hop that never costs momentum.** `Space` jumps with no wind-up and no landing
  pause, your speed is the same before, during and after, you can steer in mid-air, and if
  you let go of the keys you keep gliding until you land.
- **The cabin's interior.** Walk up into the doorway: the screen fades to black for a beat
  and fades back in on the room, with the rancher standing just inside the door. Bed,
  table and stool are solid and depth-sorted (walk behind the table), the fire is
  animated, and walking down through the doorway takes you back out.
- Depth-sorted buildings: you walk **behind** roofs and posts and collide only with walls.
- The ranch is drawn to the scale of the rooms, and the town at half of it, so there the
  ranchers are half as tall. On both, buildings, doors, trees and fences are in proportion to
  them: the farmhouse is as big as the shops in town.
- **The shed's interior.** Walk up into the shelter's open front and the same fade takes
  you inside: hay stack, bale, broom, water basin and feed trough are solid and
  depth-sorted, the lantern flickers, and at night the shed darkens around its glow. Walk
  down onto the grass to leave.
- **Time and weather.** The board in the top-right corner shows the weekday and date,
  the year, the clock, today's weather and any festival or birthday. A day starts at
  6:00 am and moves 10 minutes every 7 seconds; a year is four 30-day seasons. Each day is
  sunny, overcast or rainy, rolled per season while you sleep (rules in `src/config.js`).
- **Sleeping.** Click the bed, or press `E` beside it, and answer **Yes** (Esc is No):
  the screen fades out and back in on the next morning, beside the bed. Stay up until
  2:00 am and you pass out and wake at home. After 7 pm the cabin window shows the night.
- **Saving and loading.** The menu button in the top-left corner (or `Esc`) opens
  **Save** and **Load**, each with two slots that show the date, time and place of the
  save in them. A save holds the whole game exactly as it is — the day, the clock to the
  millisecond, today's and tomorrow's weather, where the rancher stands and which way
  they face (even mid-hop), the soil and every crop in it, the coins, the seeds, what's been
  picked, what's in hand, and the state of everything in the rooms — and loading puts all of
  it back. The game stands still while the menu is up. Saving over a slot and loading both
  ask first. Saves are kept by the browser, for the address the game is served from: another
  browser, or another port, has its own slots. Saves from older versions still load.
- **Autosave.** The game saves itself, in a slot of its own: at every door, every new
  morning, every hour on its clock, and when the page is closed, refreshed or left for
  another tab. So a crash costs about an hour of the rancher's day at most: 42 seconds.
  **Continue** on the main menu picks it up again; starting a new game replaces it. The
  autosave is also in the menu's **Load** list.
- **The herd's genetics.** Every alpaca has hidden genes: Mendelian coat
  colour and fleece type, eight heritable traits from fibre fineness to hardiness, and
  recessive defects that carriers pass on unseen. Crias are born of real meiosis, relatives
  are tracked for good, and inbreeding costs fertility, health and lives. The player only
  ever learns what their records support — the "quipu" layer, which is all that the herd
  book shows — and a pregnancy stays unknown until a spit-off test shows it. The herd lives by the game's days and is saved
  with the game. Try `genetics.help()` in the browser's dev console; the whole system is
  described in `src/genetics/README.md`.
- Crisp pixels at any window size — the camera only ever zooms by whole numbers (2×–4×).

## How it's built

- **[Phaser 3](https://phaser.io/)** game engine, vendored locally at `lib/phaser.min.js`
  so the game runs offline with no CDN dependency.
- **Vanilla ES modules** for our own code — zero build tooling.
- **Data-driven art.** `assets/manifest.json` (from the art pack) lists the ranch's buildings
  with their size, sort line and collision. `BootScene` loads whatever it lists, and the
  outdoor scenes place it — so dropping in an updated picture needs no code change. See
  `assets/README.md` for the pack's conventions.
- **The outdoor maps share one scene class**, `OutdoorScene`: buildings, doors, decor, fences,
  signs, the roads between maps, the camera, and passing out at 2:00 am. `RanchScene` adds the
  field and the pen; `TownScene` the planting terraces and the names over the doors. A road is
  an entry in a map's `EXITS`.
- **Both maps are text grids**, one letter per tile, in `src/world/ranchMap.js` and
  `src/world/townMap.js`. Edit one to reshape the map: nothing of the ground has to be drawn.
  Buildings, decor and fences are lists under the grid, in tiles. `BODY_SIZE` says which of the
  two sizes of rancher and alpaca a map is for.
- **The ranch's ground is painted from its grid**, once, when it is first needed
  (`src/world/ground/`). Every kind of ground — path, water, rock — becomes a shape with a soft
  outline: how far inside it each spot of the map is. `painter.js` goes by that to lay the
  meadow, lusher near the water, and then worn earth, ruts, pebbles, banks, shallows, the
  mountain's boulders, and grass and flowers over the edges. What can't be walked on follows
  the same outlines. The textures and colours are in `assets/ranch.json`, with the ranch's
  decor and fences.
- **The town's is laid with tiles that have soft edges**: `softGround.js` picks one for every
  corner where four letters meet. A capital letter is ground one terrace up.
- **The town's art** is described by `assets/town.json`. It isn't from the art pack: it was
  drawn to match it. To put finished art in the place of a building there, add it to
  `assets/manifest.json` with the same `id` (`flower_shop`, `blacksmith`, ...): art there
  is always used first. To open its door, give it a room (see the next point).
- **Interiors are data-driven too.** `assets/cabin_interior.json` describes the room: its
  images and draw order, what is solid, where you arrive, the exit, and where the door is
  on the building outside. `InteriorScene` builds any room from such a file — the cabin,
  the shed and all six shops are the same code — so a new room is one line in `INTERIORS` in
  `src/config.js`, and its door opens by itself. See `assets/CABIN_INTERIOR.md` and
  `assets/SHED_INTERIOR.md`.
- **So are people.** A room's `people` list says who is there, where they stand, and from
  where they can be talked to; `assets/people.json` lists their art (a sprite, and a portrait
  in a few moods); and `src/world/people.js` has their names and every word they say. For
  another shopkeeper, add one to each, give them `"action": "trade"`, and list what they do
  in `SERVICES` in `src/ui/ShopMenu.js`. Birthdays are in `assets/time_weather_hud.json`.
- **So are the ranchers.** `assets/ranchers.json` has their sheets: a row for each way they
  face, a column for each step, breath and blink, and the same again in the other size. Each
  poncho is another such set of rows. `RancherSprite` picks the frame, for the player and for
  the ones in the menus.
- **What the shops do is a file each**: the rules in `src/state/` (`tools.js`, `ponchos.js`,
  `meals.js`, `notices.js`, `festivals.js`, `bouquets.js`, `friends.js`), the pages in
  `src/ui/shops/`, and every number under *The town's shops* in `src/config.js`.
- **The title screen is six layers** in `assets/title.json`, each 960 pixels wide and made to
  repeat, so they fill a window of any shape. The nearer ones follow the mouse a little.
- **One drawing does for every coat.** The alpacas' sheets (`assets/alpacas/`) hold codes
  instead of colours: this is the face, this the darkest shade of the fleece.
  `assets/alpacas.json` gives every coat its colours, and `alpacaArt.js` paints the sheet the
  first time one is needed. They were drawn to stand in for finished models, and everything
  about a sheet — its frame size, rows, columns and the steps of each movement — is in that
  file, for when those come.
- **How the herd lives is in `src/state/alpacas.js`**: petting, shearing, the chores and what a
  night does, with every number in `HERD` and `WOOL` in `src/config.js`. `studs.js` next to it
  is the breeding, as far as the player can know of it. Where the animals stand, and where
  they are off to, is made up by `src/world/Herd.js` and never saved.
- **Prices are data as well**: `seedCost` and `price` of each crop in `CROPS`, and what a new
  game starts with in `START`, both in `src/config.js`. A test checks that every crop pays,
  and that the ones that keep growing back pay more over a season.
- **The HUD is the pack's too.** `assets/time_weather_hud.json` gives the board's art,
  fonts, text positions and colours, and the list of festivals and birthdays
  (`assets/TIME_WEATHER_HUD.md`). The board matches the pack's reference renders pixel for
  pixel. The *rules* — days per season, the clock, the weather odds — are the game's own
  and live in `src/config.js`; the pack's example calendar and odds are not used.
- **Crops are data.** `CROPS` in `src/config.js` gives each crop's seasons, how many nights
  each phase takes and whether it regrows; `assets/farm.json` lists its art. To add one,
  put an entry in both, with a sheet of 32×48 frames: a column per phase plus one for ripe,
  and rows for healthy, thirsty and dead. The browser console says so if they don't match.
- **One game-state object.** `src/state/GameState.js` holds everything about a
  playthrough, in sections: `time` (the day, the clock and the weather), `player` (where
  the rancher is, what they hold and wear, and what they've eaten), `world` (the state of
  objects in rooms), `farm` (the soil, the crops and what's been picked, with all the rules
  about them), `bag` (coins, seeds, bouquets and how good the tools are), `people` (whom the
  rancher has met, and their hearts), `town` (the notice board), `genetics` (the alpacas: what
  they are like, who their parents are and who is expecting), `herd` (how they are kept:
  moods, fleeces, hay and wool) and `stats`. Scenes and the HUD show the state; they don't own
  it. A day's weather is seeded by the day, so it never changes once rolled. A new day begins
  in one place, `GameState.nextDay()`, which is where anything that lives by the day gets its
  tick.
- **Genetics is pure logic** in `src/genetics/`, with no rendering in it, and the screen
  may read animals only through `quipu.getPlayerView()`. Every number is in
  `src/genetics/config.js`, and everything random comes from one seeded generator, so a
  seed — or a saved game — fixes all that follows.
- **Tests.** `npm test` runs the farming, herd, shop, menu, saving, genetics and map tests on
  Node's built-in test runner (Node 20 or newer; nothing to install). The town's check that the
  rancher can walk to every door, also with any one bridge closed, and that nothing blocks a
  path; the ranch's, that they can get to every place and every tile that can be farmed, and
  that the farmhouse is in proportion to them; the pen's, that its gate is the only way in; the
  rooms', that every door leads in and out again and that everything and everyone
  in a room can be reached; and the people's, that all they say fits next to their portrait.
  `package.json` exists only for `npm test`: the game itself still has no dependencies and
  no build step.
- **Saving is the game state, written down.** A save file is every section's data, each
  with its own version number, as JSON in the browser's `localStorage` (one entry per
  slot; the autosave is one more, and `HudScene` decides when to write it). Loading is all
  or nothing: a slot is read and checked in full before the game changes at all, so a
  damaged save, or one from a newer version, is refused with the game left as it was. See
  *Making new things saveable* below.
- Add **`?debug`** to the URL to see the collision boxes and door triggers (green).

### Making new things saveable

The rule: **whatever changes during play and should still be so tomorrow lives in a
section of the game state.** Then it is saved and loaded without touching the save code or
the menu.

1. Write a section — for plain values, list the fields and what they are in a new game:

   ```js
   // src/state/BarnState.js
   import Section from './Section.js';

   export default class BarnState extends Section {
     static fields() { return { hayBales: 4, feedBags: 0 }; }
   }
   ```

2. Add it to `SECTIONS` in `src/state/GameState.js` (`barn: BarnState`), and use it from
   any scene as `this.registry.get('state').barn.hayBales`.

That is all. Later changes keep old saves working:

- **A new field** is just added to `fields()`; a save from before it existed loads with the
  field at its new-game value. The same goes for a whole new section.
- **A field that changes name, meaning or shape**: raise the section's `version` and add a
  migration from the old one (`static migrations = { 1: (data) => ... }`, see
  `src/state/Section.js`).
- A section with more to it than plain values (like `TimeState` or `FarmState`) writes its
  own `save()` or `load()` instead.
- Things a scene owns while it runs (where the rancher is standing) are handed over at
  the moment of saving, in the scene's `savePlace()`. A new world scene needs that one
  method, and to accept `rancher` in `create()`, to be a place a game can be saved in.

### Project layout

```
index.html            # loads Phaser + the game
lib/phaser.min.js     # vendored Phaser 3
assets/
  manifest.json       # the art pack's spec: the ranch's buildings, their sizes and collision
  ranch.json          # the ranch: what its ground is painted with, its decor and fences
  cabin_interior.json # the cabin's room: layers, collision, spawn, exit, door link
  shed_interior.json  # the shed's room, same format, plus per-state images
  store_interior.json # the general store's room, same format, plus who is in it
  smithy_interior.json, weaver_interior.json, inn_interior.json,
  hall_interior.json, florist_interior.json # and the other shops'
  people.json         # the people's sprites and portraits
  ranchers.json       # the ranchers to choose from: how their sheets are laid out, ponchos and all
  title.json          # the title screen: its layers, and what moves on them
  time_weather_hud.json # the HUD board: art, fonts, text layout, events list
  alpacas.json        # the alpacas: their sheets, every coat's colours, the pen's gate
  farm.json           # soil, crops, produce and tools: files and how the sheets are laid out
  town.json           # the town's ground, buildings, decor and fences: sizes, solid parts
  terrain/            # the first ranch's six ground tiles, not used any more
  buildings/          # cabin.png (house), run_in_shelter.png (barn)
  ranch/              # ground/ (textures, flowers, boulders), decor/, fences/
  interiors/cabin/    # room, furniture, decor and the fire strip
  interiors/shed/     # room, props, trough/basin/dung states, lantern, night tint
  interiors/store/    # room, counter, shelves, seed stand, sacks, the cat
  interiors/...       # smithy, weaver, inn, hall, florist: a room and what stands in it, each
  people/             # a sprite strip and a portrait strip each
  ranchers/           # a small sheet (town), a big one (ranch, rooms) and the portraits, each
  alpacas/            # a small sheet and a big one, fleece, hay, hearts, the gate
  title/              # the landscape's layers, clouds, condor, alpacas, logo, wooden buttons
  farm/               # soil, a sheet per crop, picked produce, tile cursor, icons: tools, meals, ponchos
  town/               # ground/ (soft edges, walls, stairs), buildings/, decor/
  ui/hud/             # the board, weather icons, event icons, the coin
  ui/fonts/           # Kantu + Kantu Small pixel fonts (bitmap and TTF)
  reference/          # the pack's 1× pictures of how things should look
src/
  main.js             # Phaser config + scene registration
  config.js           # sizes, speeds, jump, fade, zoom rules, calendar, clock, weather, crops, prices, the herd, the shops, saves
  scenes/
    BootScene.js      # loads the art and makes the game state
    TitleScene.js     # the picture behind the main menu
    OutdoorScene.js   # what the outdoor maps share: buildings, doors, decor, fences, signs, roads, camera
    RanchScene.js     # the ranch: its ground, the field and the pen
    TownScene.js      # the town: its ground, seasonal beds, names over the doors, the notice board
    InteriorScene.js  # a room built from an interior spec; its people; what E and clicks do
    HudScene.js       # the board, coins, tool tray, menu, questions, talk, fade and clock; new game, save + load
  state/
    GameState.js      # the whole state of a playthrough: the list of sections; nextDay()
    Section.js        # the short way to write a section; versions and migrations
    TimeState.js      # the day, the clock and the weather
    PlayerState.js    # which rancher the player is, where they are, what is in their hand, ponchos, today's meal
    WorldState.js     # the state of objects in rooms (trough full or empty...)
    FarmState.js      # tilled soil, crops, what's been picked, and the rules of farming
    BagState.js       # coins, seeds, bouquets, and how good the tools are
    PeopleState.js    # whom the rancher has met, and who is a friend
    TownState.js      # what is on the notice board, and the last festival presents
    HerdState.js      # how the alpacas are kept: moods, fleeces, hay, wool to sell, the morning's news
    alpacas.js        # the rules of looking after them: petting, shearing, the shed, a night
    wool.js           # what a fleece is like and what it's worth
    studs.js          # breeding: who can, with whom, for how much, and what can be known of it
    names.js          # what the alpacas are called
    trade.js          # buying and selling: what's on sale and where, what's paid, seeds for the stuck
    tools.js          # better tools, and the tiles they work
    ponchos.js        # buying one, wearing it
    meals.js          # one a day, and the good it does
    notices.js        # what people ask for, and handing it in
    festivals.js      # what's coming up, and the presents
    bouquets.js       # tied or bought
    friends.js        # giving them away, and what friends ask and pay
    StatsState.js     # time played
    GeneticsState.js  # the alpacas: holds the genetics world; events, hooks, modifiers
    tests/            # npm test
  genetics/           # the herd's genetics: see its README.md
    config.js         # every tunable: traits, defects, breeding, bloodlines
    Genetics.js       # the world: registry + breeding + quipu + the daily tick
    quipu.js          # what the player knows — the only read path for the screen
    ...               # rng, genome, color, traits, defects, pedigree, breeding,
                      # modifiers, founders, serialize, events, debug
    tests/            # npm test
  save/
    SaveStore.js      # the save slots: the save file, written to and read from the browser
    SaveError.js      # what can go wrong saving or loading
  ui/
    TimePanel.js      # the time and weather board
    CoinTag.js        # a number of coins on a wooden tag
    ToolTray.js       # tools, seeds and picked crops along the bottom
    ChoicePanel.js    # the panel that asks questions, shows the menu's pages and people talking
    panelButtons.js   # its buttons: a label, a plank, a save slot's card, a rancher, a row in a shop
    nextButton.js     # which button the arrow keys go to next
    keyRows.js        # the rows of the controls page: what it does, and the keys
    Speaker.js        # someone talking: portrait, name and words
    GameMenu.js       # the main menu and the menu during play: new game, slots, "Overwrite?"
    HerdBook.js       # the pages about the alpacas: the herd, one of them, breeding, names, the news
    AlpacaCard.js     # an alpaca at the top of a page: its picture, name and hearts, and what's known of it
    alpacaText.js     # an alpaca in words: its coat, age, nature, what it needs
    NameField.js      # a name to type
    ShopMenu.js       # dealing with someone in a shop: what they say, and what each of them does
    shops/            # the pages of each: trading, smithy, weaver, inn, hall, florist
    MenuButton.js     # the menu button in the top-left corner
    Notice.js         # a few words that go away by themselves: "Autosaved"
    TagLabel.js       # a line of text on a wooden tag, for the tray's label and notices
    boardArt.js       # panels, tags, slots and buttons cut from the board's art
    itemIcon.js       # the picture of anything that's in a list or the tray: tools, seeds, crops, meals, alpacas...
    cropText.js       # "ripe in 9 days, then every 3"
    dayText.js        # "in 5 days", "Fall 23"
    toolText.js       # "Silver hoe", "turns 9 tiles into soil at once"
    keys.js           # key presses for the UI, each counted once
    pixelText.js      # shadowed, measured, wrapped text in the pack's bitmap fonts
    tests/            # npm test
  entities/
    Player.js         # the rancher the player controls: movement, hop, feet hitbox, y-sort depth
    RancherSprite.js  # a rancher as drawn: which frame for what they're doing
    Person.js         # someone from the town, standing in their place
    Alpaca.js         # an alpaca getting about: where it is, where it's going, making way
    AlpacaSprite.js   # an alpaca as drawn: which frame for what it's doing
  world/
    ranchMap.js       # the ranch layout: tile grid, buildings, pen, fences, decor, roads, spawn
    townMap.js        # the town layout: the same, plus planting terraces
    buildings.js      # art specs -> placed buildings
    ground/           # the ranch's ground: shapes with soft outlines from the grid, painted
    ranchArt.js       # texture keys for the ranch's art; has the ground painted
    farmland.js       # which tiles of the ranch can be farmed
    softGround.js     # the town's ground: soft-edged paths and water, terrace walls, stairs
    decor.js          # where decor and fences go, and which parts of them are solid
    SeeThrough.js     # roofs and trees that fade while the rancher is behind them
    people.js         # the town's people: their names and what they say, and when
    peopleArt.js      # texture keys for their art
    rancherArt.js     # texture keys for the ranchers' art; which one the player has chosen, and what they wear
    titleArt.js       # texture keys for the title screen's art
    PlaceTag.js       # the name that comes up over a door, a person or the notice board
    UseKey.js         # E, for whatever the rancher is standing at
    OutdoorLife.js    # smoke, glints, butterflies, the town hall's clock
    smoke.js          # smoke from a chimney
    Butterfly.js      # a butterfly on its rounds
    townArt.js        # texture keys for the town's art
    interiors.js      # cache/texture key naming for interior art; what's solid in a room
    Herd.js           # the alpacas in the pen or the shed: grazing, resting, going home, coming to eat
    Gate.js           # the pen's gate
    AlpacaTag.js      # the name and hearts over the alpaca at hand
    alpacaArt.js      # texture keys for their art, and painting it in every coat
    chores.js         # what there is to do in the shed
    Field.js          # draws the soil and crops, and the flourish when they're worked
    FieldCursor.js    # which tile or alpaca the rancher is turned to: mouse, E and the marker
    farmArt.js        # texture keys and frame numbers for the farm's art
    rects.js          # the pack's [x0, y0, x1, y1] rectangles -> world boxes
    tests/            # npm test
```

## Roadmap

- [x] 🧬 Alpaca genetics, breeding and pedigrees
- [x] 🦙 Alpacas you can see, feed, pet, shear and breed
- [x] 📿 A herd book
- [ ] 📿 Quipu skill: read more from the records, and pairing forecasts
- [ ] 🤝 Alpacas to buy and sell, and a shed with room for more
- [ ] ☀️ Day/night lighting + player energy
- [x] 🪙 Coins, and a store to buy seeds and sell crops
- [x] 🎒 Hay to buy and wool to sell
- [x] 🏪 Something to do in every shop: tools, ponchos, meals, notices, flowers
- [x] 🎨 Real pixel art for terrain, the house and the barn
- [x] 🏠 Walk into the cabin and the shed
- [x] 🏘️ A town to walk to
- [x] 🧑‍🌾 Six people in town, and rooms for their shops
- [ ] 🧑‍🌾 More people, once there are more places to go: Eusebio the quipu reader, Lucía the vet,
  Tomás the shearer, a breeder for each alpaca family, Fermín who fishes off the jetty, and two
  kids in the plaza. Homes and routines for all of them
- [x] 🧹 Shed chores: take hay, fill the feeder and the water, clear the dung
- [x] 🛏️ Sleep in the bed
- [x] 🗓️ Clock, calendar and daily weather (HUD)
- [x] 🌱 Farming: seasonal and regrowing crops, watering, picking
- [ ] 🌧️ Weather you can see (rain, overcast light) — rain already waters the crops
- [ ] 🗓️ Use the wall calendar
- [x] 🤠 Two ranchers to choose from
- [x] 🏔️ A main menu
- [ ] 🎨 The finished alpaca models, in the place of the stand-ins
- [ ] 🔊 Sound & music
- [x] 💾 Save / load (two slots, and an autosave)
