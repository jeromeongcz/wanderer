import {fork} from 'node:child_process';
import {join} from 'node:path';
import {rm} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {createProviders} from './providers/adapters.mjs';
import {validateProject,readiness} from '../shared/domain.mjs';
import {replySchema,planSchema,parseReply,addReply} from './discovery.mjs';
import {fault} from './store.mjs';
export const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const routeEqual=(a,b)=>a?.provider===b?.provider&&a?.model===b?.model&&a?.reasoning===b?.reasoning;
const safeError=e=>e?.code==='limit'?'Provider usage limit reached. No retry or fallback was attempted.':String(e?.message||'Job failed').replace(/(?:sk-|Bearer\s+)[\w-]+/gi,'[redacted]').slice(0,500);
export function createJobs({store,dir,providers=createProviders(),renderWorker,concurrency=2}){
 const active=new Map(),queue=[];
 function submit(process,payload,meta){const job=store.createJob(process,payload,meta);if(job.state==='queued'&&!queue.includes(job.id)){queue.push(job.id);pump()}return job;}
 function pump(){
  for(let i=0;i<queue.length;i++){
   const id=queue[i],j=store.job(id);if(!j||j.state!=='queued'){queue.splice(i--,1);continue;}
   const category=j.process==='render'?'render':'ai';
   if([...active.values()].some(a=>a.category===category))continue;
   queue.splice(i--,1);const controller=new AbortController();active.set(id,{category,controller});void execute(id,controller).finally(()=>{active.delete(id);pump()});
  }
 }
 function render(id,payload,signal){
  const output=join(dir,'exports',id+'.mp4');
  return new Promise((res,rej)=>{
   const child=renderWorker?renderWorker():fork(new URL('./render-worker.mjs',import.meta.url),[],{stdio:['ignore','ignore','ignore','ipc']});
   let result=null,err=null,abortTimer;const abort=()=>{child.kill('SIGTERM');abortTimer=setTimeout(()=>child.kill('SIGKILL'),3000);};signal.addEventListener('abort',abort,{once:true});
   child.on('message',m=>{if(signal.aborted)return;if(m.error)err=Error(m.error);else if(m.result)result=m.result;else store.updateJob(id,{stage:m.stage,done:Number.isFinite(m.done)?m.done:null,total:Number.isFinite(m.total)?m.total:null});});
   child.once('error',e=>{err=e});
   child.once('exit',async(code)=>{clearTimeout(abortTimer);signal.removeEventListener('abort',abort);if(signal.aborted||!result||code){await rm(output,{force:true}).catch(()=>{});await rm(output+'.partial.mp4',{force:true}).catch(()=>{});rej(err||Error(signal.aborted?'Render cancelled':'Renderer exited without a valid output'));}else res({...result,file:id+'.mp4',id,projectId:payload.projectId,revision:payload.revision,created:Date.now()});});
   if(signal.aborted)abort();else child.send({project:payload.project,media:payload.media.map(a=>({...a,path:join(dir,'media',a.file)})),output,concurrency,gl:process.env.WANDERER_GL||'swangle'});
  });
 }
 async function execute(id,controller){
  const j=store.job(id),p=store.jobPayload(id),signal=controller.signal;if(!j||!p)return;
  store.updateJob(id,{state:'running',stage:'Starting',done:null,total:null});
  try{
   let result,meta=null;
   if(j.process==='render'){
    result=await render(id,p,signal);if(signal.aborted)throw Error('Cancelled');store.addExport(result);
   }else if(j.process==='catalog'){
    store.updateJob(id,{stage:'Discovering compatible models'});const adapter=providers[p.provider];if(!adapter)throw fault(400,'Unsupported provider');
    const catalog=await adapter.catalog();if(signal.aborted)throw Error('Cancelled');store.setPref('catalog:'+p.provider,catalog);result={provider:p.provider,models:catalog.length};
   }else{
    const route=j.route,adapter=providers[route.provider];if(!adapter)throw fault(400,'Unsupported provider');
    store.updateJob(id,{stage:'Checking model and reasoning'});const models=await adapter.catalog();
    if(!models.some(m=>m.id===route.model&&m.reasoning.includes(route.reasoning)))throw fault(400,'The selected model/reasoning is no longer supported');
    if(signal.aborted)throw Error('Cancelled');
    store.updateJob(id,{stage:'Waiting for '+route.provider});
    const schema=j.process==='discovery'?replySchema:planSchema;
    const method=p.mode==='research'?'research':'generate';
    if(method==='research'&&(route.provider!=='Claude Code'||!adapter.research))throw fault(400,'Verified research is available only with Claude Code');
    const answer=await adapter[method](route,p.prompt,schema,route.provider==='OpenRouter Free'?6000:null,signal);
    if(signal.aborted)throw Error('Cancelled');
    meta={actualModel:answer.actualModel??null,actualReasoning:answer.actualReasoning??null,usage:answer.usage??null};
    // Keep results as candidates; never automatically apply AI project changes.
    if(j.process==='discovery'){
     const parsed=parseReply(answer.result);if(!parsed.reply&&!parsed.cards.length)throw Error('Provider did not return a useful reply');
     const conversation=store.getDoc('conversations',p.conversationId);
     if(!conversation||conversation.messages.at(-1)?.id!==p.messageId)throw Error('Conversation changed while AI was running; retry using the latest message');
     const links=Array.isArray(answer.sources)?answer.sources.map(x=>x.url||x):[];
     const updated=addReply(conversation,parsed,p.mode==='research'?'research':'ai',links);
     store.putDoc('conversations',conversation.id,updated);result={conversationId:conversation.id,cards:parsed.cards.length};
    }else{
     const raw=typeof answer.result==='string'?JSON.parse(answer.result):answer.result;
     if(!raw||!Array.isArray(raw.scenes))throw Error('Provider result is not a scene plan');
     const normalize=(s,id)=>({...s,id,approved:false,music:null,cues:s.cues.map(c=>({...c,assetId:null,volume:1}))});
     if(p.sceneId&&raw.scenes.length!==1)throw Error('A scoped candidate must return exactly one scene');
     const proposed=p.sceneId?{...p.project,scenes:p.project.scenes.map(s=>s.id===p.sceneId?normalize(raw.scenes[0],s.id):s)}:{...p.project,title:raw.title,premise:raw.premise,script:raw.script,approved:false,scenes:raw.scenes.map((s,i)=>normalize(s,'scene-'+(i+1)))};
     result={candidate:validateProject(proposed),projectId:p.projectId,revision:p.revision};
    }
   }
   if(signal.aborted)throw Error('Cancelled');
   store.updateJob(id,{state:'completed',stage:'Completed',detail:'Result saved',result,meta,...(j.process==='render'?{done:result.frames,total:result.frames}:{done:1,total:1})});
  }catch(e){const state=signal.aborted?'cancelled':e?.code==='limit'?'limit':'failed';if(state==='limit'&&j.route)store.setPref('limit:'+j.route.provider,Date.now());store.updateJob(id,{state,stage:state==='cancelled'?'Cancelled':state==='limit'?'Provider limit reached':'Failed',detail:signal.aborted?'Stopped; no approved result overwritten.':safeError(e)});}
 }
 function cancel(id){const j=store.job(id);if(!j)throw fault(404,'Job not found');if(j.state==='queued'||j.state==='paused'){store.updateJob(id,{state:'cancelled',stage:'Cancelled'});pump();return store.job(id)}if(j.state==='running'){const a=active.get(id);if(!a)throw fault(409,'Job cannot be cancelled here');a.controller.abort();store.updateJob(id,{stage:'Cancelling'});return store.job(id)}throw fault(409,'Job already finished');}
 function pause(id,resume=false){const j=store.job(id);if(!j||j.process!=='render'||j.state!==(resume?'paused':'queued'))throw fault(409,'Only not-yet-started renders can be paused or resumed');store.updateJob(id,{state:resume?'queued':'paused',stage:resume?'Queued':'Paused'});if(resume){queue.push(id);pump()}return store.job(id)}
 function retry(id,confirmed=false){const j=store.job(id);if(!j||!['failed','interrupted','cancelled','limit'].includes(j.state))throw fault(409,'Only unsuccessful jobs can be retried');if(j.route&&!confirmed)throw fault(409,'Confirm retry of this AI request');const p=store.jobPayload(id);if(j.route&&store.pref('limit:'+j.route.provider,null))store.setPref('limit:'+j.route.provider,null);return submit(j.process,p,{name:j.name,scope:j.scope,route:j.route??null,key:j.key,retryOf:id});}
 return {submit,cancel,pause,retry,stop(){for(const a of active.values())a.controller.abort();},providers};
}
