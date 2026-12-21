import {shapesSchema} from '../shared/models.mjs';
import {artStyleOf} from '../shared/art-styles.mjs';
import {fork} from 'node:child_process';
import {join} from 'node:path';
import {rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createProviders,safeProviderDetail} from './providers/adapters.mjs';
import {makeCandidate,candidateChanges} from '../shared/candidates.mjs';
import {initialPlanSchema,normalizeInitialPlan,normalizeStoryboardScene,normalizeStoryboardBeats,lookSchema,normalizeLook} from './initial-plan.mjs';
import {replySchema,planSchema,creativeSchema,parseReply,addReply} from './discovery.mjs';
import {fault} from './store.mjs';
export const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const safeError=e=>e?.code==='limit'?'Provider usage limit reached. No retry or fallback was attempted.':safeProviderDetail(String(e?.message||'Job failed'));
const limited=()=>Object.assign(Error('Provider blocked until a new request is explicitly confirmed'),{code:'limit'});
export function createJobs({store,dir,providers=createProviders(),renderWorker,concurrency=2}){
 const active=new Map(),queue=[];let stopping=false;
 function submit(process,payload,meta){if(stopping)throw fault(503,'Studio is shutting down');const job=store.createJob(process,payload,meta);if(job.state==='queued'&&!queue.includes(job.id)){queue.push(job.id);pump()}return store.job(job.id)}
 function pump(){
  if(stopping)return;
  for(let i=0;i<queue.length;i++){
   const id=queue[i],j=store.job(id);if(!j||j.state!=='queued'){queue.splice(i--,1);continue;}
   if(j.route&&store.pref('limit:'+j.route.provider,null)){queue.splice(i--,1);store.updateJob(id,{state:'limit',stage:'Held after provider limit',detail:'Not dispatched. Retry this individual job after confirming.'});continue}
   const category=j.process==='render'?'render':'ai';
   if([...active.values()].some(a=>a.category===category))continue;
   queue.splice(i--,1);const controller=new AbortController(),entry={category,controller};active.set(id,entry);
   entry.promise=execute(id,controller).catch(e=>console.error('Job persistence error:',safeError(e))).finally(()=>{active.delete(id);pump()});
  }
 }
 async function render(id,payload,signal){
  const output=join(dir,'exports',id+'.mp4'),workDir=join(dir,'render-work',id);
  return new Promise((res,rej)=>{
   const child=renderWorker?renderWorker():fork(new URL('./render-worker.mjs',import.meta.url),[],{stdio:['ignore','ignore','ignore','ipc']});
   let result=null,err=null,abortTimer,killTimer,settled=false;
   const finish=async(code)=>{if(settled)return;settled=true;clearTimeout(abortTimer);clearTimeout(killTimer);signal.removeEventListener('abort',abort);await rm(workDir,{recursive:true,force:true}).catch(()=>{});
    if(signal.aborted||!result||code||err){await rm(output,{force:true}).catch(()=>{});await rm(output+'.partial.mp4',{force:true}).catch(()=>{});rej(err||Error(signal.aborted?'Render cancelled':'Renderer exited without a valid output'))}
    else res({...result,file:id+'.mp4',id,projectId:payload.projectId,revision:payload.revision,artStyle:artStyleOf(payload.project),sceneId:payload.sceneId??null,draft:payload.draft===true,created:Date.now()});
   };
   const abort=()=>{try{child.send({cancel:true},()=>{})}catch{}abortTimer=setTimeout(()=>child.kill('SIGTERM'),8000);killTimer=setTimeout(()=>child.kill('SIGKILL'),15000)};
   signal.addEventListener('abort',abort,{once:true});
   child.on('message',m=>{if(signal.aborted||settled)return;if(m.error)err=Error(m.error);else if(m.result)result=m.result;else store.updateJob(id,{stage:m.stage,done:Number.isFinite(m.done)?m.done:null,total:Number.isFinite(m.total)?m.total:null});});
   child.once('error',e=>{err=e;if(!child.pid)void finish(1)});
   child.once('close',code=>void finish(code));child.once('exit',code=>void finish(code));
   if(signal.aborted){abort();child.kill('SIGTERM')}else child.send({project:payload.project,media:payload.media.map(a=>({...a,path:join(dir,'media',a.file)})),output,workDir,concurrency,gl:process.env.WANDERER_GL||'swangle'},e=>{if(e){err=e;child.kill('SIGTERM')}});
  });
 }
 function checkSnapshot(job,p){
  if(job.process==='discovery'){
   const c=store.getDoc('conversations',p.conversationId);if(!c||c.messages.at(-1)?.id!==p.messageId)throw fault(409,'Conversation changed. Start a new reply for the latest message.');
  }else if(job.route&&p.projectId){const current=store.project(p.projectId);if(!current||current.revision!==p.revision)throw fault(409,'Project changed. Generate from its current revision instead.')}
 }
 async function execute(id,controller){
  const j=store.job(id),p=store.jobPayload(id),signal=controller.signal;if(!j||!p)return;
  store.updateJob(id,{state:'running',stage:'Starting',done:null,total:null});
  try{
   let result,meta=null;
   if(j.process==='render'){
    result=await render(id,p,signal);if(signal.aborted)throw Error('Cancelled');store.completeExport(id,result,meta);return;
   }else if(j.process==='catalog'){
    store.updateJob(id,{stage:'Discovering compatible models'});const adapter=providers[p.provider];if(!adapter)throw fault(400,'Unsupported provider');
    const catalog=await adapter.catalog(signal);if(signal.aborted)throw Error('Cancelled');store.setPref('catalog:'+p.provider,catalog);result={provider:p.provider,models:catalog.length};
   }else{
    const route=j.route,adapter=providers[route.provider];if(!adapter)throw fault(400,'Unsupported provider');
    checkSnapshot(j,p);if(store.pref('limit:'+route.provider,null))throw limited();
    store.updateJob(id,{stage:'Checking model and reasoning'});const models=await adapter.catalog(signal);
    if(!models.some(m=>m.id===route.model&&m.reasoning.includes(route.reasoning)))throw fault(400,'The selected model/reasoning is no longer supported');
    if(signal.aborted)throw Error('Cancelled');checkSnapshot(j,p);if(store.pref('limit:'+route.provider,null))throw limited();
    store.updateJob(id,{stage:j.process==='initial-plan'?(p.mode==='research'?'Researching story and planning storyboard':'Developing story and storyboard')+' · '+route.provider:j.process==='storyboard-beats'?'Regenerating scene actions from approved storyboard · '+route.provider:j.process==='storyboard-scene'?'Generating scene from approved storyboard · '+route.provider:'Waiting for '+route.provider});
    const schema=j.process==='discovery'?replySchema:j.process==='initial-plan'?initialPlanSchema:j.process==='reference-design'?(p.kind==='model'?{type:'object',additionalProperties:false,required:['shapes'],properties:{shapes:shapesSchema}}:lookSchema):j.process==='creative-plan'?creativeSchema:planSchema,method=p.mode==='research'?'research':'generate';
    if(method==='research'&&(route.provider!=='Claude Code'||!adapter.research))throw fault(400,'Verified research is available only with Claude Code');
    const answer=await adapter[method](route,p.prompt,schema,route.provider==='OpenRouter Free'?6000:null,signal);
    if(signal.aborted)throw Error('Cancelled');
    meta={actualModel:answer.actualModel??null,actualReasoning:answer.actualReasoning??null,usage:answer.usage??null};
    if(j.process==='discovery'){
     const parsed=parseReply(answer.result);if(!parsed.reply&&!parsed.cards.length)throw Error('Provider did not return a useful reply');
     const links=Array.isArray(answer.sources)?answer.sources.map(x=>x.url||x):[];
     const updated=store.updateDoc('conversations',p.conversationId,c=>{if(c.messages.at(-1)?.id!==p.messageId)throw fault(409,'Conversation changed while AI was running; start a new reply');return addReply(c,parsed,p.mode==='research'?'research':'ai',links)});
     result={conversationId:updated.id,cards:parsed.cards.length};
    }else if(j.process==='initial-plan'){
     store.updateJob(id,{stage:'Validating story, cast, scenes and speech'});
     const proposed=normalizeInitialPlan(p.project,answer.result,p,id,answer.sources??[],store.assets());
     result={candidate:proposed,changeCount:candidateChanges(p.project,proposed).length,projectId:p.projectId,revision:p.revision,mode:p.mode,targetDuration:p.targetDuration};
    }else if(j.process==='reference-design'){
     result={look:normalizeLook(answer.result,p.kind),refKey:p.key,projectId:p.projectId};
    }else if(j.process==='storyboard-beats'){
     store.updateJob(id,{stage:'Validating planned actions against storyboard'});
     const candidate=normalizeStoryboardBeats(p.project,answer.result,p.sceneId,store.assets());
     result={candidate,changeCount:candidateChanges(p.project,candidate).length,projectId:p.projectId,revision:p.revision,sceneId:p.sceneId};
    }else if(j.process==='storyboard-scene'){
     store.updateJob(id,{stage:'Validating generated scene against storyboard'});
     const proposed=normalizeStoryboardScene(p.project,answer.result,p.sceneId,store.assets());
     result={candidate:proposed,changeCount:candidateChanges(p.project,proposed).length,projectId:p.projectId,revision:p.revision,sceneId:p.sceneId};
    }else{
     const raw=typeof answer.result==='string'?JSON.parse(answer.result):answer.result;
     const proposed=makeCandidate(j.process,p.project,raw,p.sceneId);
     result={candidate:proposed,changeCount:candidateChanges(p.project,proposed).length,projectId:p.projectId,revision:p.revision};
    }
   }
   if(signal.aborted)throw Error('Cancelled');
   store.updateJob(id,{state:'completed',stage:'Completed',detail:j.process==='initial-plan'?'Story plan ready for review':j.process==='storyboard-beats'?'Scene actions ready for review':j.process==='storyboard-scene'?'Production scene ready for review':'Result saved',result,meta,done:1,total:1});
  }catch(e){const state=signal.aborted?'cancelled':e?.code==='limit'?'limit':'failed';if(state==='limit'&&j.route)store.setPref('limit:'+j.route.provider,Date.now());store.updateJob(id,{state,stage:state==='cancelled'?'Cancelled':state==='limit'?'Provider limit reached':'Failed',detail:signal.aborted?'Stopped; no approved result overwritten.':safeError(e)});}
 }
 function cancel(id){const j=store.job(id);if(!j)throw fault(404,'Job not found');if(j.state==='queued'||j.state==='paused'){store.updateJob(id,{state:'cancelled',stage:'Cancelled'});pump();return store.job(id)}if(j.state==='running'){const a=active.get(id);if(!a)throw fault(409,'Job cannot be cancelled here');a.controller.abort();store.updateJob(id,{stage:'Cancelling'});return store.job(id)}throw fault(409,'Job already finished');}
 function pause(id,resume=false){const j=store.job(id);if(!j||j.process!=='render'||j.state!==(resume?'paused':'queued'))throw fault(409,'Only not-yet-started renders can be paused or resumed');store.updateJob(id,{state:resume?'queued':'paused',stage:resume?'Queued':'Paused'});if(resume){if(!queue.includes(id))queue.push(id);pump()}return store.job(id)}
 function retry(id,confirmed=false){const j=store.job(id);if(!j||!['failed','interrupted','cancelled','limit'].includes(j.state))throw fault(409,'Only unsuccessful jobs can be retried');if(j.route&&!confirmed)throw fault(409,'Confirm retry of this AI request');const p=store.jobPayload(id);checkSnapshot(j,p);if(j.route&&store.pref('limit:'+j.route.provider,null))store.setPref('limit:'+j.route.provider,null);return submit(j.process,p,{name:j.name,scope:j.scope,route:j.route??null,key:j.key,retryOf:id});}
 async function stop(){stopping=true;const items=[...active.values()];for(const a of items)a.controller.abort();for(const id of queue){const j=store.job(id);if(j?.state==='queued')store.updateJob(id,{state:'interrupted',stage:'Interrupted by shutdown',detail:'Explicitly retry this saved input.'})}await Promise.allSettled(items.map(x=>x.promise))}
 return {submit,cancel,pause,retry,stop,providers};
}
