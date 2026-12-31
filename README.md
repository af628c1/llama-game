# 🦙 Alpaca Rancher

A 2D ranching game inspired by Stardew Valley, Harvest Moon, and Story of Seasons —
except you're not a farmer, you're an **alpaca rancher**.

This is **v0.11: there's a town**. Hoe a patch of an open highland ranch, plant what
the season allows, water it every day and pick it when it's ripe — or let it go dry and
lose it. Around the field are a cross-shaped dirt road, a **log-cabin farmhouse** you can
walk into and sleep in, an open **run-in shelter** (the barn) with its alpaca shed inside,
and a pond with a gravel bank. The road south leads to **town**: terraces, a plaza, shops,
houses and a fairground around a stream. A clock, a calendar and daily weather run in the top-right
corner. The game saves itself as you play, and the menu in the top-left saves and loads it
in two slots of your own. Behind the scenes the herd already exists — every alpaca with its
genes, its pedigree and its pregnancies — though nothing of it is on screen yet. The
ground, buildings, rooms and HUD come from the Andes-inspired art pack in `assets/`, and
the crops, the tools and the town were drawn to match it. Alpacas you can see, the pen, chores and the
economy are coming next (see the roadmap below).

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
| Enter / exit | Walk into the cabin's doorway or the shelter's open front |
| Go to town and back | Walk off the south end of the ranch's road, or the north end of the town's |
| Sleep        | Click the bed, then **Yes**   |
| Switch tool or seeds | `1`–`5`, or click it in the tray |
| Hoe, plant, water, pick, clear | Click a tile next to you, or `E` for the tile you're facing. Hold to keep going |
| Menu         | The button in the top-left corner, or `Esc` |
| Save / load  | Menu → **Save** or **Load** → pick a slot |

## Farming

1. **Hoe** grass into soil. Soil left empty and dry for three nights turns back to grass.
2. **Plant** a seed. The tray only offers what grows this season, and seeds are free until
   there is a shop.
3. **Water** it every day. A crop only grows on nights its soil is wet. One dry night
   leaves it wilting; **two in a row kill it**. Rain waters everything for you.
4. **Pick** it when it's ripe, with anything in hand. Some crops are gone once picked;
   others stay in the ground and ripen again, for as long as you keep watering.

The first morning of a season it doesn't grow in kills a crop, ripe or not.

| Season | Picked once              | Keeps growing back                              |
| ------ | ------------------------ | ----------------------------------------------- |
| Spring | Potato, 7 days           | Strawberry, 9 days, then every 3                |
| Summer | Choclo corn, 12 days     | Ají pepper, 11 days, then every 4 (Fall too)    |
| Fall   | Quinoa, 10 days          | Goldenberry, 12 days, then every 3              |
| Winter | Maca, 8 days             | Muña mint, 5 days, then every 2                 |

To see another season without playing up to it, add **`?day=31`** to the URL: that starts
a new game on Summer 1 (61 is Fall 1, 91 is Winter 1). It isn't autosaved, so it leaves
your own game alone.

## What's here (v0.11)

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
  glints on the water. Names come up over the shops as you get near. **No door is open
  yet**: they say so when you try them.

- **Farming**, as above. Each crop has its own look for every growing phase, plus a wilting
  and a dead version of each; soil darkens when wet and joins up with its neighbours. The
  **tool tray** at the bottom of the screen shows what you're holding, what you've picked,
  and how the crop in front of you is doing.
- A 32×22-tile ranch built from the art pack's six terrain tiles: puna grass with
  sparse wildflowers, a cross-shaped dirt road (signposted **To town** ↓ and
  **To ??? (TBD)** ↑), a bare-ground yard, a gravel bank and a **pond you can't walk into**.
- The **cabin** (top-left, with a walkway to its door) and the **run-in shelter**
  (top-right). The shelter's front is open: walk in and stand on the straw under the roof.
- A rancher you walk around in all directions, with a camera that follows you.
- **A hop that never costs momentum.** `Space` jumps with no wind-up and no landing
  pause, your speed is the same before, during and after, you can steer in mid-air, and if
  you let go of the keys you keep gliding until you land.
- **The cabin's interior.** Walk up into the doorway: the screen fades to black for a beat
  and fades back in on the room, with the rancher standing just inside the door. Bed,
  table and stool are solid and depth-sorted (walk behind the table), the fire is
  animated, and walking down through the doorway takes you back out.
