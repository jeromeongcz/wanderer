import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,makeCancelSignal} from '@remotion/renderer';
import {mkdir,cp,copyFile,rm,mkdtemp,rename,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {verifyRenderedVideo} from './render-validation.mjs';
const exec=promisify(execFile),root=fileURLToPath(new URL('../../',import.meta.url));
let work,output,started=false,cancelled=false,controller=new AbortController();
const {cancelSignal,cancel}=makeCancelSignal();
const send=m=>{if(process.connected)process.send?.(m,()=>{})};
function stop(){if(cancelled)return;cancelled=true;controller.abort();cancel()}
const check=()=>{if(cancelled)throw Error('Render cancelled')};
process.on('SIGTERM',stop);process.on('SIGINT',stop);process.on('disconnect',stop);
async function run({project,media,output:dest,workDir,concurrency=2,gl='swangle'}){
 output=dest;work=workDir||await mkdtemp(join(tmpdir(),'wanderer-render-'));
 await mkdir(work,{recursive:true});check();
 const publicDir=join(work,'public');await mkdir(publicDir);await cp(join(root,'public','stick'),join(publicDir,'stick'),{recursive:true});
 const mediaUrls={};for(const a of media){check();await mkdir(join(publicDir,'media'),{recursive:true});await copyFile(a.path,join(publicDir,'media',a.file));mediaUrls[a.id]='media/'+a.file;}
 const inputProps={project,mediaUrls,silent:false,render:true};
 send({stage:'Bundling composition'});
 const serveUrl=await bundle({entryPoint:join(root,'remotion/index.jsx'),publicDir,outDir:join(work,'bundle'),onProgress:p=>{if(!cancelled)send({stage:'Bundling composition',done:p,total:100})}});check();
 send({stage:'Preparing render',done:null,total:null});
 const chromiumOptions={gl},browserExecutable=process.env.WANDERER_CHROME_PATH||undefined;
 const composition=await selectComposition({serveUrl,id:'Wanderer',inputProps,chromiumOptions,browserExecutable,cancelSignal});check();
 const temp=output+'.partial.mp4';
 send({stage:'Rendering frames',done:0,total:composition.durationInFrames});
 await renderMedia({composition,serveUrl,codec:'h264',outputLocation:temp,inputProps,chromiumOptions,browserExecutable,concurrency,crf:21,cancelSignal,
  onProgress:({renderedFrames,stitchStage})=>{if(!cancelled)send({stage:stitchStage==='muxing'?'Encoding and muxing':'Rendering frames',done:renderedFrames,total:composition.durationInFrames})}});check();
 send({stage:'Validating video',done:null,total:null});
 const {stdout}=await exec(process.env.WANDERER_FFPROBE||'ffprobe',['-v','error','-protocol_whitelist','file,pipe','-f','mov','-count_frames','-show_entries','format=duration:stream=codec_type,codec_name,width,height,nb_frames,nb_read_frames,avg_frame_rate','-of','json',temp],{timeout:120000,signal:controller.signal,maxBuffer:1_000_000});
 const expectedAudio=project.scenes.some(s=>s.music||s.cues.some(c=>c.assetId));
 const measured=verifyRenderedVideo(JSON.parse(stdout),composition,expectedAudio);check();
 await rename(temp,output);check();send({result:{...measured,bytes:(await stat(output)).size}});
}
process.on('message',m=>{
 if(m?.cancel){stop();return}if(started)return;started=true;
 void run(m).catch(async e=>{send({error:String(e?.message||e).slice(0,800)});process.exitCode=1;if(output){await rm(output+'.partial.mp4',{force:true}).catch(()=>{});await rm(output,{force:true}).catch(()=>{})}}).finally(async()=>{if(work)await rm(work,{recursive:true,force:true}).catch(()=>{});if(process.connected)process.disconnect?.()});
});
