import {spawn} from 'node:child_process';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {sampleProject} from '../app/shared/domain.mjs';
const dir=await mkdtemp(join(tmpdir(),'wanderer-smoke-')),port=Number(process.env.SMOKE_PORT||4320);
const child=spawn(process.execPath,['app/server/index.mjs'],{env:{...process.env,WANDERER_STUDIO_PORT:String(port),WANDERER_STUDIO_DATA:dir},stdio:['ignore','pipe','inherit']});
const base='http://127.0.0.1:'+port;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function api(path,body,method=body===undefined?'GET':'POST'){const result=await fetch(base+'/api'+path,{method,headers:{'x-wanderer-studio':'1',...(body!==undefined?{'content-type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});const data=await result.json();if(!result.ok)throw Error(result.status+': '+data.error);return data;}
try{
 for(let i=0;i<60;i++){try{await api('/health');break}catch{if(i===59)throw Error('Server did not start');await delay(100)}}
 const state=await api('/state');assert.equal(state.projects.length,1);assert.equal(state.projects[0].title,'Coming home');
 await assert.rejects(api('/projects/plan',{project:{title:'Test plan',premise:'A child walks home.',language:'English',artStyle:'bold-line'},mode:'development',targetDuration:9,confirm:true}),/400/);
 assert.equal((await api('/state')).projects.length,1);
 const template=await api('/templates/characters',{actor:state.projects[0].scenes[0].actors[0]});assert.equal((await api('/state')).characterTemplates[0].id,template.id);await api('/templates/characters/'+template.id,undefined,'DELETE');assert.equal((await api('/state')).characterTemplates.length,0);
 let p=await api('/projects',{project:sampleProject()});p.title='Test story';p=await api('/projects/'+p.id,{project:p,revision:p.revision},'PUT');assert.equal(p.revision,2);
 await assert.rejects(api('/projects/'+p.id,{project:p,revision:1},'PUT'),/409/);
 await assert.rejects(api('/projects/'+p.id+'/approve',{revision:p.revision,scope:'storyboard'}),/409/);
 await assert.rejects(api('/projects/'+p.id+'/generate-scene',{revision:p.revision,sceneId:p.scenes[0].id}),/409/);
 p=await api('/projects/'+p.id+'/approve',{revision:p.revision,scope:'creative'});assert.equal(p.approved,true);
 p=await api('/projects/'+p.id+'/approve',{revision:p.revision,scope:'storyboard'});assert.equal(p.storyboard.scenes[0].id,p.scenes[0].id);
 await assert.rejects(api('/projects/'+p.id+'/generate-scene',{revision:p.revision,sceneId:p.scenes[0].id}),/400/);
 p=await api('/projects/'+p.id+'/approve',{revision:p.revision,scope:p.scenes[0].id});assert.equal(p.scenes[0].approved,true);
 const c=await api('/discovery/conversations',{title:'Test conversation'});await api('/discovery/conversations/'+c.id+'/message',{message:'A story about rain',manual:true});
 const raw=JSON.stringify({reply:'A premise.',cards:[{title:'Rain',premise:'A boy comes home.',type:'Fiction',genre:'Drama'}]});
 const checked=await api('/discovery/conversations/'+c.id+'/import',{preview:true,raw});assert.equal(checked.cards.length,1);
 const imported=await api('/discovery/conversations/'+c.id+'/import',{raw});assert.equal(imported.cards.length,1);
 await api('/discovery/stories',{conversationId:c.id,cardId:imported.cards[0].id});
 await api('/discovery/conversations/'+c.id,undefined,'DELETE');assert.equal((await api('/state')).stories.length,1);
 const profile=await api('/discovery/profiles',{name:'Structure',summary:'Quiet hook, emotional reveal'});
 const updated=await api('/discovery/profiles/'+profile.id,{name:'Structure',summary:'Quiet hook, bittersweet reveal',docRevision:profile.docRevision},'PUT');assert.equal(updated.version,2);assert.equal(updated.history.length,1);
 await assert.rejects(api('/settings/routes',{default:{provider:'Codex',model:'unverified',reasoning:'default'}},'PUT'),/400/);
 const audio=await readFile('public/stick/sound.mp3');let r=await fetch(base+'/api/assets/audio',{method:'POST',headers:{'x-wanderer-studio':'1','x-file-name':'test.mp3','content-type':'application/octet-stream'},body:audio});
 const asset=await r.json();assert.equal(r.status,201,JSON.stringify(asset));assert.ok(asset.duration>8);assert.ok(asset.envelope.length>0);
 const ns=await api('/state');assert.ok(ns.jobs.some(j=>j.process==='upload'&&j.state==='completed'));assert.ok(ns.notices.some(n=>n.state==='completed'));
 await api('/notifications/read',{});assert.equal((await api('/state')).notices.filter(n=>!n.seen).length,0);
 r=await fetch(base+'/api/projects',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});assert.equal(r.status,403);
 r=await fetch(base+'/media/'+asset.file,{headers:{range:'bytes=0-15'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,16);
 console.log('API smoke: create/save/conflict/approve, discovery import+saved independence, DNA version, provider fail-closed, upload+notification+range, origin marker all passed.');
 if(process.env.SMOKE_RENDER==='1'){
  const j=await api('/projects/'+p.id+'/render',{revision:p.revision,draft:false});console.log('Render job',j.id);
  for(let i=0;i<180;i++){await delay(1000);const current=(await api('/state')).jobs.find(x=>x.id===j.id);if(i%8===0)console.log(current.state,current.stage,current.done,current.total);if(current.state==='completed'){const r=current.result;await writeFile(process.env.SMOKE_OUTPUT||'/mnt/data/Wanderer-Queue-Render.mp4',await readFile(join(dir,'exports',r.file)));console.log('Queue render passed',r);break}if(['failed','cancelled','interrupted'].includes(current.state))throw Error('Render job failed '+JSON.stringify(current));if(i===179)throw Error('Render job timed out');}
 }
 if(process.env.SMOKE_SCREENSHOT){const {execFile}=await import('node:child_process');const {promisify}=await import('node:util');const exec=promisify(execFile);await exec(process.env.SMOKE_CHROME,['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1440,900','--virtual-time-budget=4000','--screenshot='+process.env.SMOKE_SCREENSHOT,base],{timeout:30000});console.log('Screenshot captured');}
}finally{child.kill('SIGTERM');await new Promise(r=>child.once('exit',r));await rm(dir,{recursive:true,force:true})}
