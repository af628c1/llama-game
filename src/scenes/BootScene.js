// BootScene gets every texture ready, then opens the title screen.
//
// Terrain, buildings, interiors, the farm, the alpacas, the town, the title screen and the HUD
// are real pixel art, described by the JSON files in assets/. Those are fetched first, then
// every image and font they list is queued — terrain and buildings under their ids, interior
// rooms and furniture under their interior's id, crops and tools under FARM_TEX, the alpacas
// under ALPACA_TEX, the town's ground and decor under TOWN_TEX, its people under PEOPLE_TEX, the
// ranchers under RANCHER_TEX, the title screen under TITLE_TEX, HUD pieces under HUD_TEX — so
// new art listed there needs no code change here.
//
// The signposts aren't in the pack yet, so they are still drawn in code (Graphics ->
// generateTexture) at a size that matches the pack's scale. When real sprites arrive, swap a
// bake for this.load.image(<same TEX key>, ...).

import {
  ASSET_MANIFEST, INTERIORS, HUD_SPEC, FARM_SPEC, ALPACAS_SPEC, TOWN_SPEC, PEOPLE_SPEC, RANCHERS_SPEC,
  TITLE_SPEC, COIN_IMAGE, CROPS, COLORS, TEX,
} from '../config.js';
import { buildingList } from '../world/buildings.js';
import { interiorKey, interiorTex, interiorStateTex } from '../world/interiors.js';
import { FARM_TEX, cropColumns } from '../world/farmArt.js';
import { ALPACA_TEX } from '../world/alpacaArt.js';
import { TOWN_TEX } from '../world/townArt.js';
import { PEOPLE_TEX } from '../world/peopleArt.js';
import { RANCHER_TEX } from '../world/rancherArt.js';
import { TITLE_TEX } from '../world/titleArt.js';
import { HUD_TEX } from '../ui/TimePanel.js';
import GameState from '../state/GameState.js';
import { seedsInSeason } from '../state/FarmState.js';
import { genetics } from '../state/GeneticsState.js';

