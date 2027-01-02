// Paints the ground of a map from its text grid: meadow that is lush by the water and dry by the
// rock, worn earth with wheel ruts, a pebbly shore, water, the face of the mountain, and the grass
// and flowers that grow over all those edges. It is done once, when the map is first needed, so
// that the map can still be changed by typing.
//
// Everything here works on plain arrays of pixels (see pixels.js) and is the same every time. The
// pictures it is made with, and the colours, are in assets/ranch.json, under `ground`.

import { colorOf, isSolid, mix, noise, randomFrom, wrapped } from './pixels.js';
import Lattice, { STEP } from './Lattice.js';

const NOISE = {
  ragged: noise(1, 20), // edges, in waves of a dozen pixels...
  rough: noise(2, 64), // ...and finer
  wide: noise(3, 3), // how lush the meadow is
  broad: noise(4, 7),
  blades: noise(5, 128, 44), // upright, like grass
  patches: noise(6, 24),
};

const LUSHNESS = 9; // shades of meadow from lush to dry
const PLAIN_GRASS = 3; // the number in a ramp that most of the grass has

// How far from them the water, worn ground and the rock still make a difference to the grass (px).
const REACH = { water: 90, worn: 26, rock: 60 };

class Painter {
  // `shapes` are the map's (shapes.js), `art` the description of the pictures, and `sheets` their
  // pixels: { width, pixels } by name.
  constructor(shapes, art, sheets) {
    this.shapes = shapes;
    this.art = art;
    this.sheets = sheets;
    this.width = shapes.water.width;
    this.height = shapes.water.height;
    this.pixels = new Uint32Array(this.width * this.height);

    this.colors = Object.fromEntries(Object.entries(art.colors)
      .map(([name, hex]) => [name, Array.isArray(hex) ? hex.map(colorOf) : colorOf(hex)]));
    const { meadow, lush, dry } = this.colors;
    this.grasses = Array.from({ length: LUSHNESS }, (_, i) => {
      const t = (2 * i) / (LUSHNESS - 1) - 1; // from -1, lush, to 1, dry
      return meadow.map((color, n) => mix(color, (t < 0 ? lush : dry)[n], Math.abs(t)));
    });
    // The grass and the water are drawn in the colours of one ramp, and painted in those of
    // another.
    this.grassNumbers = this.numbers('grass', meadow);
    this.waterNumbers = this.numbers('water', this.colors.water);
  }

  numbers(sheet, ramp) {
    const byColor = new Map(ramp.map((color, n) => [color, n]));
    return Uint8Array.from(this.sheets[sheet].pixels, (color) => byColor.get(color));
  }

  paint() {
    this.layMeadow();
    this.layBare();
    this.layEarth();
    this.layPebbles();
    this.layWater();
    this.raiseRock();
    this.grow();
    return this;
  }

  tint(i, color, t) { this.pixels[i] = mix(this.pixels[i], color, t); }

  // --- The meadow --------------------------------------------------------------------------

  layMeadow() {
    const { shapes: { water, pebbles, earth, bare, rock }, width, height } = this;
    const { wide, broad, patches } = NOISE;
    const fade = (depth, reach) => (depth > -reach ? 1 + Math.min(0, depth) / reach : 0);
    // Less than 0 is lush, more is dry; about -1 to 1.
    this.dryness = new Lattice(width, height).fill((x, y, i) => {
      const wet = Math.max(water.values[i], pebbles.values[i]);
      const worn = wet < -30 ? Math.max(earth.values[i], bare.values[i]) : -1e6;
      return wide(x / 3.1, y / 2.6) * 0.95 + broad(x / 1.7, y / 1.4) * 0.42
        - 0.9 * fade(wet, REACH.water)
        + 0.28 * fade(worn, REACH.worn)
        + 0.35 * fade(rock.values[i], REACH.rock);
    });
    // Where the grass stands a little thinner or thicker.
    this.thickness = new Lattice(width, height).fill((x, y) => 0.6 * patches(x * 0.62 + y * 0.21, y * 0.66 - x * 0.17)
      + 0.55 * broad(x * 0.83 - y * 0.31, y * 1.1 + x * 0.24));
    this.dryness.sweep((x, y, dry) => { this.pixels[y * width + x] = this.grassAt(x, y, dry); });
  }

  // What the meadow's colours are where it is that dry, by their number in the ramp.
  grassesWhere(dry) {
    return this.grasses[Math.min(LUSHNESS - 1, Math.max(0, Math.round((LUSHNESS - 1) / 2 + dry * 3.4 - 0.5)))];
  }

  grassAt(x, y, dry) {
    const blade = NOISE.blades(x, y);
    let n = this.grassNumbers[wrapped(x, y)];
    if (n === PLAIN_GRASS) {
      const thick = this.thickness.at(x, y) + blade * 0.07;
      if (thick < -0.17) n -= 1;
      else if (thick > 0.2) n += 1;
    }
    return this.grassesWhere(dry + blade * 0.16)[n];
  }

