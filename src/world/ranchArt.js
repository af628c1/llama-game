// The ground of the ranch (assets/ranch.json) in the game: its texture keys, and having it painted.
// Its fences and decor are like the town's: see decor.js.

import paintGround from './ground/painter.js';
import { shapesOf } from './ground/shapes.js';

export const RANCH_TEX = {
  ground: (id) => `ranch:ground:${id}`, // what it is painted with
  effect: (id) => `ranch:effect:${id}`, // 'smoke'
  painted: 'ranch:painted',
};

let shapes = null; // those of the ranch's ground, once it has been painted

// The ground of the ranch, as { tex, shapes }: a texture as large as the map, and the shapes of
// what is on it (ground/shapes.js). It takes a moment the first time.
export function ranchGround(scene, map) {
  const { textures } = scene;
  if (!textures.exists(RANCH_TEX.painted)) {
    const { ground } = scene.cache.json.get('ranch');
    const sheets = {};
    Object.keys(ground.files).forEach((id) => {
      sheets[id] = pixelsOf(textures.get(RANCH_TEX.ground(id)).getSourceImage());
    });
    shapes = shapesOf(map);
    const { width, height, pixels } = paintGround(shapes, ground, sheets);
    const canvas = textures.createCanvas(RANCH_TEX.painted, width, height);
    canvas.getContext().putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), width, height), 0, 0);
    canvas.refresh();
  }
  return { tex: RANCH_TEX.painted, shapes };
}

// A picture as { width, pixels }, one number for each pixel: see ground/pixels.js.
function pixelsOf(image) {
  const { width, height } = image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  return { width, pixels: new Uint32Array(context.getImageData(0, 0, width, height).data.buffer) };
}
