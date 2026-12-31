# 🦙 Alpaca Rancher

A 2D ranching game inspired by Stardew Valley, Harvest Moon, and Story of Seasons —
except you're not a farmer, you're an **alpaca rancher**.

This is **v0.7: the first crops**. Hoe a patch of an open highland ranch, plant what the
season allows, water it every day and pick it when it's ripe — or let it go dry and lose
it. Around the field are a cross-shaped dirt road, a **log-cabin farmhouse** you can walk
into and sleep in, an open **run-in shelter** (the barn) with its alpaca shed inside, and
a pond with a gravel bank. A clock, a calendar and daily weather run in the top-right
corner. The ground, buildings, rooms and HUD come from the Andes-inspired art pack in
`assets/`, and the crops and tools were drawn to match it. Alpacas, the pen, chores and
the economy are coming next (see the roadmap below).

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
| Sleep        | Click the bed, then **Yes**   |
| Switch tool or seeds | `1`–`5`, or click it in the tray |
| Hoe, plant, water, pick, clear | Click a tile next to you, or `E` for the tile you're facing. Hold to keep going |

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
the game on Summer 1 (61 is Fall 1, 91 is Winter 1). There is no saving yet, so refreshing
the page starts over.

## What's here (v0.7)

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
  they are in proportion to the rancher.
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
- Crisp pixels at any window size — the camera only ever zooms by whole numbers (2×–4×).

## How it's built

- **[Phaser 3](https://phaser.io/)** game engine, vendored locally at `lib/phaser.min.js`
  so the game runs offline with no CDN dependency.
- **Vanilla ES modules** for our own code — zero build tooling.
- **Data-driven art.** `assets/manifest.json` (from the art pack) lists every terrain tile
  and building with its size, walkability, sort line and collision. `BootScene` loads
  whatever the manifest lists, and `RanchScene` places it — so dropping in an updated pack
  needs no code change. In-engine collision tweaks live in `src/world/buildings.js`, not in
  the manifest. See `assets/README.md` for the pack's conventions.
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
- **Game state is kept apart from drawing.** `src/state/TimeState.js` holds the day, the
  clock and the weather (a day's weather is seeded by the day, so it never changes once
  rolled). `src/state/FarmState.js` holds the soil, the crops and what's been picked, and
  all the rules about them. Whatever should happen overnight adds itself to
  `TimeState.onNewDay`.
- **The layout is a text grid** in `src/world/ranchMap.js` — one letter per tile
  (`g` grass, `f` flowers, `d` dirt path, `b` bare ground, `v` gravel, `w` water). Edit the
  grid to reshape the ranch; buildings are placed by an anchor tile.
- The rancher and signposts aren't in the art pack yet, so they are still drawn in code
  (`BootScene`) as placeholders. Indoors the rancher is drawn at 2×, the size the
  furniture was made for. The farm's art (`assets/farm/`) isn't from the pack either: it
  was drawn to match it.
- Add **`?debug`** to the URL to see the collision boxes and door triggers (green).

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
  terrain/            # six seamless 32×32 ground tiles
  buildings/          # cabin.png (house), run_in_shelter.png (barn)
  interiors/cabin/    # room, furniture, decor and the fire strip
  interiors/shed/     # room, props, trough/basin/dung states, lantern, night tint
  farm/               # soil, a sheet per crop, picked produce, tool icons, tile cursor
  ui/hud/             # the board, weather icons, event icons
  ui/fonts/           # Kantu + Kantu Small pixel fonts (bitmap and TTF)
  reference/          # the pack's 1× pictures of how things should look
src/
  main.js             # Phaser config + scene registration
  config.js           # sizes, speeds, jump, fade, zoom rules, calendar, clock, weather, crops
  scenes/
    BootScene.js      # loads the art pack; starts the clock; draws the placeholder rancher
    RanchScene.js     # ground, buildings, doors, the field, collision, depth sorting, camera
    InteriorScene.js  # a room built from an interior spec; the bed
    HudScene.js       # the board, the tool tray, questions, the fade, and the ticking clock
  state/
    TimeState.js      # the day, the clock and the weather
    FarmState.js      # tilled soil, crops, what's been picked, and the rules of farming
  ui/
    TimePanel.js      # the time and weather board
    ToolTray.js       # tools, seeds and picked crops along the bottom
    ConfirmDialog.js  # the yes/no question box
    board.js          # cuts panels and tags of any size out of the pack's board
    pixelText.js      # shadowed, measured text in the pack's bitmap fonts
  entities/
    Player.js         # the rancher: movement, hop, feet hitbox, y-sort depth
  world/
    ranchMap.js       # the ranch layout: tile grid, building + sign placements, spawn
    buildings.js      # manifest -> placement specs, plus in-engine collision tuning
    interiors.js      # cache/texture key naming for interior art
    Field.js          # draws the soil and crops, and the flourish when they're worked
    FieldCursor.js    # which tile the rancher is working on: mouse, E and the marker
    farmArt.js        # texture keys and frame numbers for the farm's art
    rects.js          # the pack's [x0, y0, x1, y1] rectangles -> world boxes
```

## Roadmap

- [ ] 🦙 Alpacas you can feed and pet (hunger / happiness)
- [ ] ☀️ Day/night lighting + player energy
- [ ] 🎒 Inventory + a shop to buy seeds and feed, and sell crops and wool
- [x] 🎨 Real pixel art for terrain, the house and the barn
- [x] 🏠 Walk into the cabin and the shed
- [ ] 🧹 Shed chores: take hay, fill the feeder and the water, clear the dung
- [x] 🛏️ Sleep in the bed
- [x] 🗓️ Clock, calendar and daily weather (HUD)
- [x] 🌱 Farming: seasonal and regrowing crops, watering, picking
- [ ] 🌧️ Weather you can see (rain, overcast light) — rain already waters the crops
- [ ] 🗓️ Use the wall calendar
- [ ] 🎨 Pixel-art rancher, alpacas and fences, with animations
- [ ] 🔊 Sound & music
- [ ] 💾 Save / load
