// Project-wide, renderer-supported style presets. Existing projects without a style
// retain their old artwork; only intentionally new projects default to Bold Line.
export const LEGACY_ART_STYLE='soft-illustration';
export const DEFAULT_ART_STYLE='bold-line';
export const artStyles=[
 {id:'bold-line',label:'Bold Line Stickman',description:'Heavy outlines, expressive round faces, thin articulated limbs and colorful illustrated settings.',thumbnail:'/stick/art-bold.jpg',prompt:'Flat bold black outlines, pale circular faces, simple stick limbs, vivid solid clothing, detailed illustrated backgrounds. Use clear silhouettes and expressive gestures. No photorealism.'},
 {id:'soft-illustration',label:'Soft Illustrated Stickman',description:'Warm muted palette, gentle contours, simplified layered environments and softer faces.',thumbnail:'/stick/art-soft.jpg',prompt:'Soft flat illustration with a muted warm palette, gentle contours and subtle layered scenery. Keep characters simple and motion readable.'}
];
export const artStyleIds=artStyles.map(s=>s.id);
export const artStyleOf=project=>project?.artStyle??LEGACY_ART_STYLE;
export const artStyleInfo=project=>artStyles.find(s=>s.id===artStyleOf(project))??artStyles.find(s=>s.id===LEGACY_ART_STYLE);
