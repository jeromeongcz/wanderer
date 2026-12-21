import {artStyleIds} from './art-styles.mjs';
export const workflowStages=[{id:0,label:'Creative Studio'},{id:4,label:'Storyboard'},{id:5,label:'References'},{id:1,label:'Scene Production'},{id:2,label:'Audio & Composition'},{id:3,label:'Preview & Export'}];
export const planningModes=['development','research'];
export const planningStoryTypes=['Fiction','Fact-based','Folklore','Adaptation'];
export const findingKinds=['Unverified','Folklore','Speculation','Creative direction'];
export const planningDuration=(v)=>{if(!Number.isInteger(v)||v<5||v>600)throw Error('Target duration must be a whole number from 5 to 600 seconds');return v};
export const safeSource=(x)=>{if(typeof x!=='string'||x.length>1000)return false;try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
const content=(x,max,required=false)=>{if(typeof x!=='string'||x.length>max||required&&!x.trim())throw Error('Invalid story research details');return x.trim()};
export function normalizeInitialResearch(r){
 if(r==null)return null;
 if(typeof r!=='object'||Array.isArray(r)||!planningModes.includes(r.mode)||!planningStoryTypes.includes(r.storyType)||!r.input||!artStyleIds.includes(r.input.artStyle)||typeof r.jobId!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(r.jobId))throw Error('Invalid initial story research');
 if(!Array.isArray(r.findings)||r.findings.length>8)throw Error('Invalid story research findings');
 const findings=r.findings.map(f=>{
  if(!f||!findingKinds.includes(f.kind)||!Array.isArray(f.sources)||f.sources.length>8||f.sources.some(x=>!safeSource(x)))throw Error('Invalid story research finding');
  return {claim:content(f.claim,1500,true),kind:f.kind,sources:[...new Set(f.sources)]};
 });
 return {jobId:r.jobId,mode:r.mode,storyType:r.storyType,summary:content(r.summary,5000,true),visualDirection:content(r.visualDirection,3000,true),findings,input:{title:content(r.input.title,150,true),premise:content(r.input.premise,30000,true),language:content(r.input.language,40,true),artStyle:r.input.artStyle,targetDuration:planningDuration(r.input.targetDuration)}};
}
export function researchIsStale(project){
 const r=project.initialResearch;return !!r&&(r.input.title!==project.title||r.input.premise!==project.premise||r.input.language!==project.language||r.input.artStyle!==project.artStyle);
}
