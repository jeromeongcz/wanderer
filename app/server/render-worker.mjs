import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia} from '@remotion/renderer';
import {mkdir,cp,copyFile,rm,mkdtemp,rename,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile),root=fileURLToPath(new URL('../../',import.meta.url));
let work;
const send=m=>process.send?.(m);
async function run({project,media,output,concurrency=2,gl='swangle'}){
 work=await mkdtemp(join(tmpdir(),'wanderer-render-'));
 const publicDir=join(work,'public');await mkdir(publicDir);await cp(join(root,'public','stick'),join(publicDir,'stick'),{recursive:true});
 const mediaUrls={};for(const a of media){await mkdir(join(publicDir,'media'),{recursive:true});await copyFile(a.path,join(publicDir,'media',a.file));mediaUrls[a.id]='media/'+a.file;}
 // Static paths in the composition are resolved against its bundle.
 const inputProps={project,mediaUrls,silent:false,render:true};
 send({stage:'Bundling composition'});
 const serveUrl=await bundle({entryPoint:join(root,'remotion/index.jsx'),publicDir,onProgress:p=>send({stage:'Bundling composition',done:p,total:100})});
 send({stage:'Preparing render',done:null,total:null});
 const chromiumOptions={gl};
 const browserExecutable=process.env.WANDERER_CHROME_PATH||undefined;
 const composition=await selectComposition({serveUrl,id:'Wanderer',inputProps,chromiumOptions,browserExecutable});
 const temp=output+'.partial.mp4';
 send({stage:'Rendering frames',done:0,total:composition.durationInFrames});
 await renderMedia({composition,serveUrl,codec:'h264',outputLocation:temp,inputProps,chromiumOptions,browserExecutable,concurrency,crf:21,
  onProgress:({renderedFrames,encodedFrames,stitchStage})=>send({stage:stitchStage==='muxing'?'Encoding and muxing':'Rendering frames',done:renderedFrames,total:composition.durationInFrames})});
 send({stage:'Validating video',done:null,total:null});
 const {stdout}=await exec(process.env.WANDERER_FFPROBE||'ffprobe',['-v','error','-show_entries','format=duration:stream=codec_name,width,height,nb_frames','-of','json',temp],{timeout:30000});
 const probe=JSON.parse(stdout),v=probe.streams.find(s=>s.codec_name==='h264');if(!v||v.width!==composition.width||v.height!==composition.height)throw Error('Output does not match composition');
 const duration=Number(probe.format.duration);if(Math.abs(duration-composition.durationInFrames/composition.fps)>.15)throw Error('Output duration mismatch');
 await rename(temp,output);
 send({result:{duration,width:v.width,height:v.height,fps:composition.fps,frames:composition.durationInFrames,bytes:(await stat(output)).size,codec:v.codec_name,audio:probe.streams.some(s=>s.codec_name==='aac')}});
}
process.once('message',m=>run(m).catch(e=>{send({error:String(e?.message||e).slice(0,800)});process.exitCode=1;}).finally(async()=>{if(work)await rm(work,{recursive:true,force:true}).catch(()=>{});process.disconnect?.()}));