// How many of each of the season's seeds a game that starts on another day (?day) gets.
const SEEDS_TO_TRY = 9;

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.load.json('manifest', ASSET_MANIFEST);
    // Files added while the loader is running join the same load, so the scene only
    // moves on to create() once the art is in.
    this.load.once('filecomplete-json-manifest', (key, type, manifest) => {
      manifest.terrain.tiles.forEach(({ id, file }) => this.load.image(id, file));
      // The town's buildings wait for the manifest: any that are in both come from there.
      this.load.json('town', TOWN_SPEC);
      this.load.once('filecomplete-json-town', (k, t, town) => {
        buildingList(manifest, town).forEach(({ id, file }) => this.load.image(id, file));
        this.loadTown(town);
      });
    });
    Object.entries(INTERIORS).forEach(([id, url]) => {
      const key = interiorKey(id);
      this.load.json(key, url);
      this.load.once(`filecomplete-json-${key}`, (k, type, spec) => {
        this.load.image(interiorTex(id, 'room'), spec.room.file);
        spec.objects.forEach((o) => {
          if (o.states) {
            // One image per state; a state with no image draws nothing.
            Object.entries(o.states).forEach(([state, file]) => {
              if (file) this.load.image(interiorStateTex(id, o.id, state), file);
            });
          } else if (o.frameSize) {
            // An animation strip (the fire, the lantern): equal frames side by side.
            const [frameWidth, frameHeight] = o.frameSize;
            this.load.spritesheet(interiorTex(id, o.id), o.file, { frameWidth, frameHeight });
          } else {
            this.load.image(interiorTex(id, o.id), o.file);
          }
        });
      });
    });

    this.load.json('people', PEOPLE_SPEC);
    this.load.once('filecomplete-json-people', (key, type, { people }) => {
      Object.entries(people).forEach(([id, { sprite, portrait }]) => {
        [[PEOPLE_TEX.sprite(id), sprite], [PEOPLE_TEX.portrait(id), portrait]].forEach(([tex, art]) => {
          const [frameWidth, frameHeight] = art.frameSize;
          this.load.spritesheet(tex, art.file, { frameWidth, frameHeight });
        });
      });
    });

    this.load.json('ranchers', RANCHERS_SPEC);
    this.load.once('filecomplete-json-ranchers', (key, type, { sheets, portraits, ranchers }) => {
      const sheet = (tex, file, [frameWidth, frameHeight]) => {
        this.load.spritesheet(tex, file, { frameWidth, frameHeight });
      };
      Object.entries(ranchers).forEach(([id, files]) => {
        Object.entries(sheets.sizes).forEach(([size, { frameSize }]) => {
          sheet(RANCHER_TEX.sheet(id, size), files[size], frameSize);
        });
        sheet(RANCHER_TEX.portrait(id), files.portrait, portraits.frameSize);
      });
    });

    this.load.json('title', TITLE_SPEC);
    this.load.once('filecomplete-json-title', (key, type, { logo, planks, backdrop, layers, clouds, condor, alpacas }) => {
      const sheet = (tex, { file, frameSize: [frameWidth, frameHeight] }) => {
        this.load.spritesheet(tex, file, { frameWidth, frameHeight });
      };
      this.load.image(TITLE_TEX.logo, logo.file);
      this.load.image(TITLE_TEX.backdrop, backdrop.file);
      layers.list.forEach(({ id, file }) => this.load.image(TITLE_TEX.layer(id), file));
      Object.entries(clouds.files).forEach(([id, file]) => this.load.image(TITLE_TEX.cloud(id), file));
      sheet(TITLE_TEX.condor, condor);
      sheet(TITLE_TEX.alpacas, alpacas);
      ['low', 'tall'].forEach((height) => sheet(TITLE_TEX.plank(height), planks[height]));
    });

    this.load.image(HUD_TEX.coin, COIN_IMAGE);
    this.load.json('hud', HUD_SPEC);
    this.load.once('filecomplete-json-hud', (key, type, spec) => {
      this.load.image(HUD_TEX.panel, spec.panel.file);
      Object.entries(spec.weatherIcons).forEach(([id, icon]) => this.load.image(HUD_TEX.weather(id), icon.file));
      Object.entries(spec.eventIcons).forEach(([id, icon]) => this.load.image(HUD_TEX.event(id), icon.file));
      // Bitmap fonts, keyed by the names the spec's layout refers to them by.
      Object.entries(spec.fonts).forEach(([id, font]) => {
        if (font.files) this.load.bitmapFont(id, font.files.atlas, font.files.bmfontXml);
      });
    });

    this.load.json('farm', FARM_SPEC);
    this.load.once('filecomplete-json-farm', (key, type, { soil, crops, produce, icons, cursor }) => {
      const sheet = (tex, file, [frameWidth, frameHeight]) => {
        this.load.spritesheet(tex, file, { frameWidth, frameHeight });
      };
      sheet(FARM_TEX.soil, soil.file, soil.frameSize);
      Object.entries(crops.files).forEach(([id, file]) => sheet(FARM_TEX.crop(id), file, crops.frameSize));
      Object.entries(produce.files).forEach(([id, file]) => this.load.image(FARM_TEX.produce(id), file));
      Object.entries(icons.files).forEach(([id, file]) => this.load.image(FARM_TEX.icon(id), file));
      this.load.image(FARM_TEX.cursor, cursor.file);
    });

    this.load.json('alpacas', ALPACAS_SPEC);
    this.load.once('filecomplete-json-alpacas', (key, type, { sheets, fleece, hearts, hay, gate }) => {
      Object.entries(sheets.sizes).forEach(([size, { file }]) => this.load.image(ALPACA_TEX.sheet(size), file));
      this.load.image(ALPACA_TEX.fleece, fleece.file);
      this.load.image(ALPACA_TEX.hay, hay.file);
      [[ALPACA_TEX.hearts, hearts], [ALPACA_TEX.gate, gate]].forEach(([tex, { file, frameSize }]) => {
        const [frameWidth, frameHeight] = frameSize;
        this.load.spritesheet(tex, file, { frameWidth, frameHeight });
      });
    });

    this.load.on('loaderror', (file) => {
      console.error(`Could not load ${file.url} — is the game being served over HTTP?`);
    });
  }

  // The town's ground, decor and small moving things (assets/town.json).
  loadTown({ ground, decor, fences, effects, clockHands }) {
    const sheet = (tex, file, [frameWidth, frameHeight]) => {
      this.load.spritesheet(tex, file, { frameWidth, frameHeight });
    };
    const { grass, soft, wall, wallSide, stairs, tileSize } = ground;
    Object.entries(soft.files).forEach(([id, file]) => sheet(TOWN_TEX.ground(id), file, tileSize));
    Object.entries({ grass, wall, wallSide, stairs }).forEach(([id, { file }]) => sheet(TOWN_TEX.ground(id), file, tileSize));
    decor.list.forEach(({ id, file, size, frames }) => {
      if (frames) sheet(TOWN_TEX.decor(id), file, size);
      else this.load.image(TOWN_TEX.decor(id), file);
    });
    Object.entries(fences.kinds).forEach(([kind, { file }]) => sheet(TOWN_TEX.fence(kind), file, fences.frameSize));
    Object.entries(effects).forEach(([id, { file, frameSize }]) => sheet(TOWN_TEX.effect(id), file, frameSize));
    sheet(TOWN_TEX.clockHands, clockHands.file, clockHands.frameSize);
  }

  create() {
    this.makeSign();
    this.makeShadows();
    this.makeSpeck();
    this.checkCrops();

    // A new game: Spring 1 of Year 1, 6:00 am, with its own run of weather and nothing
    // planted. The whole of its state is kept in the registry, where every scene can reach
    // it, and is what the menu saves and loads.
    const content = { events: this.cache.json.get('hud').events.list };
    const state = new GameState(content);
    this.registry.set('state', state);
    // How well the alpacas eat counts when they are to have a cria.
    genetics.hooks.getNutritionScore = (id) => state.herd.nutritionOf(id);

    // Add ?day=31 to the URL to go straight to the ranch on another day of the year (31 is
    // Summer 1) and see what grows then. There are seeds for it in the bag, and it leaves the
    // autosave alone.
    const url = new URLSearchParams(window.location.search);
    const lookingAround = url.has('day');
    if (lookingAround) {
      const firstDay = Math.max(0, Math.floor(Number(url.get('day')) || 1) - 1);
      state.adopt(state.build({}, { ...content, firstDay }));
      state.bag.seeds = Object.fromEntries(seedsInSeason(state.time).map((id) => [id, SEEDS_TO_TRY]));
    }

    // The HUD runs for the whole game, on top of the title and then of whichever world scene
    // is showing.
    this.scene.launch('Hud', { lookingAround });
    this.scene.start(lookingAround ? 'Ranch' : 'Title');
  }

  // Catch a crop whose sheet doesn't have one look per phase (plus ripe) with a pointed
  // message, instead of drawing the wrong frames.
  checkCrops() {
    const [frameWidth] = this.cache.json.get('farm').crops.frameSize;
    Object.keys(CROPS).forEach((id) => {
      const tex = this.textures.get(FARM_TEX.crop(id));
      const columns = tex.key === FARM_TEX.crop(id) ? tex.getSourceImage().width / frameWidth : 0;
      if (columns !== cropColumns(id)) {
        console.error(`Crop '${id}' needs ${cropColumns(id)} looks (its phases, then ripe), its sheet has ${columns}`);
      }
    });
  }

  // Run draw commands on a throwaway Graphics, bake to a texture, dispose.
  bake(key, width, height, draw) {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    draw(g);
    g.generateTexture(key, width, height);
    g.destroy();
  }

  // A small wooden signpost (post + board). The label text is rendered separately in the
  // scene so it stays crisp.
  makeSign() {
    this.bake(TEX.sign, 20, 22, (g) => {
      g.fillStyle(COLORS.woodDark, 1);
      g.fillRect(9, 11, 3, 11); // post
      g.fillStyle(COLORS.woodSeam, 1);
      g.fillRect(1, 2, 18, 10); // board outline
      g.fillStyle(COLORS.wood, 1);
      g.fillRect(2, 3, 16, 8); // board
      g.fillStyle(COLORS.woodLight, 1);
      g.fillRect(2, 3, 16, 2); // top highlight
      g.fillStyle(COLORS.woodSeam, 1);
      g.fillRect(5, 6, 10, 1); // "writing"
      g.fillRect(5, 8, 7, 1);
    });
  }

  // The ovals under everyone's feet: a rancher's, for each of their sizes, which stays on the
  // ground during a hop (that is what makes the hop read as height), and the alpacas', those on
  // the title screen too.
  makeShadows() {
    const makeOval = (key, [w, h]) => this.bake(key, w, h, (g) => {
      g.fillStyle(0x000000, 1);
      for (let row = 0; row < h; row++) {
        const half = Math.round((w / 2) * Math.sqrt(1 - ((2 * row + 1) / h - 1) ** 2));
        g.fillRect(w / 2 - half, row, 2 * half, 1);
      }
    });
    Object.entries(this.cache.json.get('ranchers').sheets.sizes)
      .forEach(([size, { shadow }]) => makeOval(RANCHER_TEX.shadow(size), shadow));
    Object.entries(this.cache.json.get('alpacas').sheets.sizes).forEach(([size, { shadow, criaShadow }]) => {
      makeOval(ALPACA_TEX.shadow(size, false), shadow);
      makeOval(ALPACA_TEX.shadow(size, true), criaShadow);
    });
    makeOval(TITLE_TEX.alpacaShadow, this.cache.json.get('title').alpacas.shadow);
  }

  // A single white pixel, tinted and thrown about as crumbs of soil and drops of water.
  makeSpeck() {
    this.bake(TEX.speck, 1, 1, (g) => {
      g.fillStyle(0xffffff, 1);
      g.fillRect(0, 0, 1, 1);
    });
  }
}
