import React,{useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill,Sequence,Audio,useCurrentFrame,useVideoConfig,staticFile} from 'remotion';
import {StickPerson,Village,Rect,Oval,Poly,Tree,House,Capsule} from '../engine/art.jsx';
import * as Bold from '../engine/bold-art.jsx';
import {variantStyleIds} from '../engine/art-treatment.mjs';
import {VariantEnvironment,VariantPerson,PaperGrain} from '../engine/art-variant.jsx';
import {artStyleOf} from '../app/shared/art-styles.mjs';
import {actorPose,ease,mix} from '../engine/motion.mjs';
import {cameraPose} from '../engine/camera.mjs';
import {Props} from '../engine/models.jsx';
import {GeneratedPerson,PlainStage} from '../engine/person.jsx';
import {ArtworkTreatmentContext} from '../engine/art.jsx';
import {artTreatment} from '../engine/art-treatment.mjs';
import {sceneAt,frameRange} from '../app/shared/domain.mjs';

function Room(){
 return <><color attach="background" args={['#d6c5a8']}/><Rect x={0} y={5} w={40} h={12} c="#d6c5a8" z={-2}/><Rect x={0} y={-.58} w={40} h={1.7} c="#9c836a" z={-1}/><Rect x={0} y={-2} w={40} h={2.4} c="#9a8065" z={-1}/><Rect x={0} y={.33} w={40} h={.13} c="#8d735c" z={-.95}/><Rect x={-2.65} y={3.2} w={2.1} h={2} c="#726359" z={-.7}/><Rect x={-2.65} y={3.2} w={1.92} h={1.82} c="#a7bec0" z={-.68}/><Rect x={-2.65} y={3.2} w={.07} h={1.82} c="#726359" z={-.66}/><Rect x={-2.65} y={3.2} w={1.92} h={.07} c="#726359" z={-.66}/><Rect x={2.55} y={1.65} w={1.4} h={2.51} c="#8b7159" z={-.6}/><Oval x={2.06} y={1.5} rx={.06} c="#d3b777" z={-.56}/><Rect x={-4.5} y={1.1} w={1.25} h={.12} c="#6f5a4a" z={-.2}/><Rect x={-4.95} y={.55} w={.12} h={1.1} c="#6f5a4a" z={-.2}/><Rect x={-4.05} y={.55} w={.12} h={1.1} c="#6f5a4a" z={-.2}/></>;
}
function Forest(){return <><color attach="background" args={['#b5cbc0']}/><Rect x={0} y={4.5} w={40} h={12} c="#adc6ba" z={-2}/><Poly points={[[-20,0],[-20,4],[-13,6],[-6,4.5],[0,6],[6,4.5],[14,6],[20,4],[20,0]]} c="#8aa99c" z={-1.9}/>{[-9,-6,-3,1,4,7,10].map((x,i)=><Tree key={i} x={x} y={.58} scale={1+(i%3)*.25} z={-.9+i*.015}/>)}<Rect x={0} y={-.24} w={40} h={1.5} c="#a49b80" z={-.5}/><Rect x={0} y={-2.5} w={40} h={3} c="#7b9881" z={-.5}/></>}
function School(){return <><color attach="background" args={['#b6c8c9']}/><Rect x={0} y={6} w={40} h={12} c="#b6c8c9" z={-2}/><House x={-3.2} w={6} c="#c1af84" roof="#7e8879"/><House x={3.25} w={6} c="#c1af84" roof="#7e8879"/><Tree x={6.8} y={.5}/><Rect x={0} y={-.2} w={40} h={1.5} c="#9c9c8e" z={-.4}/><Rect x={0} y={-2.3} w={40} h={3} c="#89a295" z={-.4}/></>}
function Camera({scene,poses,t}){const {camera}=useThree(),{width,height}=useVideoConfig();useLayoutEffect(()=>{
 const {x,y,zoom}=cameraPose(scene,t,width,height);
 camera.position.set(x,y,12);camera.lookAt(x,y,0);camera.zoom=zoom;camera.updateProjectionMatrix();
 },[camera,scene,poses,t,width,height]);return null}
