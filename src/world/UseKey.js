// E, which uses what the rancher is standing by. (Out on the ranch it also works the field, and
// can be held down for that: see FieldCursor.js.)

export default class UseKey {
  constructor(scene) {
    this.isDown = false; // has it gone down since the last frame?
    this.wasBusy = false;
    scene.input.keyboard.addKey('E').on('down', () => { this.isDown = true; });
  }

  // Called every frame: has it just been pressed to use something? Pressed while the HUD is
  // `busy` it isn't meant for the world, and neither is the press that has just closed a
  // question.
  pressed(busy) {
    const isMeant = this.isDown && !busy && !this.wasBusy;
    this.isDown = false;
    this.wasBusy = busy;
    return isMeant;
  }
}
