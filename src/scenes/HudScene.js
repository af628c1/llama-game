// Screen-space UI, run in parallel with whichever world scene is showing. Keeping it in
// its own scene (with its own un-zoomed camera) means the world cameras can zoom the
// pixel art without touching it. It shows the time and weather board, the rancher's coins,
// the tool tray (out on the ranch), the menu button and the controls hint, asks questions,
// shows people talking, and — because it outlives the world scenes and draws on top of them
// — owns the fade used for doors, for sleeping and for loading a game. It also runs the
// clock, which stands still whenever a question, a talk or the menu is up or the screen is
// faded out, and it is where a game is started, saved and loaded.
//
// The game opens at the title screen, which has the main menu on it and none of the rest.
//
// The game also saves itself, in a slot of its own: in the dark of every fade, so at every
// door and every new morning; every hour on the game's clock; and when the page is hidden,
// closed or refreshed.

import { FADE, SAVE, pickUiScale } from '../config.js';
import SaveStore from '../save/SaveStore.js';
import TimePanel from '../ui/TimePanel.js';
import CoinTag from '../ui/CoinTag.js';
import ToolTray from '../ui/ToolTray.js';
import ChoicePanel from '../ui/ChoicePanel.js';
import MenuButton from '../ui/MenuButton.js';
import Notice from '../ui/Notice.js';
import GameMenu from '../ui/GameMenu.js';
import HerdBook from '../ui/HerdBook.js';
import ShopMenu from '../ui/ShopMenu.js';
import { onPress } from '../ui/keys.js';
import { ranchers } from '../world/rancherArt.js';

// How long each of today's events is shown when there are several.
const EVENT_SWAP_MS = 4000;

// The world scene a new game starts in, and a loaded one falls back to.
const START_SCENE = 'Ranch';
const TITLE_SCENE = 'Title';

// The controls hint. A second line goes under it where there is something to do: the world
// scene's `howTo`.
const HINT = 'Alpaca Ranch — WASD / Arrows to move · Space to jump 🦙';

// The gap between the time board and the coins under it, in UI pixels.
const COINS_GAP = 3;

export default class HudScene extends Phaser.Scene {
  constructor() {
    super('Hud');
    // True from the moment the screen starts fading out until it starts fading back in.
    this.covered = false;
    // Is the game on screen one to autosave? There is none at the title, nor halfway through
    // loading one.
    this.autosaves = false;
  }

  // World scenes hold the rancher still, and start nothing new, while this is true.
  get busy() {
    return this.covered || (this.dialog && this.dialog.isOpen);
  }

  // The world scene on screen: the running scene that can say where the rancher is. There is
  // none at the title.
  get world() {
    return this.scene.manager.getScenes(true).find((scene) => typeof scene.savePlace === 'function');
  }

  create({ lookingAround = false }) {
    this.hint = this.add.text(0, 0, HINT, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: 'rgba(0,0,0,0.45)',
      padding: { x: 8, y: 5 },
    });

    // The whole game state. Its sections are replaced when a game is loaded, so they are
    // always reached through it (this.state.time), never kept.
    this.state = this.registry.get('state');
    this.store = new SaveStore(this.state);

    this.panel = new TimePanel(this, this.cache.json.get('hud'));
    this.coins = new CoinTag(this);
    this.coins.set(this.state.bag.coins);
    this.tray = new ToolTray(this, this.state);
    this.notice = new Notice(this);
    // One panel asks every question and shows the menu, the shop and the herd book. The menu
    // button is made after it, so that it stays on top and can still be clicked, to close
    // whatever is up.
    this.dialog = new ChoicePanel(this);
    this.shop = new ShopMenu(this.dialog, this.state);
    this.herdBook = new HerdBook(this.dialog, this.state, {
      onChange: () => { if (this.world.herd) this.world.herd.lookAgain(); },
    });
    this.menu = new GameMenu(this.dialog, this.store, ranchers(this), {
      save: (slot) => this.saveGame(slot),
      load: (slot, rancher) => this.loadGame(slot, rancher),
      start: (rancher) => this.startGame(rancher),
      autosave: () => this.autosaves && this.autosave(),
      leave: () => this.leaveGame(),
      showHerd: (back) => this.herdBook.openList(back),
    });
    this.menuButton = new MenuButton(this, () => this.toggleMenu());
    // Esc backs out of whatever is up, or opens the menu.
    onPress(this, ['ESC'], () => {
      if (this.dialog.isOpen) this.dialog.cancel();
      else this.toggleMenu();
    });
    this.shown = '';

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.refreshPanel();

