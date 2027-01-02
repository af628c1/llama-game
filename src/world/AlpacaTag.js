// The name of the alpaca at hand, and how happy it is, on a wooden tag over its head.

import { LABEL_H } from '../ui/TagLabel.js';
import PlaceTag from './PlaceTag.js';

const GAP = 3; // between its ears and the tag

// How far the tag reaches above its head.
export const TAG_TOP = GAP + LABEL_H;

// Its hearts, in letters: as many as it has, rounded to whole ones.
export const heartsText = (hearts) => '♥'.repeat(Math.round(hearts));

export default class AlpacaTag extends PlaceTag {
  // Called every frame, with a member of the herd (world/Herd.js) or null.
  update(delta, member) {
    if (!member) {
      super.update(delta, null);
      return;
    }
    const { alpaca, art, look } = member;
    super.update(delta, [look.name, heartsText(look.hearts)].join(' ').trim(), alpaca.x, alpaca.y - art.height - GAP);
  }
}
