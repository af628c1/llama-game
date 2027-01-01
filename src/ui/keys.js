// Key presses for the UI. `onPress` runs `act` once for each real press of any of the
// named keys (Phaser's names: 'ENTER', 'ESC', 'UP', 'W'...), and tells it which.
//
// Two things are filtered out. One is the stream of repeats a held key sends: an Enter
// held a moment too long must not answer the next question as well. The other is a press
// Phaser has already reported: each time a key event arrives it goes through the frame's
// whole list of them again, so with three in one frame a press can be reported twice —
// which would say Yes to a question the player never got to see.

export function onPress(scene, names, act) {
  const handled = new WeakSet();
  names.forEach((name) => {
    scene.input.keyboard.on(`keydown-${name}`, (event) => {
      if (event.repeat || handled.has(event)) return;
      handled.add(event);
      act(name);
    });
  });
}

// Runs `act` with the event of every key that goes down, and for as long as it is held down
// over and over: for typing. The browser doesn't get to do anything of its own with those that
// it would (looking for something on the page, or going back one).
export function onType(scene, act) {
  const handled = new WeakSet();
  scene.input.keyboard.addCapture('BACKSPACE,QUOTES,FORWARD_SLASH');
  scene.input.keyboard.on('keydown', (event) => {
    if (handled.has(event)) return;
    handled.add(event);
    act(event);
  });
}

// Follow whether keys are being held down: returns a function that says so for each name.
export function watchKeys(scene, names) {
  const keys = scene.input.keyboard.addKeys(names.join(','), false);
  return (name) => keys[name].isDown;
}