  // --- Worn ground -------------------------------------------------------------------------

  // Trodden bare, and frayed into the grass.
  layBare() {
    const { pixels, width, sheets: { bare: { pixels: bare } } } = this;
    const { ragged, rough, blades, patches } = NOISE;
    this.shapes.bare.sweep((x, y, depth) => {
      const d = depth + ragged(x, y) * 4.8 + rough(x, y) * 2 + blades(x, y) * 3.4 + patches(x, y) * 3;
      if (d <= 0) return;
      const i = y * width + x;
      const color = bare[wrapped(x, y)];
      pixels[i] = d < 1.4 ? mix(color, pixels[i], 0.45) : color;
    }, -13);
  }

  // Paths and the cart track: a little lower than the grass, which throws a shadow over the edge
  // at the top and the left and leaves the other ones in the light.
  layEarth() {
    const { pixels, width, colors, sheets, shapes: { earth, bare, strip } } = this;
    const { ragged, rough, blades, patches } = NOISE;
    const [dark, , , , , light] = colors.earth;
    const [lip, deepLip] = colors.lip;
    earth.sweep((x, y, depth) => {
      const wave = ragged(x, y) * 3.2 + rough(x, y) * 1.3;
      const d = depth + wave;
      if (d <= -1.3) return;
      const i = y * width + x;
      const plain = sheets.earth.pixels[wrapped(x, y)];
      if (bare.at(x, y) > 1) { // no edge where it runs out on trodden ground
        if (d + patches(x, y) * 7 + blades(y, x) * 5 > 3) pixels[i] = plain;
        return;
      }
      if (d < 0) {
        this.tint(i, colors.shade, 0.34);
        return;
      }
      pixels[i] = plain;
      if (d < 5.5) {
        const [dx, dy] = earth.inward(x, y);
        const shaded = dx * 0.55 + dy * 0.84;
        if (d < 1.3 && shaded > 0.2) pixels[i] = deepLip;
        else if (d < 1.3 && shaded > -0.45) pixels[i] = lip;
        else if (d < 1.3) this.tint(i, light, 0.5);
        else if (d < 3.4 && shaded > 0.2) this.tint(i, lip, 0.62);
        else if (shaded > 0.45) this.tint(i, lip, 0.25);
        return;
      }

      // A cart track: grass in the middle, and a rut on either side of it.
      const middle = strip.at(x, y);
      if (middle < -24) return;
      const grassy = middle + ragged(x + 90, y + 40) * 4.4 + rough(x + 20, y) * 2 + blades(x, y) * 2.5;
      if (grassy > 4.2) {
        pixels[i] = this.grassAt(x, y, this.dryness.at(x, y) + 0.1);
        if (grassy < 5.6) this.tint(i, colors.shade, 0.22);
        return;
      }
      const rut = middle + ragged(x + 50, y + 10) * 2.2 + 15;
      if (d <= 9 || Math.abs(rut) >= 4 || patches(x + 31, y + 77) <= -0.55) return;
      const [dx, dy] = strip.inward(x, y);
      const lit = (rut < 0 ? 1 : -1) * (dx * 0.55 + dy * 0.84);
      if (Math.abs(rut) < 1.6) this.tint(i, dark, 0.55);
      else if (lit > 0.15) this.tint(i, dark, 0.5);
      else if (lit < -0.15) this.tint(i, light, 0.5);
      else this.tint(i, dark, 0.25);
    }, -6);
  }

  // --- Shore and water ---------------------------------------------------------------------

  layPebbles() {
    const { pixels, width, colors, sheets: { pebbles: { pixels: pebbles } } } = this;
    const { ragged, rough } = NOISE;
    this.shapes.pebbles.sweep((x, y, depth) => {
      const d = depth + ragged(x + 13, y + 99) * 3 + rough(x, y) * 1.2 + rough(x + 60, y + 9) * 2.5;
      const i = y * width + x;
      if (d > 0) pixels[i] = d < 1.2 ? mix(pebbles[wrapped(x, y)], colors.shade, 0.3) : pebbles[wrapped(x, y)];
      else if (d > -1.2) this.tint(i, colors.shade, 0.25);
    }, -8);
  }

