// AI-made objects and settings: flat shapes as data, drawn with three.js. Never code.
// Invalid shapes, models and placements are dropped: they are cosmetic and must not lose a whole plan.
const types=['rect','ellipse','line','polygon'],minimum={rect:4,ellipse:4,line:4,polygon:6};
const list=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
const clamp=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):fallback;
const name=v=>typeof v==='string'?v.trim().slice(0,80):'';
export function cleanModels(input){
 const seen=new Set();
 return list(input,12).flatMap(m=>{
  const id=name(m?.id);if(!/^[\w-]+$/.test(id)||seen.has(id))return [];
  const shapes=list(m.shapes,60).flatMap(s=>{
   let points=list(s?.points,48);
   if(!types.includes(s?.type)||!/^#[0-9a-f]{6}$/i.test(s.color)||points.length<minimum[s.type]||!points.every(Number.isFinite))return [];
   points=points.slice(0,points.length-points.length%2).map(n=>clamp(n,-20,20,0));
   return [{type:s.type,color:s.color,points,width:clamp(s.width,.02,2,.1),glow:s.glow===true}];
  });
  if(!shapes.length)return [];
  seen.add(id);return [{id,name:name(m.name)||id,shapes}];
 });
}
export function cleanProps(input,models){
 const ids=new Set(models.map(m=>m.id));
 return list(input,12).filter(p=>ids.has(p?.model)).map(p=>({model:p.model,x:clamp(p.x,-12,12,0),y:clamp(p.y,-4,12,0),scale:clamp(p.scale,.1,4,1),front:p.front===true}));
}
const string={type:'string'},number={type:'number'},boolean={type:'boolean'};
const object=properties=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties});
export const shapesSchema={type:'array',items:object({type:{type:'string',enum:types},color:string,points:{type:'array',items:number},width:number,glow:boolean})};
export const modelsSchema={type:'array',items:object({id:string,name:string,shapes:shapesSchema})};
export const propsSchema={type:'array',items:object({model:string,x:number,y:number,scale:number,front:boolean})};
export const shapeRules='Shapes are flat and drawn in order, later ones on top, in world units with y up and the origin at the bottom centre of the object; a standing character is about 4.5 tall and the frame about 6 wide. points: rect = two opposite corners [x1,y1,x2,y2]; ellipse = [centreX,centreY,radiusX,radiusY]; line = a path [x1,y1,x2,y2,...] drawn with width; polygon = 3 or more corners. color is #rrggbb. glow true adds a soft light around a shape.';
export const modelRules='Draw every object, vehicle or setting the story needs that the built-in environments lack (for example a lamp, boat, pier, net or night sky) as a model in models, then place it in that scene\'s props: x and y position its bottom centre (ground is y 0), front true draws it over the characters. A backdrop is one large model listed first in props. Reuse the same model across scenes for continuity; at most 12 models of 60 shapes. Models stay still and cannot be held. '+shapeRules;
