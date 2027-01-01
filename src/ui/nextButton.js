// Which button the arrow keys go to from the one in focus. `buttons` is where they all are
// ({ x, top, w, h }), `from` the one in focus and `way` is 'up', 'down', 'left' or 'right'.
// Returns the nearest one that way for which `canFocus` is true, or -1 if there is none:
// the focus stops at the ends.

const middle = ({ x, w }) => x + w / 2;

export function nextButton(buttons, from, way, canFocus) {
  const here = buttons[from];
  if (!here) return -1;
  const sideways = way === 'left' || way === 'right';
  const sign = way === 'down' || way === 'right' ? 1 : -1;

  // How far off each one is: first in the way we are going, then to the side of it.
  const off = (there) => (sideways
    ? [(there.x - here.x) * sign, 0]
    : [(there.top - here.top) * sign, Math.abs(middle(there) - middle(here))]);
  const inLine = (there) => !sideways || (there.top < here.top + here.h && here.top < there.top + there.h);

  return buttons
    .map((there, i) => ({ i, there, far: off(there) }))
    .filter(({ i, there, far }) => far[0] > 0 && inLine(there) && canFocus(i))
    .sort((a, b) => a.far[0] - b.far[0] || a.far[1] - b.far[1])
    .map(({ i }) => i)[0] ?? -1;
}
