// The art of the alpacas (assets/alpacas.json): texture keys, and painting. Their sheets hold
// codes instead of colours, so that one drawing will do for every coat there is: a sheet in
// an animal's own colours is painted here, the first time that coat is needed.

export const ALPACA_TEX = {
  sheet: (size) => `alpaca:${size}`, // 'outdoors' or 'indoors', in codes
  fleece: 'alpaca:fleece', // in codes too
  hearts: 'alpaca:hearts',
  hay: 'alpaca:hay',
  gate: 'alpaca:gate',
  shadow: (size, isCria) => `alpaca:shadow:${size}${isCria ? ':cria' : ''}`,
};

const specOf = (scene) => scene.cache.json.get('alpacas');

// How many colours a part has: its rim, and from its darkest to its lightest.
const SHADES = 6;

// The colour of each code for a coat, as [red, green, blue]. Code 0 is nothing at all.
function paletteFor({ sheets: { parts, singles }, ramps, coats }, colorKey) {
  const coat = coats[colorKey];
  if (!coat) throw new Error(`There is no coat called '${colorKey}' in assets/alpacas.json`);
  const colors = [...parts.flatMap((part) => ramps[coat[part]]), ...singles.map((single) => coat[single])];
  if (colors.length !== parts.length * SHADES + singles.length) throw new Error(`The coat '${colorKey}' is not complete`);
  return [null, ...colors.map((hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)))];
}

// A picture of the codes in `tex`, from `top` down and `height` high, in the colours of a coat.
function paint(scene, key, tex, colorKey, top = 0, height = undefined) {
  const spec = specOf(scene);
  const palette = paletteFor(spec, colorKey);
  const source = scene.textures.get(tex).getSourceImage();
  const canvas = scene.textures.createCanvas(key, source.width, height || source.height);
  const context = canvas.getContext();
  context.drawImage(source, 0, -top);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const color = palette[Math.round(data[i] / spec.sheets.codeStep)];
    if (data[i + 3] > 0 && color) [data[i], data[i + 1], data[i + 2]] = color;
  }
  context.putImageData(image, 0, 0);
  canvas.refresh();
  return canvas;
}

// What an alpaca is drawn as: one of the kinds in assets/alpacas.json, by what the screen
// knows of it (lookAt() in state/alpacas.js).
export const kindOf = ({ isCria, fleece, wool }) => (isCria ? 'cria' : `${fleece}_${wool}`);

// The sheet of a kind of alpaca in a coat. Its frames go row by row, as in assets/alpacas.json.
export function alpacaSheet(scene, size, colorKey, kind) {
  const key = `${ALPACA_TEX.sheet(size)}:${kind}:${colorKey}`;
  if (scene.textures.exists(key)) return key;
  const { sizes, kinds, rows, columns } = specOf(scene).sheets;
  const [w, h] = sizes[size].frameSize;
  const height = rows.length * h;
  const canvas = paint(scene, key, ALPACA_TEX.sheet(size), colorKey, kinds.indexOf(kind) * height, height);
  rows.forEach((row, r) => columns.forEach((column, c) => canvas.add(r * columns.length + c, 0, c * w, r * h, w, h)));
  return key;
}

// A bundle of wool, in the colours of the coat it is from.
export function fleeceTexture(scene, colorKey) {
  const key = `${ALPACA_TEX.fleece}:${colorKey}`;
  if (!scene.textures.exists(key)) paint(scene, key, ALPACA_TEX.fleece, colorKey);
  return key;
}

// The colours of its wool, for the tufts that fly when it is shorn: numbers, as Phaser has them.
export function woolTints(scene, colorKey) {
  const { ramps, coats } = specOf(scene);
  return ramps[coats[colorKey].body].slice(2).map((hex) => parseInt(hex.slice(1), 16));
}
