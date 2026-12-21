// Continuity references: one per character, environment, object and effect in the approved storyboard.
// An approval stores the reference's signature, so any later change makes it pending again.
import {artStyleOf} from './art-styles.mjs';
const lookKeys=['name','old','color','scale','seed','prop'];
const lookOf=a=>Object.fromEntries(lookKeys.map(k=>[k,a[k]]));
export function referencesOf(project){
 const refs=new Map(),style=artStyleOf(project);
 const add=(type,id,name,look)=>{const key=type+':'+id;if(!refs.has(key))refs.set(key,{key,type,id,name,look,signature:JSON.stringify([look,style])})};
 for(const s of project.storyboard?.scenes??[]){
  for(const a of s.actors){add('character',a.id,a.name,lookOf(a));if(a.prop!=='none')add('object',a.prop,a.prop,{prop:a.prop})}
  for(const p of s.props??[]){const m=project.models?.find(x=>x.id===p.model);if(m){add('object','model-'+m.id,m.name,{shapes:m.shapes});refs.get('object:model-'+m.id).model=m.id}}
  add('environment',s.environment,s.environment,{environment:s.environment});
  if(s.effect!=='none')add('effect',s.effect,s.effect,{effect:s.effect});
 }
 for(const c of project.characters??[]){const r=refs.get('character:'+c.id);if(r){r.design=c;r.signature=JSON.stringify([r.look,style,c])}}
 return [...refs.values()];
}
export const isApproved=(project,ref)=>project.references?.[ref.key]===ref.signature;
export const pendingReferences=project=>referencesOf(project).filter(r=>!isApproved(project,r));
// What in a production scene no longer matches the approved references.
export function sceneDrift(project,scene){
 const refs=new Map(referencesOf(project).map(r=>[r.key,r])),out=[];
 for(const a of scene.actors){const r=refs.get('character:'+a.id);if(!r||JSON.stringify(r.look)!==JSON.stringify(lookOf(a)))out.push(a.name)}
 for(const p of scene.props??[])if(!refs.has('object:model-'+p.model))out.push(p.model);
 if(!refs.has('environment:'+scene.environment))out.push(scene.environment);
 if(scene.effect!=='none'&&!refs.has('effect:'+scene.effect))out.push(scene.effect);
 return out;
}