  // Water lies under the bank, whose face shows on the far side, and gets darker as it gets deeper.
  layWater() {
    const { pixels, width, colors, waterNumbers, shapes: { water, pebbles } } = this;
    const { ragged, rough, patches } = NOISE;
    const { bank, water: ramp } = colors;
    water.sweep((x, y, depth) => {
      const d = depth + ragged(x + 13, y + 99) * 3 + rough(x, y) * 1.2;
      if (d <= -1.2) return;
      const i = y * width + x;
      let edge = 0; // how much of the bank shows here
      let isFar = false;
      const onShore = d < 14 && pebbles.at(x, y) > 3;
      if (d < 0) {
        if (!onShore) this.tint(i, colors.shade, 0.34);
        return;
      }
      if (d < 14 && !onShore) {
        const [, dy] = water.inward(x, y);
        isFar = dy > 0.25;
        if (isFar) edge = 6.5;
        else edge = dy < -0.35 ? 1.2 : 2.4;
      }
      if (d < edge) {
        pixels[i] = bank[isFar ? Math.min(bank.length - 1, Math.floor(d / 1.7)) : 1];
        return;
      }
      const out = d - edge;
      let wave = waterNumbers[wrapped(x, y)] - 3;
      let shade = 4.3 - Math.min(3, out / 8) + patches(x / 2, y) * 0.5 + rough(x / 2, y) * 0.18;
      if (isFar && out < 4) { // in the shadow of the bank
        shade = 0.6;
        wave = Math.min(wave, 0);
      } else if (out < 1.3) {
        pixels[i] = ramp[rough(x, y) > -0.5 ? 5 : 6]; // foam
        return;
      }
      pixels[i] = ramp[Math.max(0, Math.min(6, Math.round(shade) + wave))];
    }, -6);
  }

  // --- The mountain ------------------------------------------------------------------------

  // Its face is a heap of boulders, drawn one over the other from the top down, and the high
  // ground's turf hangs over the upper edge.
  raiseRock() {
    const { pixels, width, height, colors, shapes: { rock, high } } = this;
    const { ragged, rough } = NOISE;
    const { gap } = colors;
    rock.sweep((x, y, depth) => { if (depth > 5) pixels[y * width + x] = gap; }, 5);

    this.boulders().forEach(({ name, x, foot, flip, isLowest }) => {
      const [, , w] = this.art.crags.at[name];
      if (isLowest) this.shadow(x + 3, foot - 1, w / 2 + 3, 6, 0.36);
      this.stamp('crags', name, x, foot, { flip });
    });

    high.sweep((x, y, depth) => {
      if (depth <= 0) return;
      pixels[y * width + x] = mix(this.grassAt(x, y, this.dryness.at(x, y)), colors.shade, 0.1);
    }, 0);
    for (let x = 0; x < width; x++) {
      for (let y = 1; y < height; y++) {
        if (high.at(x, y) > 0 || high.at(x, y - 1) <= 0) continue;
        const hangs = Math.max(2, Math.round(5 + rough(x, y) * 4 + ragged(x + 7, y) * 4));
        for (let j = 0; j <= hangs + 3 && y + j < height; j++) {
          const i = (y + j) * width + x;
          if (j < hangs - 1) {
            const turf = this.grassAt(x, y + j, this.dryness.at(x, y + j));
            pixels[i] = mix(turf, colors.shade, 0.12 + (0.22 * j) / hangs);
          } else if (j < hangs) pixels[i] = colors.turfEdge;
          else this.tint(i, gap, 0.55 - 0.12 * (j - hangs));
        }
        y += hangs;
      }
    }
  }

  // Where each boulder goes: { name, x, foot, flip, isLowest }, those at the back first.
  boulders() {
    const { width, height, shapes: { rock, high }, art: { crags } } = this;
    const random = randomFrom(77);
    const names = Object.keys(crags.at);
    const [acrossEach, downEach] = crags.spacing;
    const list = [];
    for (let y = 4, row = 0; y < height; y += downEach, row++) {
      for (let x = (row % 2) * (acrossEach / 2) - 10; x < width + 20; x += acrossEach) {
        const at = { x: x + (random() - 0.5) * 9, y: y + (random() - 0.5) * 7 };
        const name = names[Math.floor(random() * names.length)];
        const flip = random() < 0.5;
        const inX = Math.min(width - 1, Math.max(0, at.x));
        if (rock.at(inX, Math.max(0, at.y)) < 7 || high.at(inX, Math.max(0, at.y)) > 12) continue;
        let end = at.y; // where the face ends, below it
        while (end < height && rock.at(inX, Math.max(0, end)) > 0) end += 2;
        const foot = Math.min(at.y + crags.at[name][3] / 2, end + 1);
        const isLowest = foot > end - 9;
        list.push({ name, x: at.x, foot: isLowest ? end + 1 + random() * 3 : foot, flip, isLowest });
      }
    }
    return list.sort((a, b) => a.foot - b.foot);
  }

  // --- What grows --------------------------------------------------------------------------

