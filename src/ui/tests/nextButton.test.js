// Where the arrow keys take the focus on a page of buttons.

import test from 'node:test';
import assert from 'node:assert/strict';

import { nextButton } from '../nextButton.js';

const all = () => true;

test('up and down a column, past what cannot be picked, stopping at the ends', () => {
  const column = [0, 20, 40, 60].map((top) => ({ x: 10, top, w: 50, h: 14 }));
  assert.equal(nextButton(column, 0, 'down', all), 1);
  assert.equal(nextButton(column, 0, 'down', (i) => i !== 1), 2);
  assert.equal(nextButton(column, 3, 'down', all), -1);
  assert.equal(nextButton(column, 3, 'up', all), 2);
  assert.equal(nextButton(column, 1, 'up', (i) => i !== 0), -1);
  ['left', 'right'].forEach((way) => assert.equal(nextButton(column, 1, way, all), -1));
});

test('between two that stand next to each other, and down to the one under them', () => {
  const page = [{ x: 10, top: 30, w: 70, h: 130 }, { x: 90, top: 30, w: 70, h: 130 }, { x: 55, top: 165, w: 60, h: 14 }];
  assert.equal(nextButton(page, 0, 'right', all), 1);
  assert.equal(nextButton(page, 1, 'right', all), -1);
  assert.equal(nextButton(page, 1, 'left', all), 0);
  assert.equal(nextButton(page, 0, 'down', all), 2);
  assert.equal(nextButton(page, 1, 'down', all), 2);
  assert.equal(nextButton(page, 2, 'up', all), 0);
  assert.equal(nextButton(page, 2, 'left', all), -1);
});

test('nowhere, when nothing is in focus', () => {
  assert.equal(nextButton([{ x: 0, top: 0, w: 9, h: 9 }], -1, 'down', all), -1);
});
