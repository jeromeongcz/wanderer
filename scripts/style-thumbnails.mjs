// Recreate the bundled original artwork thumbnails from the landscape MP4 comparison.
// First: STYLE_RENDER_FORMAT=16:9 STYLE_RENDER_OUTPUT=<directory> node tests/art-style-render.mjs
// Then:  node scripts/style-thumbnails.mjs <directory>
import {execFileSync} from 'node:child_process';
import {mkdtemp,rm,rename,stat} from 'node:fs/promises';
import {join,resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {artStyles} from '../app/shared/art-styles.mjs';
const source=process.argv[2];
if(!source)throw Error('Provide a directory containing all six landscape comparison MP4s.');
const target=fileURLToPath(new URL('../public/stick/',import.meta.url));
const pending=await mkdtemp(join(target,'.art-thumbnails-'));
try{
 for(const style of artStyles){
  const file=join(resolve(source),style.id+'.mp4'),name=basename(style.thumbnail);
  const probe=JSON.parse(execFileSync(process.env.WANDERER_FFPROBE||'ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json',file],{encoding:'utf8',timeout:30000}));
  if(probe.streams?.[0]?.width!==1280||probe.streams?.[0]?.height!==720)throw Error('Expected a 1280×720 comparison render for '+style.id);
  const output=join(pending,name);
  execFileSync(process.env.WANDERER_FFMPEG||'ffmpeg',['-v','error','-ss','0.9','-i',file,'-vf','crop=1080:720:100:0,scale=450:300','-frames:v','1','-q:v','2','-y',output],{timeout:30000});
  if((await stat(output)).size<1000)throw Error('Missing thumbnail picture: '+style.id);
 }
 // Don't replace any artwork until every thumbnail has been successfully generated.
 for(const style of artStyles){const name=basename(style.thumbnail);await rename(join(pending,name),join(target,name));}
 console.log('Generated all six original renderer thumbnails.');
}finally{await rm(pending,{recursive:true,force:true})}
