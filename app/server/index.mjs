import http from 'node:http';
import {createReadStream,createWriteStream} from 'node:fs';
import {mkdir,readFile,stat,rename,rm} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {Transform} from 'node:stream';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {homedir} from 'node:os';
import {join,resolve,basename,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStore,newId,fault} from './store.mjs';
import {createJobs,hash} from './jobs.mjs';
import {newConversation,addMessage,addReply,parseReply,discoveryPrompt,creativePrompt,storyTypes} from './discovery.mjs';
import {validateProject,makeProject,readiness,processes,ID,copy} from '../shared/domain.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url)),exec=promisify(execFile);
const port=Number(process.env.WANDERER_STUDIO_PORT||4319);
const dir=resolve(process.env.WANDERER_STUDIO_DATA||join(homedir(),'.wanderer-animation-studio'));
const localHosts=new Set(['127.0.0.1:'+port,'localhost:'+port,'[::1]:'+port]);
const approvedOrigins=new Set([...localHosts].map(h=>'http://'+h));
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.map':'application/json','.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4','.ogg':'audio/ogg','.flac':'audio/flac','.mp4':'video/mp4','.webm':'video/webm','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const safeId=v=>typeof v==='string'&&ID.test(v)?v:(()=>{throw fault(400,'Invalid identifier')})();
const limitedText=(x,max=6000)=>typeof x==='string'?x.trim().slice(0,max):'';
const providerIds=['Codex','Claude Code','OpenRouter Free'];
const routeFor=(routes,process)=>routes.overrides?.[process]??routes.default;
const emptyRoutes={default:null,overrides:{}};
const sse=new Set();let revision=0,emitTimer;
const emit=()=>{if(emitTimer)return;emitTimer=setTimeout(()=>{emitTimer=null;revision++;for(const res of sse){if(!res.destroyed){if(res.writableLength>32768){res.destroy();sse.delete(res)}else res.write('id: '+revision+'\nevent: state\ndata: '+JSON.stringify({revision})+'\n\n')}}},70)};
await mkdir(dir,{recursive:true});await mkdir(join(dir,'media'),{recursive:true});await mkdir(join(dir,'exports'),{recursive:true});
const store=createStore(dir,emit),runner=createJobs({store,dir,concurrency:Math.min(4,Math.max(1,Number(process.env.WANDERER_RENDER_CONCURRENCY)||2))});
const assetPublic=a=>({...a,url:'/media/'+a.file});
function state(){const routes=store.pref('routes',emptyRoutes);return {projects:store.projects(),jobs:store.jobs(),notices:store.notices(),routes,catalogs:Object.fromEntries(providerIds.map(p=>[p,store.pref('catalog:'+p,[])])),limits:providerIds.filter(p=>store.pref('limit:'+p,null)),assets:store.assets().map(assetPublic),exports:store.exports().map(e=>({...e,url:'/exports/'+e.file})),conversations:store.listDocs('conversations').map(c=>({id:c.id,title:c.title,updated:c.updated,messageCount:c.messages.length})),stories:store.listDocs('stories'),profiles:store.listDocs('profiles'),characterTemplates:store.pref('characterTemplates',[])}}
function json(res,status,data){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data));}
async function body(req,limit=2_000_000){if((req.headers['content-type']||'').split(';')[0]!=='application/json')throw fault(415,'Expected JSON');let bytes=0,parts=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>limit)throw fault(413,'Request too large');parts.push(chunk)}try{const v=JSON.parse(Buffer.concat(parts));if(!v||typeof v!=='object'||Array.isArray(v))throw Error();return v}catch{throw fault(400,'Invalid JSON')}}
function routeGuard(route){if(!route||!providerIds.includes(route.provider)||typeof route.model!=='string'||typeof route.reasoning!=='string')throw fault(400,'Select a valid provider, model and reasoning');const models=store.pref('catalog:'+route.provider,[]);if(!models.some(m=>m.id===route.model&&m.reasoning.includes(route.reasoning)))throw fault(400,'Discover available models and select a supported route');return {provider:route.provider,model:route.model,reasoning:route.reasoning}}
function confirmedRoute(b,process){const route=routeGuard(routeFor(store.pref('routes',emptyRoutes),process));if(b.confirm!==true)throw fault(409,'Confirm the AI request first');if(store.pref('limit:'+route.provider,null)){if(!b.confirmLimit)throw fault(429,'Provider reported a limit. Explicitly confirm a new attempt.');store.setPref('limit:'+route.provider,null)}return route;}
async function serveFile(req,res,file,type){
 let info;try{info=await stat(file)}catch{throw fault(404,'File not found')};if(!info.isFile())throw fault(404,'File not found');
 const range=req.headers.range;let start=0,end=info.size-1,status=200;
 if(range){const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match){res.writeHead(416,{'Content-Range':'bytes */'+info.size});return res.end()}
  if(!match[1]&&match[2])start=Math.max(0,info.size-Number(match[2]));else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]));}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=info.size){res.writeHead(416,{'Content-Range':'bytes */'+info.size});return res.end()}status=206;
 }
 res.writeHead(status,{'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'private, max-age=60',...(status===206?{'Content-Range':'bytes '+start+'-'+end+'/'+info.size}:{})});
 if(req.method==='HEAD')return res.end();createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
}
async function upload(req,res){
 const name=limitedText(decodeURIComponent(req.headers['x-file-name']||'audio'),160);const extension=extname(name).toLowerCase();
 if(!['.wav','.mp3','.m4a','.ogg','.flac'].includes(extension))throw fault(415,'Choose WAV, MP3, M4A, OGG or FLAC');
 const limit=96*1024*1024,declared=Number(req.headers['content-length']);if(declared>limit)throw fault(413,'File exceeds 96 MB');
 const id=newId(),file=id+extension,temp=join(dir,'media',id+'.part'),dest=join(dir,'media',file);
 const job=store.createJob('upload',{name},{name:'Import audio',scope:{type:'asset',id},route:null,key:id});store.updateJob(job.id,{state:'running',stage:'Receiving file',done:0,total:declared>0?declared:null});
 let bytes=0,last=0;
 try{
  const monitor=new Transform({transform(chunk,enc,cb){bytes+=chunk.length;if(bytes>limit)return cb(fault(413,'File exceeds 96 MB'));if(Date.now()-last>150){last=Date.now();store.updateJob(job.id,{done:bytes,total:declared>0?declared:null})}cb(null,chunk)}});
  await pipeline(req,monitor,createWriteStream(temp,{flags:'wx'}));store.updateJob(job.id,{stage:'Inspecting audio',done:null,total:null});
  const {stdout}=await exec(process.env.WANDERER_FFPROBE||'ffprobe',['-v','error','-show_entries','format=duration,format_name:stream=codec_type,codec_name','-of','json',temp],{timeout:20000,maxBuffer:1000000});
  const probe=JSON.parse(stdout),duration=Number(probe.format?.duration),formats=probe.format?.format_name||'';
  if(!probe.streams.some(s=>s.codec_type==='audio')||probe.streams.some(s=>s.codec_type==='video')||!Number.isFinite(duration)||duration<=0||duration>600)throw fault(400,'Expected audio-only recording of 10 minutes or less');
  const allowed={'.wav':['wav'],'.mp3':['mp3'],'.m4a':['mov','mp4','m4a'],'.ogg':['ogg'],'.flac':['flac']};if(!allowed[extension].some(x=>formats.split(',').includes(x)))throw fault(415,'File type does not match its extension');
  // Low-rate local amplitude envelope, 20 samples per second, for basic speech mouth animation.
  let envelope=[];try{const pcm=await exec(process.env.WANDERER_FFMPEG||'ffmpeg',['-v','error','-i',temp,'-f','s16le','-ac','1','-ar','1000','-'],{encoding:'buffer',timeout:35000,maxBuffer:2_000_000});for(let i=0;i<pcm.stdout.length;i+=100){let sum=0,n=0;for(let k=i;k+1<Math.min(i+100,pcm.stdout.length);k+=2){const v=pcm.stdout.readInt16LE(k)/32768;sum+=v*v;n++}envelope.push(Math.min(1,Math.sqrt(sum/Math.max(1,n))*3))}}catch{}
  await rename(temp,dest);const asset=store.addAsset({id,file,name,duration,bytes,mime:MIME[extension],envelope,created:Date.now()});store.updateJob(job.id,{state:'completed',stage:'Audio imported',done:bytes,total:bytes,result:{assetId:id}});return json(res,201,assetPublic(asset));
 }catch(e){await rm(temp,{force:true}).catch(()=>{});await rm(dest,{force:true}).catch(()=>{});store.updateJob(job.id,{state:'failed',stage:'Audio import failed',detail:e.status?e.message:'Could not inspect audio; check FFmpeg/FFprobe.'});throw e.status?e:fault(400,'Could not inspect audio; check FFmpeg/FFprobe.')}
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
 try{
  if(!localHosts.has(req.headers.host))throw fault(403,'This studio accepts local requests only');
  if(req.headers.origin&&!approvedOrigins.has(req.headers.origin))throw fault(403,'Origin is not allowed');
  const url=new URL(req.url,'http://127.0.0.1:'+port),path=url.pathname,m=req.method;
  if(!['GET','HEAD'].includes(m)&&req.headers['x-wanderer-studio']!=='1')throw fault(403,'Missing studio request marker');
  if(path==='/api/events'&&m==='GET'){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});sse.add(res);res.write('event: state\ndata: {}\n\n');req.on('close',()=>sse.delete(res));return}
  if(path==='/api/state'&&m==='GET')return json(res,200,state());
  if(path==='/api/health'&&m==='GET')return json(res,200,{ok:true,node:process.version,platform:process.platform,renderer:'Remotion',workspace:dir});
  if(path==='/api/templates/characters'&&m==='POST'){const b=await body(req),draft=makeProject();draft.scenes[0].actors=[{...b.actor,id:'template'}];const actor=validateProject(draft).scenes[0].actors[0];const entries=store.pref('characterTemplates',[]);if(entries.length>=100)throw fault(400,'Character library is full');const item={...actor,id:newId()};store.setPref('characterTemplates',[...entries,item]);return json(res,201,item)}
  if(path.startsWith('/api/templates/characters/')&&m==='DELETE'){const id=safeId(path.split('/').at(-1));store.setPref('characterTemplates',store.pref('characterTemplates',[]).filter(a=>a.id!==id));return json(res,200,{ok:true})}
  if(path==='/api/projects'&&m==='POST'){const b=await body(req);return json(res,201,store.createProject(b.project??makeProject(b.title||'Untitled story')))}
  let match=/^\/api\/projects\/([\w-]+)(?:\/(versions|approve|render|generate|apply|restore|clone))?$/.exec(path);
  if(match){const id=safeId(match[1]),p=store.project(id),op=match[2];if(!p)throw fault(404,'Project not found');
   if(m==='GET'&&!op)return json(res,200,p);if(m==='GET'&&op==='versions')return json(res,200,store.versions(id));
   if(m==='DELETE'&&!op){if(store.jobs().some(j=>j.scope?.id===id&&['running','queued','paused'].includes(j.state)))throw fault(409,'Cancel active project jobs first');store.deleteProject(id);return json(res,200,{ok:true})}
   if(m==='PUT'&&!op){const b=await body(req);return json(res,200,store.updateProject(id,b.revision,b.project))}
   if(m==='POST'){
    const b=await body(req);if(op==='clone')return json(res,201,store.createProject({...p,title:p.title+' (copy)'}));
    if(op==='approve'){if(b.scope!=='creative'){const s=p.scenes.find(x=>x.id===b.scope);if(!s)throw fault(404,'Scene missing');const ready=readiness({...p,scenes:[s]},store.assets());if(ready.blockers.length)throw fault(400,ready.blockers.join('; '));}return json(res,200,store.approve(id,b.revision,b.scope))}
    if(op==='restore'){const old=store.versions(id).find(v=>v.revision===b.version);if(!old)throw fault(404,'Version missing');return json(res,200,store.updateProject(id,b.revision,old.data))}
    if(op==='render'){
     if(b.revision!==p.revision)throw fault(409,'Save current edits before rendering');
     const project=validateProject(b.sceneId?{...p,scenes:p.scenes.filter(s=>s.id===b.sceneId)}:p),assets=store.assets();
     const ready=readiness(project,assets);if(ready.blockers.length)throw fault(400,ready.blockers.join('; '));if(!b.draft&&(!p.approved||project.scenes.some(s=>!s.approved)))throw fault(409,'Approve the creative plan and scenes, or explicitly render a draft');
     const ids=new Set(project.scenes.flatMap(s=>[s.music?.assetId,...s.cues.map(c=>c.assetId)]).filter(Boolean));const media=assets.filter(a=>ids.has(a.id));const payload={project,projectId:id,revision:p.revision,media,draft:!!b.draft};return json(res,202,runner.submit('render',payload,{name:b.draft?'Render draft':'Render video',scope:{type:'project',id},key:hash(payload),route:null}));
    }
    if(op==='generate'){const process=processes.includes(b.process)?b.process:'creative-plan';if(['discovery','story-dna'].includes(process))throw fault(400,'Choose a creative process');const route=confirmedRoute(b,process);const sceneScoped=['scene-direction','character-design','environment-design','motion-direction','audio-direction','review'].includes(process);const scene=sceneScoped?p.scenes.find(s=>s.id===b.sceneId):null;if(sceneScoped&&!scene)throw fault(400,'Choose a scene for this process');const payload={project:p,projectId:id,revision:p.revision,sceneId:scene?.id??null,prompt:creativePrompt(scene?{...p,scenes:[scene]}:p,process,limitedText(b.instruction,4000)+(scene?' Return exactly one scene. Preserve its actor and cue IDs.':''))};return json(res,202,runner.submit(process,payload,{name:'Generate '+process.replaceAll('-',' '),scope:{type:'project',id},key:hash([payload,route]),route}));}
    if(op==='apply'){const j=store.job(safeId(b.jobId));if(j?.state!=='completed'||j.result?.projectId!==id||j.result.revision!==p.revision||!j.result.candidate)throw fault(409,'Candidate is missing or outdated');return json(res,200,store.updateProject(id,p.revision,j.result.candidate))}
   }
  }
  if(path==='/api/settings/routes'&&m==='PUT'){const b=await body(req),out={default:b.default?routeGuard(b.default):null,overrides:{}};for(const [k,v] of Object.entries(b.overrides||{})){if(!processes.includes(k))throw fault(400,'Unknown process');if(v)out.overrides[k]=routeGuard(v)}return json(res,200,store.setPref('routes',out));}
  if(path==='/api/providers/catalog'&&m==='POST'){const b=await body(req);if(!providerIds.includes(b.provider))throw fault(400,'Unsupported provider');return json(res,202,runner.submit('catalog',{provider:b.provider},{name:'Check '+b.provider,scope:{type:'settings'},key:'catalog:'+b.provider,route:null}));}
  if(path==='/api/assets/audio'&&m==='POST')return await upload(req,res);
  match=/^\/api\/jobs\/([\w-]+)\/(cancel|retry|pause|resume)$/.exec(path);
  if(match&&m==='POST'){const b=await body(req);const id=safeId(match[1]),op=match[2];if(op==='retry'&&store.job(id)?.process==='upload')throw fault(409,'Select the original file again');return json(res,200,op==='cancel'?runner.cancel(id):op==='retry'?runner.retry(id,b.confirm===true):runner.pause(id,op==='resume'))}
  if(path==='/api/notifications/read'&&m==='POST'){const b=await body(req);store.readNotice(b.id?safeId(b.id):null);return json(res,200,{ok:true})}
  if(path==='/api/discovery/conversations'&&m==='POST'){const b=await body(req),c=newConversation(b.title);return json(res,201,store.putDoc('conversations',c.id,c))}
  match=/^\/api\/discovery\/conversations\/([\w-]+)(?:\/(message|import|prompt|rename))?$/.exec(path);
  if(match){const id=safeId(match[1]),op=match[2],c=store.getDoc('conversations',id);if(!c)throw fault(404,'Conversation not found');
   if(m==='GET'&&!op)return json(res,200,c);
   if(m==='DELETE'&&!op){if(store.jobs().some(j=>j.scope?.id===id&&['queued','running','paused'].includes(j.state)))throw fault(409,'Cancel the reply first');store.deleteDoc('conversations',id);return json(res,200,{ok:true})}
   if(m==='POST'){const b=await body(req);
    if(op==='rename')return json(res,200,store.putDoc('conversations',id,{...c,title:limitedText(b.title,100)||c.title}));
    if(op==='prompt')return json(res,200,{prompt:discoveryPrompt(b.message?addMessage(c,'user',b.message):c,b.mode,b.preferences)});
    if(op==='import'){const r=parseReply(b.raw);if(b.preview)return json(res,200,r);return json(res,200,store.putDoc('conversations',id,addReply(c,r,'import')))}
    if(op==='message'){const message=limitedText(b.message,4000);if(!message)throw fault(400,'Enter a message');if(store.jobs().some(j=>j.process==='discovery'&&['queued','running','paused'].includes(j.state)))throw fault(409,'A Discovery reply is already running');
     const route=b.manual?null:confirmedRoute(b,'discovery'),mode=b.mode==='research'?'research':b.mode==='surprise'?'surprise':'brainstorm';
     if(mode==='research'&&route&&route.provider!=='Claude Code')throw fault(400,'Research requires Claude Code with supported WebSearch, or use Copy Prompt and import unchecked sources.');
     const updated=addMessage(c,'user',message);if(c.messages.length===0)updated.title=message.slice(0,80);store.putDoc('conversations',id,updated);
     if(b.manual)return json(res,200,updated);
     const preferences={...b.preferences,profiles:store.listDocs('profiles').filter(p=>Array.isArray(b.preferences?.profiles)&&b.preferences.profiles.includes(p.id)).map(p=>({name:p.name,summary:p.summary})).slice(0,3)};
     const payload={conversationId:id,messageId:updated.messages.at(-1).id,mode,prompt:discoveryPrompt(updated,mode,preferences)};return json(res,202,runner.submit('discovery',payload,{name:'Story discovery',scope:{type:'conversation',id},route,key:hash([payload,route])}));
    }
   }
  }
  if(path==='/api/discovery/stories'&&m==='POST'){const b=await body(req);const c=store.getDoc('conversations',safeId(b.conversationId)),card=c?.cards.find(x=>x.id===b.cardId);if(!card)throw fault(404,'Story card missing');const existing=store.listDocs('stories').find(s=>s.card.id===card.id);return json(res,201,existing||store.putDoc('stories',newId(),{card,conversationId:c.id,created:Date.now()}));}
  match=/^\/api\/discovery\/(stories|profiles)\/([\w-]+)$/.exec(path);
  if(match){const type=match[1],id=safeId(match[2]),doc=store.getDoc(type,id);if(!doc)throw fault(404,'Item not found');
   if(m==='DELETE'){store.deleteDoc(type,id);return json(res,200,{ok:true})}
   if(m==='PUT'){const b=await body(req);if(type==='profiles'){const summary=limitedText(b.summary,12000),name=limitedText(b.name,100);if(!summary||!name)throw fault(400,'Name and summary are required');return json(res,200,store.putDoc(type,id,{...doc,name,summary,version:(doc.version||1)+1,history:[...(doc.history||[]),{summary:doc.summary,name:doc.name,version:doc.version}].slice(-25)}))}const card={...doc.card,title:limitedText(b.title,150),premise:limitedText(b.premise,6000)};if(!card.title||!card.premise)throw fault(400,'Title and premise are required');return json(res,200,store.putDoc(type,id,{...doc,card}));}
  }
  if(path==='/api/discovery/profiles'&&m==='POST'){const b=await body(req),name=limitedText(b.name,100),summary=limitedText(b.summary,12000);if(!name||!summary)throw fault(400,'Name and summary required');return json(res,201,store.putDoc('profiles',newId(),{name,summary,version:1,history:[]}))}
  if(path.startsWith('/api/'))throw fault(404,'API route not found');
  if(!['GET','HEAD'].includes(m))throw fault(405,'Method not allowed');
  const file=basename(path);
  if(/^\/media\/[\w-]+\.(?:mp3|wav|m4a|ogg|flac)$/.test(path)){if(!store.assets().some(a=>a.file===file))throw fault(404,'Asset not found');return await serveFile(req,res,join(dir,'media',file),MIME[extname(file)]);}
  if(/^\/exports\/[\w-]+\.mp4$/.test(path)){if(!store.exports().some(a=>a.file===file))throw fault(404,'Export not found');return await serveFile(req,res,join(dir,'exports',file),'video/mp4');}
  if(path==='/stick/cover.jpg')return await serveFile(req,res,join(root,'public/stick/cover.jpg'),'image/jpeg');
  if(path==='/stick/sound.mp3')return await serveFile(req,res,join(root,'public/stick/sound.mp3'),'audio/mpeg');
  if(path==='/'||path==='/index.html')return await serveFile(req,res,join(root,'dist/index.html'),MIME['.html']);
  if(/^\/(?:app\.js|app\.css|app\.js\.map|app\.css\.map)$/.test(path))return await serveFile(req,res,join(root,'dist',file),MIME[extname(file)]);
  throw fault(404,'Page not found');
 }catch(e){if(res.headersSent)return res.end();json(res,e.status||500,{error:e.status?e.message:'Unexpected local error: '+String(e.message||e).slice(0,200)})}
});
const heartbeat=setInterval(()=>{for(const res of sse){if(!res.destroyed)res.write(': heartbeat\n\n');}},15000);heartbeat.unref();
server.listen(port,'127.0.0.1',()=>console.log('Wanderer Studio: http://127.0.0.1:'+port+' · '+dir));
function stop(){runner.stop();for(const res of sse)res.end();server.close(()=>{store.close();process.exit(0)});setTimeout(()=>process.exit(0),5000).unref()}
process.once('SIGINT',stop);process.once('SIGTERM',stop);
