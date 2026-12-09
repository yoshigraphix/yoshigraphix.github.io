// v176 talk box portraits. The owner may make anime stills per villager (GIVERS ids in quest-content.mjs) in a few poses.
// Drop the files in dist/art/people/ as <id>-<pose>.webp (or .png) and list the poses here, e.g. tilly:['talk','explain','happy'].
// Poses: talk (default, calm), explain (arms up, explaining), happy (turn-in / reward), worried (asking a favour, a question),
// think (reminder). A villager with no entry shows a round badge with their initial in their colour.
export const PORTRAITS={};
export const PORTRAIT_EXT='webp';
const POSE_FOR={happy:'happy',question:'worried',greet:'explain',think:'think'};
// Returns the image URL for this villager and mood, falling back to their 'talk' pose; null = no picture yet.
export function portraitFor(id,mood){const have=PORTRAITS[id];if(!have?.length)return null;
  const want=POSE_FOR[mood]||'talk',pose=have.includes(want)?want:have.includes('talk')?'talk':have[0];
  return `art/people/${id}-${pose}.${PORTRAIT_EXT}`;}
const TINTS=['#d97a5b','#5b8fd9','#6aa86b','#b072c9','#d9a73b','#4fa6a6','#c95b7d','#7d8a3b'];
export function tintFor(id){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return TINTS[h%TINTS.length];}
