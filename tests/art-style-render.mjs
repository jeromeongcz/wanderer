// Optional Linux/macOS/Windows integration smoke with compatible Chromium + FFmpeg.
// Set WANDERER_CHROME_PATH and STYLE_RENDER_OUTPUT (optional) to retain the six MP4s.
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {makeProject,blankScene,makeActor,environments,validateProject} from '../app/shared/domain.mjs';
import {artStyleIds} from '../app/shared/art-styles.mjs';
const selected=process.env.STYLE_RENDER_IDS?process.env.STYLE_RENDER_IDS.split(','):artStyleIds;
assert.ok(selected.length&&selected.every(id=>artStyleIds.includes(id))&&new Set(selected).size===selected.length,'Invalid STYLE_RENDER_IDS');
const wait=ms=>new Promise(r=>setTimeout(r,ms)),dir=await mkdtemp(join(tmpdir(),'wanderer-art-style-')),port=Number(process.env.STYLE_SMOKE_PORT||4335),base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['app/server/index.mjs'],{env:{...process.env,WANDERER_STUDIO_PORT:String(port),WANDERER_STUDIO_DATA:dir},stdio:['ignore','ignore','inherit']});
async function api(path,data,method=data===undefined?'GET':'POST'){const r=await fetch(base+'/api'+path,{method,headers:{'x-wanderer-studio':'1',...(data===undefined?{}:{'content-type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});const json=await r.json();if(!r.ok)throw Error(r.status+' '+JSON.stringify(json));return json}
try{
 for(let i=0;;i++){try{await api('/health');break}catch(e){if(i===100)throw e;await wait(100)}}
 const format=process.env.STYLE_RENDER_FORMAT||'9:16';
 const baseProject=validateProject({...makeProject('Artwork style comparison'),format,fps:30,scenes:environments.map((environment,index)=>({...blankScene('style-'+index,environment,2),environment,effect:index===0?'rain':'none',actors:[makeActor('lino','Lino',-2.4,false,'#e9a83e'),makeActor('rene','Rene',1.85,true,'#c97a71')],actions:[{id:'move',subject:'lino',kind:index===1?'run':'walk',start:.1,duration:1.65,targetX:index===1?.1:-.65,direction:'right',intensity:1},{id:'wave',subject:'rene',kind:'wave',start:.2,duration:1.4,direction:'right',intensity:.8},{id:'blink',subject:'rene',kind:'blink',start:.65,duration:.24,direction:'right',intensity:1},{id:'talk',subject:'rene',kind:'talk',start:1.05,duration:.75,direction:'right',intensity:1}],music:{assetId:'builtin',volume:.25}}))});
 const project=await api('/projects',{project:baseProject});
 const outputs=[];let p=project;
 for(const artStyle of selected){
  p=await api('/projects/'+p.id,{project:{...p,artStyle},revision:p.revision},'PUT');
  p=await api('/projects/'+p.id+'/approve',{scope:'creative',revision:p.revision});for(const scene of p.scenes)p=await api('/projects/'+p.id+'/approve',{scope:scene.id,revision:p.revision});
  const j=await api('/projects/'+p.id+'/render',{revision:p.revision,draft:false});console.log('Render',artStyle,j.id);
  let last='';
  for(let i=0;i<240;i++){const job=await api('/jobs/'+j.id);const status=job.stage+' '+(job.done??'')+'/'+(job.total??'');if(status!==last&&i%5===0){console.log(status);last=status}
   if(job.state==='completed'){assert.equal(job.result.artStyle,artStyle);assert.equal(job.result.frames,240);assert.equal(job.result.width,format==='16:9'?1280:720);assert.equal(job.result.height,format==='9:16'?1280:720);assert.equal(job.result.fps,30);assert.equal(job.result.audio,true);
    const f=await fetch(base+'/exports/'+job.result.file);assert.ok(f.ok);const file=join(process.env.STYLE_RENDER_OUTPUT?resolve(process.env.STYLE_RENDER_OUTPUT):dir,artStyle+'.mp4');await mkdir(dirname(file),{recursive:true});await writeFile(file,Buffer.from(await f.arrayBuffer()));outputs.push(file);console.log('Verified',job.result.artStyle,job.result.frames,'frames',file);break}
   if(['failed','interrupted','cancelled'].includes(job.state))throw Error(JSON.stringify(job));if(i===239)throw Error('Render timeout');await wait(1000)
  }
 }
 // Verify actual decoded picture bytes differ, not merely metadata.
 const readFrame=file=>execFileSync(process.env.WANDERER_FFMPEG||'ffmpeg',['-v','error','-ss','0.9','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-vf','scale=80:142','-'],{maxBuffer:1_000_000});for(let i=0;i<outputs.length;i++)for(let j=i+1;j<outputs.length;j++)assert.notDeepEqual(readFrame(outputs[i]),readFrame(outputs[j]));
 const nextFrame=file=>execFileSync(process.env.WANDERER_FFMPEG||'ffmpeg',['-v','error','-ss','1.15','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-vf','scale=80:142','-'],{maxBuffer:1_000_000});for(const file of outputs)assert.notDeepEqual(nextFrame(file),readFrame(file));
 console.log('Artwork render smoke: '+selected.length+' requested styles, all four environments, approved revisions, decoded frames and output metadata passed.');
}finally{server.kill('SIGTERM');await new Promise(r=>server.once('exit',r));await rm(dir,{recursive:true,force:true})}