  // Grass leaning over the edges, tufts, drifts of flowers, and loose stones.
  grow() {
    const { width, height, shapes: { earth, bare, pebbles, water, rock }, art: { growth } } = this;
    const { broad, patches } = NOISE;
    const random = randomFrom(5);
    const pick = (list) => list[Math.floor(random() * list.length)];
    const grounds = [earth, bare, pebbles, water, rock];
    const isMeadow = (x, y, margin) => grounds.every((shape) => shape.at(x, y) < -margin);
    const plants = [];
    const plant = (x, y, name) => plants.push({ x, y, name });

    for (let top = 2; top < height; top += STEP) {
      for (let left = 2; left < width; left += STEP) {
        const [x, y] = [left + random() * STEP, top + random() * STEP];
        const edge = [earth, bare, pebbles].find((shape) => Math.abs(shape.at(x, y)) < 2.5);
        if (!edge || water.at(x, y) > -3 || rock.at(x, y) > -2) continue;
        if (Math.max(earth.at(x, y), bare.at(x, y), pebbles.at(x, y)) > 3) continue;
        const [, dy] = edge.inward(x, y);
        let chance = 0.26;
        if (dy < -0.3) chance = 0.5; // below a path, the grass stands up against it
        else if (dy > 0.3) chance = 0.07;
        if (random() < chance) plant(x, y + 2, pick(growth.blades));
      }
    }

    const APART = 26;
    for (let top = 0; top < height; top += APART) {
      for (let left = 0; left < width; left += APART) {
        const [x, y] = [left + random() * APART, top + random() * APART];
        if (!isMeadow(x, y, 9)) continue;
        const thick = broad(x * 0.7, y * 0.9) + patches(x / 2, y / 2) * 0.6;
        const roll = random();
        if (roll < 0.16 + thick * 0.34) plant(x, y, pick(growth.tufts));
        else if (roll < 0.44 + thick * 0.3) plant(x, y, pick(growth.blades));
        else if (roll > 0.93) plant(x, y, pick(growth.clover));
      }
    }

    const area = width * height;
    for (let i = 0; i < area / growth.pxPerDrift; i++) {
      const [midX, midY] = [random() * width, random() * height];
      const kinds = pick(growth.drifts);
      const count = 3 + Math.floor(random() * 8);
      const reach = 14 + random() * 26;
      for (let n = 0; n < count; n++) {
        const angle = random() * 2 * Math.PI;
        const far = Math.sqrt(random()) * reach;
        const [x, y] = [midX + Math.cos(angle) * far, midY + Math.sin(angle) * far * 0.7];
        if (isMeadow(x, y, 6)) plant(x, y, pick(kinds));
      }
    }

    for (let i = 0; i < area / growth.pxPerStone; i++) {
      const [x, y] = [random() * width, random() * height];
      const worn = Math.max(earth.at(x, y), bare.at(x, y));
      if (worn > 4 || (worn > -14 && random() < 0.5 && isMeadow(x, y, 3))) plant(x, y, pick(growth.stones));
    }

    plants.sort((a, b) => a.y - b.y).forEach(({ x, y, name }) => {
      this.stamp('growth', name, x, y, { flip: random() < 0.5, grasses: this.grassesWhere(this.dryness.at(x, y)) });
    });
  }

  // --- Tools -------------------------------------------------------------------------------

  // Put a picture from a sheet down with the middle of its foot at (x, y), its greens as the
  // grass is there.
  stamp(sheet, name, x, y, { flip = false, grasses = null } = {}) {
    const { pixels, width, height, colors: { meadow } } = this;
    const source = this.sheets[sheet];
    const [fromX, fromY, w, h] = this.art[sheet].at[name];
    const left = Math.round(x - w / 2);
    const top = Math.round(y - h);
    for (let j = Math.max(0, -top); j < h && top + j < height; j++) {
      for (let i = Math.max(0, -left); i < w && left + i < width; i++) {
        const color = source.pixels[(fromY + j) * source.width + fromX + (flip ? w - 1 - i : i)];
        if (!isSolid(color)) continue;
        const n = grasses ? meadow.indexOf(color) : -1;
        pixels[(top + j) * width + left + i] = n < 0 ? color : grasses[n];
      }
    }
  }

  // An oval shadow on the ground.
  shadow(x, y, radiusX, radiusY, t) {
    const { width, height, colors: { shade } } = this;
    for (let j = Math.max(0, Math.floor(y - radiusY)); j <= Math.min(height - 1, y + radiusY); j++) {
      for (let i = Math.max(0, Math.floor(x - radiusX)); i <= Math.min(width - 1, x + radiusX); i++) {
        if (((i - x) / radiusX) ** 2 + ((j - y) / radiusY) ** 2 <= 1) this.tint(j * width + i, shade, t);
      }
    }
  }
}

// The whole ground as { width, height, pixels }.
export default function paintGround(shapes, art, sheets) {
  const { width, height, pixels } = new Painter(shapes, art, sheets).paint();
  return { width, height, pixels };
}
