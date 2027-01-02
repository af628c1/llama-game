// Turns tall things see-through while the rancher is behind them, so that they are never lost
// behind a tree or a roof.

const LEFT = 0.45; // how much of a thing is left to see then
const FADE_MS = 180;

// What of a 'small' rancher has to be hidden: from the knees to the top of the head, in pixels
// over the feet.
const BODY = { halfWidth: 4, from: 5, to: 21 };

export default class SeeThrough {
  // `things` are { images, hides: { x, y, w, h }, depth }: what to fade, where it hides what is
  // behind it, and where it stands.
  constructor(things) {
    this.things = things.map((thing) => ({ ...thing, alpha: 1 }));
  }

  // Called every frame, with the rancher (entities/Player.js).
  update(delta, { x, y, scale }) {
    const { halfWidth, from, to } = BODY;
    this.things.forEach((thing) => {
      const { images, hides, depth, alpha } = thing;
      const isBehind = y < depth
        && x - halfWidth * scale >= hides.x && x + halfWidth * scale <= hides.x + hides.w
        && y - to * scale >= hides.y && y - from * scale <= hides.y + hides.h;
      const aim = isBehind ? LEFT : 1;
      if (alpha === aim) return;
      const step = ((1 - LEFT) * delta) / FADE_MS;
      thing.alpha = aim < alpha ? Math.max(aim, alpha - step) : Math.min(aim, alpha + step);
      images.forEach((image) => image.setAlpha(thing.alpha));
    });
  }
}
