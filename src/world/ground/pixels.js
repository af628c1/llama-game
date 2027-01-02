// Small tools for painting pixels by hand. A colour is one number, the way the pixels of a
// canvas come in a Uint32Array: alpha, blue, green, red.

export function colorOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
}

export const isSolid = (color) => color >>> 24 === 255;

// `t` of the way from one colour to another, both solid.
export function mix(from, to, t) {
  const b = Math.round(t * 256);
  const a = 256 - b;
  const red = ((from & 255) * a + (to & 255) * b) >> 8;
  const green = (((from >> 8) & 255) * a + ((to >> 8) & 255) * b) >> 8;
  const blue = (((from >> 16) & 255) * a + ((to >> 16) & 255) * b) >> 8;
  return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
}

// Random numbers from 0 to 1, always the same ones for a seed.
export function randomFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PERIOD = 256; // px after which noise repeats, and the textures too

// Where a point is in a picture or noise that repeats every PERIOD px both ways.
export const wrapped = (x, y) => ((y & 255) << 8) | (x & 255);

// Soft noise from -1 to 1, as a function of a point: `across` x `down` bumps to a period.
export function noise(seed, across, down = across) {
  const random = randomFrom(seed);
  const bumps = Float32Array.from({ length: across * down }, () => random() * 2 - 1);
  const values = new Float32Array(PERIOD * PERIOD);
  const ease = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < PERIOD; y++) {
    const row = Math.floor((y * down) / PERIOD);
    const v = ease((y * down) / PERIOD - row);
    const [here, below] = [row * across, ((row + 1) % down) * across];
    for (let x = 0; x < PERIOD; x++) {
      const col = Math.floor((x * across) / PERIOD);
      const u = ease((x * across) / PERIOD - col);
      const next = (col + 1) % across;
      const top = bumps[here + col] * (1 - u) + bumps[here + next] * u;
      const bottom = bumps[below + col] * (1 - u) + bumps[below + next] * u;
      values[y * PERIOD + x] = top * (1 - v) + bottom * v;
    }
  }
  return (x, y) => values[wrapped(x, y)];
}
