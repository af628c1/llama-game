// A number for every pixel of a map, kept only every few pixels and filled in between: for
// things that change gradually, like how lush the grass is, or how far it is to the water.

export const STEP = 4; // px between the points

export default class Lattice {
  // `width` and `height` are the map's, in px.
  constructor(width, height, values = null) {
    this.width = width;
    this.height = height;
    this.across = width / STEP + 1;
    this.down = height / STEP + 1;
    this.values = values || new Float32Array(this.across * this.down);
  }

  // Fill it in: valueAt(x, y, i), in px and with the number of the point.
  fill(valueAt) {
    for (let j = 0, i = 0; j < this.down; j++) {
      for (let k = 0; k < this.across; k++, i++) this.values[i] = valueAt(k * STEP, j * STEP, i);
    }
    return this;
  }

  at(x, y) {
    const { values, across, down } = this;
    const col = Math.min(across - 2, Math.max(0, Math.floor(x / STEP)));
    const row = Math.min(down - 2, Math.max(0, Math.floor(y / STEP)));
    const u = x / STEP - col;
    const v = y / STEP - row;
    const i = row * across + col;
    return (values[i] * (1 - u) + values[i + 1] * u) * (1 - v)
      + (values[i + across] * (1 - u) + values[i + across + 1] * u) * v;
  }

  // Run visit(x, y, value) for every pixel where the value may be over `from`. The rest of the
  // map is passed over by the step, which is what makes painting a small pond on it quick.
  sweep(visit, from = -Infinity) {
    const { values, across, width, height } = this;
    for (let top = 0; top < height; top += STEP) {
      for (let left = 0, i = (top / STEP) * across; left < width; left += STEP, i++) {
        const a = values[i];
        const b = values[i + 1];
        const c = values[i + across];
        const d = values[i + across + 1];
        if (a <= from && b <= from && c <= from && d <= from) continue;
        for (let y = 0; y < STEP; y++) {
          const start = a + ((c - a) * y) / STEP;
          const slope = (b + ((d - b) * y) / STEP - start) / STEP;
          for (let x = 0; x < STEP; x++) visit(left + x, top + y, start + slope * x);
        }
      }
    }
  }
}