- Depth-sorted buildings: you walk **behind** roofs and posts and collide only with walls.
- Buildings are drawn at 1.5× their PNG size (`BUILDING_SCALE` in `src/config.js`) so
  they are in proportion to the rancher, and the farmhouse is as big as the shops in town.
- **The shed's interior.** Walk up into the shelter's open front and the same fade takes
  you inside: hay stack, bale, broom, water basin and feed trough are solid and
  depth-sorted, the lantern flickers, and at night the shed darkens around its glow. Walk
  down onto the grass to leave.
- **Time and weather.** The board in the top-right corner shows the weekday and date,
  the year, the clock, today's weather and any festival or birthday. A day starts at
  6:00 am and moves 10 minutes every 7 seconds; a year is four 30-day seasons. Each day is
  sunny, overcast or rainy, rolled per season while you sleep (rules in `src/config.js`).
- **Sleeping.** Click the bed and answer **Yes** (mouse, or Up/Down + Enter; Esc is No):
  the screen fades out and back in on the next morning, beside the bed. Stay up until
  2:00 am and you pass out and wake at home. After 7 pm the cabin window shows the night.
- **Saving and loading.** The menu button in the top-left corner (or `Esc`) opens
  **Save** and **Load**, each with two slots that show the date, time and place of the
  save in them. A save holds the whole game exactly as it is — the day, the clock to the
  millisecond, today's and tomorrow's weather, where the rancher stands and which way
  they face (even mid-hop), the soil and every crop in it, what's been picked, what's in
  hand, and the state of everything in the rooms — and loading puts all of it back. The
  game stands still while the menu is up. Saving over a slot and loading both ask first.
  Saves are kept by the browser, for the address the game is served from: another browser,
  or another port, has its own slots. Saves from before there was farming still load.
- **Autosave.** The game saves itself, in a slot of its own: at every door, every new
  morning, every hour on its clock, and when the page is closed, refreshed or left for
  another tab. So a crash costs about an hour of the rancher's day at most: 42 seconds.
  When the page is opened again it asks whether to continue, load a slot or start a new
  game, which then replaces the autosave. The autosave is also in the menu's **Load** list.
- **The herd's genetics (no screens yet).** Every alpaca has hidden genes: Mendelian coat
  colour and fleece type, eight heritable traits from fibre fineness to hardiness, and
  recessive defects that carriers pass on unseen. Crias are born of real meiosis, relatives
  are tracked for good, and inbreeding costs fertility, health and lives. The player only
  ever learns what their records support — the "quipu" layer — and a pregnancy stays
  unknown until a spit-off test shows it. The herd lives by the game's days and is saved
  with the game. Try `genetics.help()` in the browser's dev console; the whole system is
  described in `src/genetics/README.md`.
- Crisp pixels at any window size — the camera only ever zooms by whole numbers (2×–4×).

## How it's built