function Stage({scene,t,style,models,characters}){const bold=style==='bold-line',variant=variantStyleIds.includes(style);const poses=scene.actors.map(a=>actorPose(a,scene,t)),Person=bold?Bold.StickPerson:StickPerson,settings=bold?{room:Bold.Room,forest:Bold.Forest,school:Bold.School,village:Bold.Village,stage:PlainStage}:{room:Room,forest:Forest,school:School,village:Village,stage:PlainStage},Environment=settings[scene.environment]||settings.village;return <>{variant&&scene.environment!=='stage'?<VariantEnvironment style={style} scene={scene}/>:<Environment effect={scene.effect}/>}<Camera scene={scene} poses={poses} t={t}/><ArtworkTreatmentContext.Provider value={artTreatment(style,'environment')}><Props models={models} props={scene.props}/></ArtworkTreatmentContext.Provider>{poses.map((p,i)=>{const design=characters?.find(c=>c.id===p.actor.id);return design?<ArtworkTreatmentContext.Provider key={p.actor.id} value={artTreatment(style,'actor')}><GeneratedPerson poseState={p} design={design} z={.8+i*.01}/></ArtworkTreatmentContext.Provider>:null})}{poses.map((p,i)=>characters?.some(c=>c.id===p.actor.id)?null:variant?<VariantPerson key={p.actor.id} style={style} poseState={p} z={.7+i*.04}/>:<Person key={p.actor.id} poseState={p} z={.7+i*.04}/>)}</>}
const drops=Array.from({length:65},(_,i)=>({x:(i*73.83)%100,y:(i*41.73)%100,len:20+(i*19)%45,op:.12+(i%4)*.045}));
function Weather({kind,t,bold,mono=false}){
 if(kind==='none')return null;
 if(kind==='rain')return <AbsoluteFill style={{pointerEvents:'none'}}>{drops.map((r,i)=><div key={i} style={{position:'absolute',left:((r.x+t*3.6)%102)-1+'%',top:((r.y+t*(33+i%3*4.2))%105)-4+'%',width:bold?2.1:1.4,height:bold?r.len*1.35:r.len,background:mono?'linear-gradient(180deg,transparent,#f4f4f4)':'linear-gradient(180deg,transparent,#eff9fa)',opacity:bold?r.op*1.8:r.op,transform:'rotate(13deg)'}}/>)}</AbsoluteFill>;
 if(kind==='fog'||kind==='smoke')return <AbsoluteFill style={{pointerEvents:'none'}}>{drops.slice(0,8).map((r,i)=><div key={i} style={{position:'absolute',left:((r.x+t*(kind==='smoke'?4:7))%125)-15+'%',top:(kind==='smoke'?70-((r.y+t*10)%55):55+r.y*.3)+'%',width:'43%',height:'12%',borderRadius:'50%',background:mono?'#d9d9d9':'#d5dcd8',filter:'blur(27px)',opacity:.12}}/>)}</AbsoluteFill>;
 if(kind==='flicker')return <AbsoluteFill style={{pointerEvents:'none',background:'#dca360',opacity:.04+.025*Math.sin(t*7)}}/>;
 return <AbsoluteFill style={{pointerEvents:'none'}}>{drops.slice(0,18).map((r,i)=><div key={i} style={{position:'absolute',left:((r.x+t*9)%110)-5+'%',top:(kind==='water'?77+(r.y%23):r.y)+'%',width:kind==='water'?r.len*1.4:r.len*.7,height:kind==='water'?2:4,borderRadius:9,opacity:.12,background:mono?'#d6d6d6':kind==='water'?'#d0e4e3':'#e2ddad',transform:'rotate('+Math.sin(t+i)*7+'deg)'}}/>)}</AbsoluteFill>;
}
function source(id,urls,render){return id==='builtin'?staticFile('stick/sound.mp3'):urls?.[id]?(render?staticFile(urls[id]):urls[id]):null}
export function Film({project,mediaUrls={},silent=false,render=false}){
 const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig(),{scene,local}=sceneAt(project,frame),style=artStyleOf(project),bold=style!=='soft-illustration';
 const cue=scene.cues.find(c=>{const r=frameRange(sceneAt(project,frame).offset,c.start,c.duration,fps);return frame>=r.from&&frame<r.end}),words=cue?.text?.split(/\s+/)??[];
 const caption=project.captionMode==='off'?'':project.captionMode==='word'&&cue?words[Math.min(words.length-1,Math.floor((local-cue.start)/cue.duration*words.length))]:cue?.text||scene.caption;
 let offset=0;
 const audios=[];
 for(const s of project.scenes){const {from:start,durationInFrames}=frameRange(offset,0,s.duration,fps);
  if(s.music&&source(s.music.assetId,mediaUrls,render))audios.push(<Sequence key={'music-'+s.id} from={start} durationInFrames={durationInFrames}><Audio src={source(s.music.assetId,mediaUrls,render)} volume={s.music.volume} loop/></Sequence>);
  for(const c of s.cues){const url=source(c.assetId,mediaUrls,render),range=frameRange(offset,c.start,c.duration,fps);if(url&&range.durationInFrames)audios.push(<Sequence key={s.id+c.id} from={range.from} durationInFrames={range.durationInFrames}><Audio src={url} volume={c.volume}/></Sequence>);}
  offset+=s.duration;
 }
 return <AbsoluteFill style={{background:'#b3c7c8',fontFamily:'Arial,sans-serif'}}>
  <ThreeCanvas width={width} height={height} orthographic camera={{position:[0,2,12],near:.1,far:50,zoom:width/5.8}} gl={{antialias:true,alpha:false,preserveDrawingBuffer:true}}><Stage scene={scene} t={local} style={style} models={project.models} characters={project.characters}/></ThreeCanvas>
  <Weather kind={scene.effect} t={local} bold={bold} mono={style==='monochrome'}/>
  {style==='hand-drawn'&&<PaperGrain/>}
  <AbsoluteFill style={{pointerEvents:'none',background:style==='monochrome'?'linear-gradient(180deg,rgba(25,25,25,.10),transparent 25%,transparent 68%,rgba(15,15,15,.24))':'linear-gradient(180deg,rgba(32,51,59,.08),transparent 25%,transparent 68%,rgba(20,37,44,.20))'}}/>
  {!!caption&&<div style={{position:'absolute',left:width*.04,right:width*.04,bottom:height*(bold&&project.format==='9:16'?.19:.12),fontSize:width*(project.format==='16:9'?.035:bold?.058:.049),fontWeight:850,color:'#fffaf0',lineHeight:1.14,textAlign:'center',WebkitTextStroke:bold?'3px #191624':'1.4px #493e35',paintOrder:'stroke fill',textShadow:bold?'0 3px 1px #191624':'0 2px 5px #3b3432'}}>{caption}</div>}
  {!silent&&audios}
 </AbsoluteFill>
}
