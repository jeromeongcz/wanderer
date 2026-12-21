import {validateProject,copy,effects,cameras} from './domain.mjs';
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const eq=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const fields=(v,keys)=>Object.fromEntries(keys.map(k=>[k,v[k]]));
const sameSpeech=(a,b)=>a.speaker===b.speaker&&a.text===b.text;
function reconcileCues(cues,old=[]){
 if(!Array.isArray(cues))throw Error('Candidate cues must be an array');
 return cues.map(c=>{const before=old.find(x=>x.id===c.id);return {...fields(c,['id','speaker','text','start','duration']),assetId:before&&sameSpeech(before,c)?before.assetId:null,volume:before&&sameSpeech(before,c)?before.volume:1,...(before&&sameSpeech(before,c)&&before.envelope?{envelope:before.envelope}:{})}});
}
// Models often write a speaker's name, or 'Narrator', where the cast ID is required.
function speakerIds(cues,actors){
 if(!Array.isArray(cues)||!Array.isArray(actors))return cues;
 const key=v=>String(v).trim().toLowerCase(),ids=new Map([['narrator','narrator'],...actors.map(a=>[key(a?.name),a?.id]),...actors.map(a=>[key(a?.id),a?.id])]);
 return cues.map(c=>({...c,speaker:ids.get(key(c?.speaker))??c?.speaker}));
}
// AI output only: replace unsupported cosmetic values and clamp ranges instead of losing the whole plan.
// Anything that changes the story (cast, motion kind, location, timing) still fails validation.
const clamp=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):fallback;
const either=(v,list)=>list.includes(v)?v:list[0];
const tidyActor=a=>a&&typeof a==='object'?{...a,x:clamp(a.x,-12,12,0),scale:clamp(a.scale,.5,1.35,1),seed:Math.round(clamp(a.seed,0,999,1)),prop:either(a.prop,['none','bag']),color:/^#[0-9a-f]{6}$/i.test(a.color)?a.color:undefined}:a;
const tidyAction=a=>a&&typeof a==='object'?{...a,intensity:clamp(a.intensity,0,1,1)}:a;
const each=(v,fn)=>Array.isArray(v)?v.map(fn):v;
function completeScene(raw,old,id,props=old?.props){
 if(!raw||typeof raw!=='object')throw Error('Invalid scene candidate');
 return {...fields(raw,['title','duration','environment','caption']),effect:either(raw.effect,effects),camera:either(raw.camera,cameras),actors:each(raw.actors,tidyActor),actions:each(raw.actions,tidyAction),id,props,approved:false,music:old?.music??null,cues:reconcileCues(speakerIds(raw.cues,raw.actors),old?.cues)};
}
export function makeCandidate(process,project,raw,sceneId){
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.scenes))throw Error('Provider result is not a scene plan');
 if(process==='script-refinement')return validateProject({...project,...fields(raw,['title','premise','script']),approved:false});
 if(sceneId){
  if(raw.scenes.length!==1)throw Error('A scoped candidate must return exactly one scene');
  const old=project.scenes.find(s=>s.id===sceneId),s=raw.scenes[0];if(!old||!s||typeof s!=='object')throw Error('Selected scene missing');
  let proposed;
  switch(process){
   case 'environment-design':proposed={...old,...fields(s,['environment','effect','camera'])};break;
   case 'motion-direction':proposed={...old,actions:s.actions};break;
   case 'character-design':{
    if(!Array.isArray(s.actors)||s.actors.length!==old.actors.length||old.actors.some(a=>!s.actors.some(b=>a.id===b?.id)))throw Error('Character design must preserve the existing cast IDs');
    proposed={...old,actors:old.actors.map(a=>({...a,...fields(s.actors.find(b=>b.id===a.id),['old','color','scale','face','seed','prop'])}))};break;
   }
   case 'audio-direction':proposed={...old,cues:reconcileCues(s.cues,old.cues)};break;
   case 'scene-direction':case 'review':proposed=completeScene(s,old,old.id);break;
   default:throw Error('Unsupported scoped creative process');
  }
  return validateProject({...project,scenes:project.scenes.map(s=>s.id===sceneId?{...proposed,approved:false}:s)});
 }
 if(process!=='creative-plan')throw Error('Choose a scene for this process');
 // Require stable identifiers. If a newly planned scene has no ID, assign a unique deterministic one.
 const reserved=new Set(project.scenes.map(s=>s.id)),seen=new Set();
 const scenes=raw.scenes.map((s,i)=>{let id=s?.id;if(!id){let n=i+1;while(reserved.has('scene-'+n)||seen.has('scene-'+n))n++;id='scene-'+n}if(seen.has(id))throw Error('Duplicate scene candidate ID');seen.add(id);return completeScene(s,project.scenes.find(old=>old.id===id),id,s?.props)});
 return validateProject({...project,...fields(raw,['title','premise','script']),approved:false,models:raw.models??project.models,characters:raw.characters?.length?raw.characters:project.characters,scenes});
}
const groups=[['layout',['title','duration','environment','effect','camera','props']],['cast',['actors']],['motion',['actions']],['audio',['cues','music']],['caption',['caption']]];
export function candidateChanges(current,proposed){
 const changes=[],add=(id,label,old,next,sceneId=null)=>{if(!eq(old,next))changes.push({id,label,before:old,after:next,sceneId})};
 add('story','Story / script',fields(current,['title','premise','script']),fields(proposed,['title','premise','script']));
 add('research','Initial story research and visual direction',current.initialResearch??null,proposed.initialResearch??null);
 add('characters','Character designs',current.characters??[],proposed.characters??[]);
 add('models','Objects & settings drawn in three.js',current.models??[],proposed.models??[]);
 if(!eq(current.scenes.map(s=>s.id),proposed.scenes.map(s=>s.id))){
  add('structure','Scene structure, order and content',current.scenes.map(s=>({...s,approved:false})),proposed.scenes.map(s=>({...s,approved:false})));return changes;
 }
 for(const old of current.scenes){const s=proposed.scenes.find(x=>x.id===old.id);for(const [kind,keys] of groups)add(old.id+':'+kind,old.title+' · '+kind,fields(old,keys),fields(s,keys),old.id)}
 return changes;
}
export function applyCandidateChanges(current,proposed,selected){
 const changes=candidateChanges(current,proposed);
 if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||selected.some(id=>!changes.some(c=>c.id===id)))throw Error('Select at least one valid candidate change');
 let p=copy(current);for(const c of changes.filter(x=>selected.includes(x.id))){
  if(c.id==='structure')p.scenes=copy(c.after);
  else if(c.id==='story')Object.assign(p,copy(c.after));
  else if(c.id==='characters')p.characters=copy(c.after);
  else if(c.id==='models')p.models=copy(c.after);
  else if(c.id==='research'){if(c.after)p.initialResearch=copy(c.after);else delete p.initialResearch;}
  else p.scenes=p.scenes.map(s=>s.id===c.sceneId?{...s,...copy(c.after),approved:false}:s);
 }
 return validateProject(p);
}