- **[Phaser 3](https://phaser.io/)** game engine, vendored locally at `lib/phaser.min.js`
  so the game runs offline with no CDN dependency.
- **Vanilla ES modules** for our own code — zero build tooling.
- **Data-driven art.** `assets/manifest.json` (from the art pack) lists every terrain tile
  and building with its size, walkability, sort line and collision. `BootScene` loads
  whatever the manifest lists, and the outdoor scenes place it — so dropping in an updated pack
  needs no code change. In-engine collision tweaks live in `src/world/buildings.js`, not in
  the manifest. See `assets/README.md` for the pack's conventions.
- **The outdoor maps share one scene class**, `OutdoorScene`: buildings, doors, signs, the
  roads between maps, the camera, and passing out at 2:00 am. `RanchScene` adds the farm;
  `TownScene` adds the soft ground, the decor and the names over the doors. A road is an
  entry in a map's `EXITS`.
- **The town's paths and water have soft edges.** Its layout is one letter per tile, like
  the ranch's (`src/world/townMap.js`), and `softGround.js` picks a tile for every corner
  where four letters meet, so a path can be reshaped by typing. A capital letter is ground
  one terrace up. Buildings, decor, fences and crops are lists under the grid, in tiles.
- **The town's art** is described by `assets/town.json`. It isn't from the art pack: it was
  drawn to match it. To put finished art in the place of a building there, add it to
  `assets/manifest.json` with the same `id` (`flower_shop`, `blacksmith`, ...): art there
  is always used first. To open its door, give it a room (see the next point).
- **Interiors are data-driven too.** `assets/cabin_interior.json` describes the room: its
  images and draw order, what is solid, where you arrive, the exit, and where the door is
  on the building outside. `InteriorScene` builds any room from such a file — the cabin
  and the shed (`assets/shed_interior.json`) are the same code — so a new room is one line
  in `INTERIORS` in `src/config.js`. See `assets/CABIN_INTERIOR.md` and
  `assets/SHED_INTERIOR.md`.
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
  the rancher is and what they hold), `world` (the state of objects in rooms), `farm` (the
  soil, the crops and what's been picked, with all the rules about them), `stats` and
  `genetics` (the alpacas). Scenes and the HUD show the state; they don't own it. A day's
  weather is seeded by the day, so it never changes once rolled. A new day begins in one
  place, `GameState.nextDay()`, which is where anything that lives by the day gets its tick.
- **Genetics is pure logic** in `src/genetics/`, with no rendering in it, and the screen
  may read animals only through `quipu.getPlayerView()`. Every number is in
  `src/genetics/config.js`, and everything random comes from one seeded generator, so a
  seed — or a saved game — fixes all that follows.
- **Tests.** `npm test` runs the farming, saving, genetics and map tests on Node's built-in
  test runner (Node 20 or newer; nothing to install). The town's check that the rancher can
  walk to every door, also with any one bridge closed, and that nothing blocks a path; the
  ranch's, that its doors work and the farmhouse is in proportion to the town.
  `package.json` exists only for `npm test`: the game itself still has no dependencies and
  no build step.
- **Saving is the game state, written down.** A save file is every section's data, each
  with its own version number, as JSON in the browser's `localStorage` (one entry per
  slot; the autosave is one more, and `HudScene` decides when to write it). Loading is all
  or nothing: a slot is read and checked in full before the game changes at all, so a
  damaged save, or one from a newer version, is refused with the game left as it was. See
  *Making new things saveable* below.
- **The ranch's layout is a text grid** in `src/world/ranchMap.js` — one letter per tile
  (`g` grass, `f` flowers, `d` dirt path, `b` bare ground, `v` gravel, `w` water). Edit the
  grid to reshape the ranch; buildings are placed by an anchor tile.
- The rancher and signposts aren't in the art pack yet, so they are still drawn in code
  (`BootScene`) as placeholders. Indoors the rancher is drawn at 2×, the size the
  furniture was made for. The farm's art (`assets/farm/`) isn't from the pack either: it
  was drawn to match it.
- Add **`?debug`** to the URL to see the collision boxes and door triggers (green).

### Making new things saveable

The rule: **whatever changes during play and should still be so tomorrow lives in a
section of the game state.** Then it is saved and loaded without touching the save code or
the menu.

1. Write a section — for plain values, list the fields and what they are in a new game:

   ```js
   // src/state/PurseState.js
   import Section from './Section.js';

   export default class PurseState extends Section {
     static fields() { return { coins: 50, feedBags: 0 }; }
   }
   ```

2. Add it to `SECTIONS` in `src/state/GameState.js` (`purse: PurseState`), and use it from
   any scene as `this.registry.get('state').purse.coins`.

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
  manifest.json       # the art pack's spec: sizes, walkability, collision, palette
  cabin_interior.json # the cabin's room: layers, collision, spawn, exit, door link
  shed_interior.json  # the shed's room, same format, plus per-state images
  time_weather_hud.json # the HUD board: art, fonts, text layout, events list
  farm.json           # soil, crops, produce and tools: files and how the sheets are laid out
  town.json           # the town's ground, buildings, decor and fences: sizes, solid parts
  terrain/            # six seamless 32×32 ground tiles
  buildings/          # cabin.png (house), run_in_shelter.png (barn)
  interiors/cabin/    # room, furniture, decor and the fire strip
  interiors/shed/     # room, props, trough/basin/dung states, lantern, night tint
  farm/               # soil, a sheet per crop, picked produce, tool icons, tile cursor
  town/               # ground/ (soft edges, walls, stairs), buildings/, decor/
  ui/hud/             # the board, weather icons, event icons
  ui/fonts/           # Kantu + Kantu Small pixel fonts (bitmap and TTF)
  reference/          # the pack's 1× pictures of how things should look
