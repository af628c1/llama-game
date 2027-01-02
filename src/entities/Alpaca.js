// An alpaca getting about: where its feet are, what it is doing and where it is going. It
// does as it is told (by world/Herd.js), except that it makes way for the rancher by itself.
// Nothing in here draws; that is AlpacaSprite's.

const facingAlong = (dx, dy) => {
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
};

// The ground is seen at a slant: a step up or down the screen is a longer one than it looks.
const SLANT = 1.5;
export const apart = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * SLANT);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default class Alpaca {
  // `speed` is in pixels per second, `room` is how close it lets the rancher come, and `roam`
  // the box it stays in when it makes way.
  constructor(id, { x, y, facing = 'down', speed, room, roam }) {
    Object.assign(this, { id, x, y, facing, speed, room, roam });
    this.path = []; // where it is going: the spots to walk to, one after the other
    this.hurry = 1;
    this.stay('idle', 0);
  }

  // Do something where it is, for a while: one of AlpacaSprite's poses but 'walk'.
  stay(pose, ms, facing = this.facing) {
    Object.assign(this, { path: [], doing: pose, leftMs: ms, facing });
    this.then = null;
  }

  // Walk along `path` ([{ x, y }, ...]), then run `then`. `hurry` is how many times as fast.
  walk(path, then, hurry = 1) {
    Object.assign(this, { path: [...path], doing: 'walk', then, hurry });
    this.turnTo(path[0]);
  }

  // Look at a spot.
  turnTo({ x, y }) {
    if (x !== this.x || y !== this.y) this.facing = facingAlong(x - this.x, (y - this.y) * SLANT);
  }

  get isWalking() { return this.doing === 'walk'; }

  // Where it is going, or else where it is.
  get goal() { return this.path[this.path.length - 1] || this; }

  // Has it nothing (more) to do?
  get isIdle() { return !this.isWalking && this.leftMs <= 0; }

  // What to draw it doing.
  get pose() { return this.stepsAside ? 'walk' : this.doing; }

  // Called every frame. `rancher` is where the rancher's feet are, or null if it needn't mind
  // them.
  update(delta, rancher) {
    this.stepsAside = rancher !== null && this.makeWay(delta, rancher);
    if (this.stepsAside) return;
    if (this.isWalking) this.follow(delta);
    else this.leftMs -= delta;
  }

  follow(delta) {
    const [next] = this.path;
    const far = Math.hypot(next.x - this.x, next.y - this.y);
    const step = (this.speed * this.hurry * delta) / 1000;
    if (far > step) {
      this.x += ((next.x - this.x) / far) * step;
      this.y += ((next.y - this.y) / far) * step;
      return;
    }
    this.x = next.x;
    this.y = next.y;
    this.path.shift();
    if (this.path.length > 0) {
      this.turnTo(this.path[0]);
      return;
    }
    const { then } = this;
    this.stay('idle', 0);
    if (then) then();
  }

  // The rancher walks where they like: an alpaca that is in the way steps aside. Returns
  // whether it is doing so.
  makeWay(delta, rancher) {
    const near = apart(this, rancher);
    if (near >= this.room) return false;
    // Straight away from them, or if they stand on the very same spot, to the side.
    const away = near > 0 ? [(this.x - rancher.x) / near, ((this.y - rancher.y) * SLANT) / near] : [1, 0];
    const step = (this.speed * 2.5 * delta) / 1000;
    const { x, y, roam } = this;
    // (It may be standing just outside that box: at the trough, say.)
    this.x = clamp(x + away[0] * step, Math.min(x, roam.x), Math.max(x, roam.x + roam.w));
    this.y = clamp(y + away[1] * step, Math.min(y, roam.y), Math.max(y, roam.y + roam.h));
    if (this.x === x && this.y === y) return false; // it is in a corner
    this.facing = facingAlong(...away);
    if (!this.isWalking) this.stay('idle', Math.max(600, Math.min(this.leftMs, 2000)));
    return true;
  }
}
