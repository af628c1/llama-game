// Naming for the art of the title screen (assets/title.json): texture keys.

export const TITLE_TEX = {
  logo: 'title:logo', // the game's name
  layer: (id) => `title:layer:${id}`,
  cloud: (id) => `title:cloud:${id}`,
  condor: 'title:condor',
  alpacas: 'title:alpacas',
  alpacaShadow: 'title:alpacaShadow',
  plank: (height) => `title:plank:${height}`, // 'low' or 'tall'
  backdrop: 'title:backdrop',
};