src/
  main.js             # Phaser config + scene registration
  config.js           # sizes, speeds, jump, fade, zoom rules, calendar, clock, weather, crops, saves
  scenes/
    BootScene.js      # loads the art pack; starts the clock; draws the placeholder rancher
    OutdoorScene.js   # what the outdoor maps share: buildings, doors, roads, signs, camera
    RanchScene.js     # the ranch: its ground and the field
    TownScene.js      # the town: soft ground, decor, seasonal beds, names over the doors
    InteriorScene.js  # a room built from an interior spec; the bed
    HudScene.js       # the board, tool tray, menu, questions, fade and clock; save + load
  state/
    GameState.js      # the whole state of a playthrough: the list of sections; nextDay()
    Section.js        # the short way to write a section; versions and migrations
    TimeState.js      # the day, the clock and the weather
    PlayerState.js    # where the rancher is, and what is in their hand
    WorldState.js     # the state of objects in rooms (trough full or empty...)
    FarmState.js      # tilled soil, crops, what's been picked, and the rules of farming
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
    tests/            # npm test
  ui/
    TimePanel.js      # the time and weather board
    ToolTray.js       # tools, seeds and picked crops along the bottom
    ChoicePanel.js    # the panel that asks questions and shows the menu's pages
    SaveMenu.js       # the menu and the start page: the slots, "Overwrite?", "New game"
    MenuButton.js     # the menu button in the top-left corner
    Notice.js         # a few words that go away by themselves: "Autosaved"
    TagLabel.js       # a line of text on a wooden tag, for the tray's label and notices
    boardArt.js       # panels, tags and buttons cut from the board's art
    keys.js           # key presses for the UI, each counted once
    pixelText.js      # shadowed, measured text in the pack's bitmap fonts
  entities/
    Player.js         # the rancher: movement, hop, feet hitbox, y-sort depth
  world/
    ranchMap.js       # the ranch layout: tile grid, building + sign placements, roads, spawn
    townMap.js        # the town layout: the same, plus decor, fences, crops, butterflies
    buildings.js      # art specs -> placed buildings, plus in-engine collision tuning
    softGround.js     # a text grid -> soft-edged paths and water, terrace walls, stairs
    decor.js          # where decor and fences go, and which parts of them are solid
    PlaceTag.js       # the name that comes up over a door
    TownLife.js       # smoke, glints, butterflies, the town hall's clock
    townArt.js        # texture keys for the town's art
    interiors.js      # cache/texture key naming for interior art
    Field.js          # draws the soil and crops, and the flourish when they're worked
    FieldCursor.js    # which tile the rancher is working on: mouse, E and the marker
    farmArt.js        # texture keys and frame numbers for the farm's art
    rects.js          # the pack's [x0, y0, x1, y1] rectangles -> world boxes
    tests/            # npm test
```

## Roadmap

- [x] 🧬 Alpaca genetics, breeding and pedigrees (logic only)
- [ ] 🦙 Alpacas you can see, feed and pet (hunger / happiness)
- [ ] 📿 Quipu screens: herd records, pairing forecasts
- [ ] ☀️ Day/night lighting + player energy
- [ ] 🎒 Inventory + a shop to buy seeds and feed, and sell crops and wool
- [x] 🎨 Real pixel art for terrain, the house and the barn
- [x] 🏠 Walk into the cabin and the shed
- [x] 🏘️ A town to walk to
- [ ] 🚪 Rooms behind the town's doors, and people in them
- [ ] 🧹 Shed chores: take hay, fill the feeder and the water, clear the dung
- [x] 🛏️ Sleep in the bed
- [x] 🗓️ Clock, calendar and daily weather (HUD)
- [x] 🌱 Farming: seasonal and regrowing crops, watering, picking
- [ ] 🌧️ Weather you can see (rain, overcast light) — rain already waters the crops
- [ ] 🗓️ Use the wall calendar
- [ ] 🎨 Pixel-art rancher, alpacas and fences, with animations
- [ ] 🔊 Sound & music
- [x] 💾 Save / load (two slots, and an autosave)