    this.autosaveOnLeaving();
    if (!lookingAround) {
      this.cameras.main.fadeIn(FADE.openMs, 0, 0, 0);
      this.menu.openTitle();
    }
  }

  layout() {
    const { width, height } = this.scale.gameSize;
    const scale = pickUiScale(width, height);
    this.panel.place(width, scale);
    this.placeCoins();
    this.tray.place(width, height, scale);
    this.dialog.place(width, height, scale);

    // The menu button keeps the board's distance from the corner. The hint sits beside it,
    // and notices come up below both.
    const button = this.menuButton.place(this.cache.json.get('hud').art.screenMargin, scale);
    this.hint.setPosition(button.right + 8, button.top);
    const below = Math.max(button.bottom, this.hint.getBounds().bottom);
    this.notice.place(button.left, below + 8, scale);
  }

  // The coins hang from the time board's lower right corner.
  placeCoins() {
    const { root, width } = this.panel;
    const scale = root.scaleX;
    this.coins.root.setScale(scale).setPosition(
      root.x + (width - this.coins.width) * scale,
      root.y + (this.panel.height + COINS_GAP) * scale,
    );
  }

  update(time, delta) {
    const inGame = Boolean(this.world);
    [this.panel.root, this.coins.root, this.menuButton.image, this.hint].forEach((part) => part.setVisible(inGame));
    if (inGame && !this.busy) {
      this.runClock(delta);
      this.herdBook.tellNews(); // in the morning, if there is any
    }
    this.dialog.update(delta);
    this.refreshPanel();
    this.refreshCoins(delta);
    this.showHowTo();
    const onRanch = this.scene.isActive('Ranch'); // which is what the tools are for
    this.tray.setVisible(onRanch);
    if (onRanch) this.tray.refresh();
  }

  // Count up or down to what the rancher has; but what a loaded game brings is just there.
  refreshCoins(delta) {
    const { coins } = this.state.bag;
    if (coins === this.coins.shown) return;
    if (this.covered) this.coins.set(coins);
    else this.coins.countTo(coins, delta);
    this.placeCoins();
  }

  showHowTo() {
    const { world } = this;
    const text = world && world.howTo ? `${HINT}\n${world.howTo}` : HINT;
    if (this.hint.text === text) return;
    this.hint.setText(text);
    this.layout(); // notices come up below the hint
  }

  // A page doesn't always get to save when it is left: a crash, or the computer shutting
  // down, comes without a word. So the game is autosaved every hour on its clock as well.
  runClock(delta) {
    const { time, stats } = this.state;
    const { hour } = time;
    time.tick(delta);
    stats.playedMs += delta;
    if (this.autosaves && time.hour !== hour) this.autosave();
  }

  // Redraw the board only when something on it has changed.
  refreshPanel() {
    const { time, stats } = this.state;
    const events = time.eventsToday;
    const event = events.length
      ? events[Math.floor(stats.playedMs / EVENT_SWAP_MS) % events.length]
      : null;
    const view = {
      weather: time.weather,
      date: time.dateText,
      year: time.yearText,
      clock: time.clockText,
      event,
    };
    const signature = JSON.stringify(view);
    if (signature === this.shown) return;
    this.shown = signature;
    this.panel.render(view);
  }

  // Ask a yes/no question in the middle of the screen. `onYes` runs on Yes; Esc is No.
  confirm(question, onYes) {
    if (this.busy) return;
    this.dialog.show({ title: question, buttons: [{ label: 'Yes', onPick: onYes }, { label: 'No' }] });
  }

  // The rancher walks up to a shopkeeper (their id in world/people.js).
  trade(keeper) {
    if (!this.busy) this.shop.open(keeper);
  }

  // The rancher reads the town's notice board.
  readNotices() {
    if (!this.busy) this.shop.openBoard();
  }

  // The rancher has a good look at one of their alpacas (its id).
  showAlpaca(id) {
    if (!this.busy) this.herdBook.open(id);
  }

  // The menu button: close whatever is up, or open the menu.
  toggleMenu() {
    if (this.dialog.isOpen) this.dialog.dismiss();
    else if (!this.covered) this.menu.open();
  }

  // Write the game into a save slot, exactly as it is at this moment. Throws a SaveError
  // if it can't be done.
  saveGame(slot) {
    this.state.player.place = this.world.savePlace();
    this.store.save(slot);
  }

  // Save the game in its own slot. Whatever goes wrong here must not stop the game, so
  // nothing is thrown. Returns whether it worked.
  autosave() {
    try {
      this.saveGame(SAVE.auto);
      return true;
    } catch (e) {
      console.error('Could not autosave:', e.kind || e, e.cause || '');
      return false;
    }
  }

  // Save when a fade has brought the rancher somewhere: through a door, or to a new
  // morning. It is still dark, so the moment it takes doesn't show.
  autosaveOnArriving() {
    if (this.autosaves) this.notice.show(this.autosave() ? 'Autosaved' : 'Autosave failed');
  }

  // Save when the page is hidden (another tab, another app), closed or refreshed, so that
  // a day in the field without a single door isn't lost. A page that was hidden already has
  // been saved, and by now another tab may have saved a newer game: leave that alone.
  autosaveOnLeaving() {
    const save = () => this.autosaves && this.autosave();
    document.addEventListener('visibilitychange', () => document.hidden && save());
    window.addEventListener('pagehide', () => !document.hidden && save());
  }

  // Start a new game, with the rancher the player has chosen.
  startGame(rancher) {
    this.play(this.state.build({}), rancher);
  }

  // Switch over to the game in a save slot. `rancher` is for one that doesn't say who the
  // player is. Throws a SaveError — before anything has changed — if the slot can't be loaded.
  loadGame(slot, rancher) {
    this.play(this.store.load(slot).sections, rancher);
  }

  // Fade over to a game: its state, made by GameState.build().
  play(sections, rancher) {
    if (rancher) sections.player.look = rancher;
    this.autosaves = false; // until that game is on screen
    this.fadeThrough(() => {
      this.state.adopt(sections);
      const { scene, data, rancher: saved } = this.placeToStart();
      this.changeScene(scene, { ...data, rancher: saved });
    }, FADE.holdMs, () => { this.autosaves = true; });
  }

  // Leave the game for the title screen.
  leaveGame() {
    this.autosaves = false;
    this.fadeThrough(() => {
      this.notice.hide();
      this.changeScene(TITLE_SCENE);
    }, FADE.holdMs, () => this.menu.openTitle());
  }

  // Put another scene behind the HUD in the place of the one that is there.
  changeScene(scene, data) {
    (this.world || this.scene.get(TITLE_SCENE)).scene.start(scene, data);
  }

  // Where the game just loaded puts the rancher. If its scene or room is one this version
  // of the game doesn't have, they start where a new game does.
  placeToStart() {
    const { place } = this.state.player;
    const scene = place && this.scene.get(place.scene);
    const known = scene && typeof scene.savePlace === 'function'
      && (!scene.canStart || scene.canStart(place.data));
    return known ? place : { scene: START_SCENE, data: {} };
  }

  // Fade the whole screen to black, run `swap` (which changes what is behind it) while
  // nothing can be seen, stay black for a beat, then run `arrive` and fade back in.
  fadeThrough(swap, holdMs = FADE.holdMs, arrive = () => this.autosaveOnArriving()) {
    if (this.covered) return;
    this.covered = true;

    const cam = this.cameras.main;
    cam.once('camerafadeoutcomplete', () => {
      swap();
      this.time.delayedCall(holdMs, () => {
        arrive();
        this.covered = false;
        cam.fadeIn(FADE.inMs, 0, 0, 0);
      });
    });
    cam.fadeOut(FADE.outMs, 0, 0, 0);
  }
}
