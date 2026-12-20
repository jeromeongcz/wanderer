// Project-wide, renderer-supported style presets. Existing projects without a style
// retain their old artwork; only intentionally new projects default to Bold Line.
export const LEGACY_ART_STYLE='soft-illustration';
export const DEFAULT_ART_STYLE='bold-line';
export const artStyles=[
 {id:'bold-line',label:'Bold Line Stickman',description:'Heavy outlines, expressive round faces, thin articulated limbs and colorful illustrated settings.',thumbnail:'/stick/art-bold.jpg',prompt:'Flat bold black outlines, pale circular faces, simple stick limbs, vivid solid clothing, detailed illustrated backgrounds. Use clear silhouettes and expressive gestures. No photorealism.'},
 {id:'soft-illustration',label:'Soft Illustrated Stickman',description:'Warm muted palette, gentle contours, simplified layered environments and softer faces.',thumbnail:'/stick/art-soft.jpg',prompt:'Soft flat illustration with a muted warm palette, gentle contours and subtle layered scenery. Keep characters simple and motion readable.'},
 {id:'minimal-line',label:'Minimal Line Stickman',description:'Fine ink lines, small expressive eyes, gentle colors and unobtrusive settings.',thumbnail:'/stick/art-minimal.jpg',prompt:'Classic slim stick figures with round pale heads, small expressive eyes, fine clean lines and quiet pastel environments. Keep the scene uncluttered and storytelling first.'},
 {id:'hand-drawn',label:'Hand-Drawn Stickman',description:'Warm paper texture, slightly irregular ink contours and nostalgic colors.',thumbnail:'/stick/art-hand-drawn.jpg',prompt:'Simple hand-drawn ink stick figures, subtly irregular contours, warm paper grain and muted nostalgic scenery. Keep the linework stable in motion and gestures clear.'},
 {id:'graphic-novel',label:'Graphic Novel Stickman',description:'Confident ink shapes, angular shadow blocks and cinematic teal and warm tones.',thumbnail:'/stick/art-graphic-novel.jpg',prompt:'Flat graphic-novel stick figures with clean dark silhouettes, simplified angular clothing shadows and cinematic teal/ochre scenery. Avoid realistic or muscular anatomy.'},
 {id:'monochrome',label:'Monochrome Stickman',description:'Charcoal grayscale characters, dark atmospheric settings and restrained amber light.',thumbnail:'/stick/art-monochrome.jpg',prompt:'Black, white and charcoal stick figures and environments with a small selective amber light accent. Strong silhouettes and dramatic readable facial expressions; no photorealism.'}
];
export const artStyleIds=artStyles.map(s=>s.id);
export const artStyleOf=project=>project?.artStyle??LEGACY_ART_STYLE;
export const artStyleInfo=project=>artStyles.find(s=>s.id===artStyleOf(project))??artStyles.find(s=>s.id===LEGACY_ART_STYLE);
