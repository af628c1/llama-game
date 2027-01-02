// The shape of one kind of ground. On a map's text grid it has steps of a whole tile; this has
// the soft outline of a pond or a cart track instead. For every point of the map it holds how
// far inside it that point is, in px (less than 0 is outside), which is what it takes to paint a
// bank or a rim, and to know where the rancher can't go.

import { TILE } from '../../config.js';
import Lattice, { STEP } from './Lattice.js';

const PER_TILE = TILE / STEP;
const SOFTEN = 3; // how far corners are rounded off further, in steps: 12 px
const EDGE = 0.47; // how much of a spot has to be this ground; a bit under a half, or narrow paths get thin
const FAR = 1e6;

export default class Shape extends Lattice {
  // `isIn(col, row)` says which tiles are this ground. It is asked about tiles just off the map
  // too.
  constructor(cols, rows, isIn) {
    super(cols * TILE, rows * TILE);
    const share = this.shareOf(rows, isIn);
    for (let i = 0; i < 2; i++) this.blur(share);
    this.measure(share);
  }

  // How much of the ground around each point is this kind, from 0 to 1, less EDGE: a smooth curve
  // (a quadratic B-spline) through the tiles, first along the rows and then down.
  shareOf(rows, isIn) {
    const { across, down } = this;
    const curve = Array.from({ length: PER_TILE }, (_, i) => {
      const t = i / PER_TILE - 0.5;
      const nearest = Math.round(t);
      const u = t - nearest;
      return { nearest, before: 0.5 * (0.5 - u) ** 2, here: 0.75 - u * u, after: 0.5 * (0.5 + u) ** 2 };
    });
    const MARGIN = 2; // rows over and under the map
    const along = new Float32Array((rows + 2 * MARGIN) * across);
    for (let row = -MARGIN; row < rows + MARGIN; row++) {
      for (let i = 0; i < across; i++) {
        const { nearest, before, here, after } = curve[i % PER_TILE];
        const col = Math.floor(i / PER_TILE) + nearest;
        along[(row + MARGIN) * across + i] = before * isIn(col - 1, row)
          + here * isIn(col, row) + after * isIn(col + 1, row);
      }
    }
    const share = new Float32Array(across * down);
    for (let j = 0; j < down; j++) {
      const { nearest, before, here, after } = curve[j % PER_TILE];
      const line = (Math.floor(j / PER_TILE) + nearest + MARGIN) * across;
      for (let i = 0; i < across; i++) {
        share[j * across + i] = before * along[line - across + i]
          + here * along[line + i] + after * along[line + across + i] - EDGE;
      }
    }
    return share;
  }

  // Average every point with those around it, across and then down.
  blur(values) {
    const { across, down } = this;
    const line = new Float32Array(Math.max(across, down));
    const smooth = (start, step, count) => {
      for (let i = 0; i < count; i++) line[i] = values[start + i * step];
      const at = (i) => line[Math.min(count - 1, Math.max(0, i))];
      let sum = 0;
      for (let i = -SOFTEN; i <= SOFTEN; i++) sum += at(i);
      for (let i = 0; i < count; i++) {
        values[start + i * step] = sum / (2 * SOFTEN + 1);
        sum += at(i + SOFTEN + 1) - at(i - SOFTEN);
      }
    };
    for (let j = 0; j < down; j++) smooth(j * across, 1, across);
    for (let i = 0; i < across; i++) smooth(i, across, down);
  }

  // From how much of this ground there is to how far its edge is, which runs where `share` is 0:
  // exactly for the points next to the edge, and from there on by adding up steps from point to
  // point.
  measure(share) {
    const { across, down, values } = this;
    const toEdge = (i, j) => ((share[i] >= 0) !== (share[j] >= 0)
      ? (STEP * Math.abs(share[i])) / (Math.abs(share[i]) + Math.abs(share[j]) + 1e-9) : FAR);
    for (let j = 0, i = 0; j < down; j++) {
      for (let k = 0; k < across; k++, i++) {
        const dx = Math.min(k > 0 ? toEdge(i, i - 1) : FAR, k < across - 1 ? toEdge(i, i + 1) : FAR);
        const dy = Math.min(j > 0 ? toEdge(i, i - across) : FAR, j < down - 1 ? toEdge(i, i + across) : FAR);
        values[i] = dx < FAR && dy < FAR ? (dx * dy) / (Math.hypot(dx, dy) || 1) : Math.min(dx, dy);
      }
    }
    const spread = (dx, dy) => {
      const slant = STEP * Math.SQRT2;
      for (let j = dy > 0 ? 0 : down - 1; j >= 0 && j < down; j += dy) {
        for (let k = dx > 0 ? 0 : across - 1; k >= 0 && k < across; k += dx) {
          const i = j * across + k;
          const hasSide = k - dx >= 0 && k - dx < across;
          const hasPrevious = j - dy >= 0 && j - dy < down;
          if (hasSide) values[i] = Math.min(values[i], values[i - dx] + STEP);
          if (hasPrevious) values[i] = Math.min(values[i], values[i - dy * across] + STEP);
          if (hasSide && hasPrevious) values[i] = Math.min(values[i], values[i - dy * across - dx] + slant);
        }
      }
    };
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([dx, dy]) => spread(dx, dy));
    for (let i = 0; i < values.length; i++) if (share[i] < 0) values[i] = -values[i];
  }

  // Which way is further in from a point near the edge, as a step of 1 px: [0, 1] is down.
  inward(x, y) {
    const dx = this.at(Math.min(this.width - 1, x + 3), y) - this.at(Math.max(0, x - 3), y);
    const dy = this.at(x, Math.min(this.height - 1, y + 3)) - this.at(x, Math.max(0, y - 3));
    const length = Math.hypot(dx, dy) || 1;
    return [dx / length, dy / length];
  }
}
