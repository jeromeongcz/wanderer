import {cleanModels,cleanProps,cleanCharacters} from './models.mjs';
import {normalizeInitialResearch} from './planning.mjs';
import {artStyleIds,artStyleOf,DEFAULT_ART_STYLE,LEGACY_ART_STYLE} from './art-styles.mjs';
export const ID=/^[a-zA-Z0-9_-]{1,80}$/;
export const motions=['idle','walk','run','turn','wave','point','nod','shrug','talk','blink','smile','sad','fear','sit','stand'];
export const environments=['village','room','forest','school','stage'];
export const effects=['none','rain','wind','smoke','fog','water','flicker'];
export const cameras=['static','track','pan','zoom'];
export const processes=['discovery','creative-plan','script-refinement','scene-direction','character-design','environment-design','motion-direction','audio-direction','review'];
export const colors=['#d5a64e','#6e9a8e','#849bb8','#be7971','#8d8ba7','#9ba878'];
export const framesFor=(project)=>Math.max(1,Math.round(project.scenes.reduce((s,x)=>s+x.duration,0)*project.fps));
export const durationOf=project=>project.scenes.reduce((s,x)=>s+x.duration,0);
export const copy=x=>structuredClone(x);
const die=m=>{throw Object.assign(new Error(m),{status:400});};
const str=(v,n,max=1000,allowEmpty=false)=>{if(typeof v!=='string'||v.length>max||(!allowEmpty&&!v.trim()))die('Invalid '+n);return v.trim();};
const num=(v,n,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)die('Invalid '+n+' ('+lo+'–'+hi+')');return v;};
const id=(x,n)=>{if(typeof x!=='string'||!ID.test(x))die('Invalid '+n);return x;};
const enumOf=(x,list,n)=>{if(!list.includes(x))die('Invalid '+n+' "'+String(x).slice(0,40)+'" (use '+list.join(', ')+')');return x;};
const arr=(x,n,l)=>{if(!Array.isArray(x)||x.length>l)die('Invalid '+n);return x;};
const unique=(list,n)=>{if(new Set(list.map(v=>v.id)).size!==list.length)die('Duplicate '+n+' identifier');return list;};
const obj=(v,n)=>{if(!v||typeof v!=='object'||Array.isArray(v))die('Invalid '+n);return v};
const minimumMotion={walk:.45,run:.35,turn:.30,sit:.4,stand:.4,wave:.25,point:.2,shrug:.2,nod:.2};
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:colors[0];
export function makeActor(id0='nico',name='Nico',x=-2.7,old=false,color=colors[0]){
 return {id:id0,name,x,old,color,scale:old?1.105:1,face:old?-1:1,seed:old?2:1,prop:old?'none':'bag'};
}
export function blankScene(id0='scene1',title='Scene 1',duration=9){
 return {id:id0,title,duration,environment:'village',effect:'none',camera:'static',actors:[makeActor()],actions:[],cues:[],caption:'',music:null,approved:false};
}
// Placeholder titles an AI plan should replace with one drawn from the story.
export const isUntitled=title=>/^\s*untitled( story)?\s*$/i.test(title);
export const namingRule='The current title is only a placeholder: replace it with a short original title (at most 8 words) that fits the story, in the story language.';
export function makeProject(title='Untitled story'){
 return {title,premise:'',script:'',language:'Tagalog',genre:'Drama',artStyle:DEFAULT_ART_STYLE,format:'9:16',resolution:720,fps:60,stage:0,approved:false,captionMode:'phrase',scenes:[blankScene()]};
}
export const sampleProject=()=>{
 const p=makeProject('Coming home');p.artStyle=LEGACY_ART_STYLE;
 p.premise='A boy comes home in the rain, and his father greets him.';p.script='Umuwi si Nico sa gitna ng ulan. Kumaway siya kay Tatay. “Tay, nandito na po ako!” “Halika, anak.”';
 p.scenes=[{...blankScene('home','Coming home',9),effect:'rain',camera:'track',caption:'',actors:[makeActor(),makeActor('father','Tatay',2.85,true,colors[1])],
  actions:[{id:'walk',subject:'nico',kind:'walk',start:0,duration:3.46,targetX:.64,intensity:1,direction:'right'},{id:'wave1',subject:'nico',kind:'wave',start:3.52,duration:1.76,intensity:1,direction:'right'},{id:'wave2',subject:'father',kind:'wave',start:4.34,duration:1.33,intensity:1,direction:'left'}],
  cues:[{id:'narr1',speaker:'narrator',text:'Umuwi si Nico sa gitna ng ulan.',start:0,duration:3.48,assetId:null,volume:1},{id:'narr2',speaker:'narrator',text:'Kumaway siya kay Tatay.',start:3.48,duration:2.12,assetId:null,volume:1},{id:'dlg1',speaker:'nico',text:'Tay, nandito na po ako!',start:5.63,duration:1.22,assetId:null,volume:1},{id:'dlg2',speaker:'father',text:'Halika, anak.',start:6.96,duration:1.24,assetId:null,volume:1}],music:{assetId:'builtin',volume:.66}}];return p;
};
const channel=k=>['walk','run','sit','stand','turn'].includes(k)?'lower':['wave','point','shrug'].includes(k)?'upper':['smile','sad','fear'].includes(k)?'expression':k;
// Every rule validateProject enforces on actions, for AI prompts.
export const motionRules='The only object a character can hold is a bag: prop is "bag" or "none". Speech rules: each cue speaker is exactly "narrator" or the id of an actor listed in that same scene, so list every speaking character in that scene\'s actors. Motion rules, per character: a stand needs an earlier sit, and a sit cannot follow another sit without a stand; stand before walking or running; no overlapping actions on one body channel (walk/run/sit/stand/turn; wave/point/shrug; smile/sad/fear); each walk or run needs a targetX different from the current position, at most 1.65*duration*scale away for walk and 3.4*duration*scale for run; minimum seconds '+Object.entries(minimumMotion).map(([k,v])=>k+' '+v).join(', ')+'.';
export function validateProject(input){
 const models=cleanModels(input?.models),characters=cleanCharacters(input?.characters);
 obj(input,'project');
 const scenes=unique(arr(input.scenes,'scenes',60).map((s)=>{
  obj(s,'scene');const duration=num(s.duration,'scene duration',1,120),actors=unique(arr(s.actors,'actors',8).map((a)=>{obj(a,'actor');if(a.id==='narrator')die('Narrator is a reserved speaker ID');return ({
   id:id(a.id,'actor'),name:str(a.name,'actor name',80),x:num(a.x,'actor x',-12,12),old:a.old===true,color:hex(a.color),scale:num(a.scale??1,'actor scale',.5,1.35),face:a.face===-1?-1:1,seed:num(a.seed??1,'seed',0,999),prop:enumOf(a.prop??'none',['none','bag'],'prop')
  })}),'actor');
  const actorIds=new Set(actors.map(a=>a.id));
  const where=(subject,at)=>' (scene "'+s.title+'", '+actors.find(a=>a.id===subject).name+', at '+at+'s)';
  const actions=unique(arr(s.actions,'actions',160).map(a=>{
   obj(a,'action');const kind=enumOf(a.kind,motions,'motion'),start=num(a.start,'action start',0,duration),dur=num(a.duration,'action duration',minimumMotion[kind]??.05,duration);
   if(start+dur>duration+.00001)die('Action '+a.id+' exceeds scene duration');if(!actorIds.has(a.subject))die('Action subject is missing');
   return {id:id(a.id,'action'),subject:a.subject,kind,start,duration:dur,intensity:num(a.intensity??1,'action intensity',0,1),direction:a.direction==='left'?'left':'right',...(['walk','run'].includes(kind)?{targetX:num(a.targetX,'target position',-12,12)}:{})};
  }),'action');
  for(let i=0;i<actions.length;i++)for(let j=i+1;j<actions.length;j++){const a=actions[i],b=actions[j];if(a.subject===b.subject&&channel(a.kind)===channel(b.kind)&&a.start<b.start+b.duration-1e-6&&b.start<a.start+a.duration-1e-6)die('Overlapping '+channel(a.kind)+' actions: '+a.id+' and '+b.id+where(b.subject,b.start));}
  for(const a of actors){let x=a.x,sat=false;for(const m of actions.filter(r=>r.subject===a.id).sort((r,b)=>r.start-b.start)){if(m.kind==='sit'){if(sat)die('Already sitting: '+a.name+where(a.id,m.start));sat=true}if(m.kind==='stand'){if(!sat)die('Sit before standing '+a.name+where(a.id,m.start));sat=false}if(['walk','run'].includes(m.kind)){if(sat)die('Stand before moving '+a.name+where(a.id,m.start));if(Math.abs(m.targetX-x)<.06*a.scale)die('Movement needs a destination different from its start'+where(a.id,m.start));if(Math.abs(m.targetX-x)>m.duration*(m.kind==='run'?3.4:1.65)*a.scale+.03)die('Movement too fast for '+a.name+'; lengthen or shorten stride distance'+where(a.id,m.start));x=m.targetX;}}}
  const cues=unique(arr(s.cues??[],'cues',100).map(c=>{
   obj(c,'speech cue');if(c.speaker!=='narrator'&&!actorIds.has(c.speaker))die('Unknown speaker "'+c.speaker+'" (scene "'+s.title+'"); speakers must be in that scene\'s cast or be the narrator');
   const st=num(c.start,'cue start',0,duration),d=num(c.duration,'cue duration',.05,duration);if(st+d>duration+.00001)die('Speech cue exceeds scene duration');
   return {id:id(c.id,'cue'),speaker:c.speaker,text:str(c.text,'cue text',3000),start:st,duration:d,assetId:c.assetId?id(c.assetId,'audio asset'):null,volume:num(c.volume??1,'speech volume',0,2),...(Array.isArray(c.envelope)?{envelope:c.envelope.slice(0,2400).map(v=>num(v,'audio envelope',0,1))}:{})};
  }),'cue');
  for(let i=0;i<cues.length;i++)for(let j=i+1;j<cues.length;j++){const a=cues[i],b=cues[j];if(a.start<b.start+b.duration-1e-6&&b.start<a.start+a.duration-1e-6)die('Overlapping speech cues: '+a.id+' and '+b.id+'; schedule one speaker at a time');}
  return {id:id(s.id,'scene'),title:str(s.title,'scene title',120),duration,environment:enumOf(s.environment,environments,'environment'),effect:enumOf(s.effect??'none',effects,'effect'),camera:enumOf(s.camera??'static',cameras,'camera'),actors,actions,cues,caption:str(s.caption??'','caption',3000,true),...(cleanProps(s.props,models).length?{props:cleanProps(s.props,models)}:{}),music:s.music?{assetId:id(s.music.assetId,'music'),volume:num(s.music.volume??.4,'music volume',0,1)}:null,approved:s.approved===true};
 }),'scene');
 if(!scenes.length)die('At least one scene is required');
 const out={title:str(input.title,'title',150),premise:str(input.premise??'','premise',30000,true),script:str(input.script??'','script',60000,true),language:str(input.language??'Tagalog','language',40),genre:str(input.genre??'Drama','genre',60),artStyle:enumOf(artStyleOf(input),artStyleIds,'artwork style'),format:enumOf(input.format,['9:16','16:9','1:1'],'format'),resolution:enumOf(input.resolution,[720,1080],'resolution'),fps:enumOf(input.fps,[30,60],'frame rate'),stage:Math.round(num(input.stage??0,'stage',0,5)),approved:input.approved===true,captionMode:enumOf(input.captionMode??'phrase',['phrase','word','off'],'caption style'),scenes};
 if(models.length)out.models=models;
 if(characters.length)out.characters=characters;
 if(input.initialResearch!=null)try{out.initialResearch=normalizeInitialResearch(input.initialResearch)}catch(e){die(e.message)}
 if(input.references!=null)out.references=Object.fromEntries(Object.entries(obj(input.references,'references')).filter(([,v])=>typeof v==='string'&&v.length<500).slice(0,200));
 if(input.storyboard!=null){
  const b=obj(input.storyboard,'storyboard'),sourceRevision=num(b.sourceRevision,'storyboard revision',1,Number.MAX_SAFE_INTEGER);
  const base=validateProject({...out,scenes:b.scenes,initialResearch:undefined,storyboard:undefined});
  out.storyboard={sourceRevision,scenes:base.scenes.map(s=>({...s,approved:false}))};
 }
 if(durationOf(out)>600)die('Maximum total project duration is 600 seconds');
 return out;
}
export function dimensions(p){const short=p.resolution,long=Math.round(short*16/9);return p.format==='16:9'?{width:long,height:short}:p.format==='1:1'?{width:short,height:short}:{width:short,height:long};}
export function frameRange(offset,start,duration,fps){const from=Math.round((offset+start)*fps),end=Math.round((offset+start+duration)*fps);return {from,end,durationInFrames:Math.max(0,end-from)}}
export function sceneAt(project,frame){let offset=0;for(const s of project.scenes){const r=frameRange(offset,0,s.duration,project.fps);if(frame<r.end||s===project.scenes.at(-1))return {scene:s,local:Math.max(0,Math.min(s.duration,(frame-r.from)/project.fps)),offset};offset+=s.duration;}}
export function readiness(project,assets=[]){
 const warnings=[],blockers=[],map=new Map(assets.map(a=>[a.id,a]));let offset=0;
 try{validateProject(project)}catch(e){blockers.push(e.message);return {warnings,blockers}}
 for(const s of project.scenes){
  if(!s.actors.length)warnings.push(s.title+': no actors');
  for(const c of s.cues){
   const slot=frameRange(offset,c.start,c.duration,project.fps);
   const words=c.text.trim().split(/\s+/).length;
   if(slot.durationInFrames===0)blockers.push('Speech cue is shorter than one frame: '+c.text.slice(0,50));
   if(!c.assetId){warnings.push(s.title+': caption / rehearsal only — '+c.text.slice(0,50));if(words/c.duration>5.5)blockers.push('Narration text exceeds estimated speaking time: '+c.text.slice(0,50))}
   else if(!map.has(c.assetId))blockers.push('Missing audio for '+c.text.slice(0,50));
   else {const duration=map.get(c.assetId).duration;if(!Number.isFinite(duration)||Math.ceil(Math.max(0,duration-.001)*project.fps)>slot.durationInFrames)blockers.push('Audio exceeds speaking time: '+c.text.slice(0,50));if(words/c.duration>5.5)warnings.push('Fast speech estimate: '+c.text.slice(0,50));}
  }
  if(s.music?.assetId!=='builtin'&&s.music&&!map.has(s.music.assetId))blockers.push('Missing music in '+s.title);
  offset+=s.duration;
 }
 return {warnings,blockers};
}
