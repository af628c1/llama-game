// Someone from the town, standing in their place. Their art is described by
// assets/people.json. (Walking about comes with their daily routines.)

import { PEOPLE_TEX } from '../world/peopleArt.js';

export default class Person {
  // (x, y) is where their feet are. Depth is the feet's y, as for the rancher.
  constructor(scene, id, x, y) {
    const { frameSize: [, height], idle, frameMs } = scene.cache.json.get('people').people[id].sprite;
    const tex = PEOPLE_TEX.sprite(id);
    const anim = `${tex}:idle`;
    if (!scene.anims.exists(anim)) {
      scene.anims.create({
        key: anim,
        frames: scene.anims.generateFrameNumbers(tex, { frames: idle }),
        frameRate: 1000 / frameMs,
        repeat: -1,
      });
    }
    this.id = id;
    this.x = x;
    this.top = y - height;
    this.art = scene.add.sprite(x, y, tex).setOrigin(0.5, 1).setDepth(y).play(anim);
  }
}
