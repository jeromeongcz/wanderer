// A character designed by AI as shape data, hung on the shared movement rig.
import React from 'react';
import {Rect,Oval,Capsule,Sky} from './art.jsx';
import {Shape} from './models.jsx';
import {rigPose} from './rig.mjs';
const INK='#1a1723';
function Outline({shape:{type,points:p,width},z}){
 if(type==='ellipse')return <Oval x={p[0]} y={p[1]} rx={Math.abs(p[2])+.05} ry={Math.abs(p[3])+.05} c={INK} z={z}/>;
 const q=type==='rect'?[p[0],p[1],p[2],p[1],p[2],p[3],p[0],p[3]]:p,at=i=>[q[i*2],q[i*2+1]],n=q.length/2;
 return <>{Array.from({length:type==='line'?n-1:n},(_,i)=><Capsule key={i} a={at(i)} b={at((i+1)%n)} width={(type==='line'?width:0)+.09} c={INK} z={z}/>)}</>;
}
function Part({shapes=[],z}){return shapes.map((s,i)=><React.Fragment key={i}><Outline shape={s} z={z+i*.0007}/><Shape shape={s} z={z+i*.0007+.00035}/></React.Fragment>)}
function Bone({a,b,part,z}){return <><Capsule a={a} b={b} width={part.width+.07} c={INK} z={z}/><Capsule a={a} b={b} width={part.width} c={part.color} z={z+.008}/></>}
function Foot({at,angle,face,c,z}){return <group position={[at[0],at[1]-.085,z]} rotation={[0,0,angle]}><Oval x={face*.1} rx={.26} ry={.13} c={INK}/><Oval x={face*.1} y={.01} rx={.21} ry={.09} c={c} z={.006}/></group>}
function Face({design:{eyes,mouth,browColor},pose,z}){
 const {t,face,talk,blink,gesture}=pose,turn=Math.max(pose.stride,gesture.turn),emotion=gesture.smile-gesture.sad-gesture.fear*.5;
 const shift=face*(.08+.12*turn),open=talk*(.06+.15*Math.abs(Math.sin(t*13)*Math.sin(t*5.4+.7))),s=eyes.size,y=mouth.y,w=mouth.width,curve=.04+emotion*.12;
 return <group position={[shift,0,z]}>
  {[-1,1].map(side=><group key={side} position={[side*eyes.x,eyes.y,0]}>
   <Capsule a={[-s,s*1.55+side*emotion*.06]} b={[s,s*1.55-side*emotion*.06]} width={.06} c={browColor}/>
   {blink>.7?<Capsule a={[-s,0]} b={[s,0]} width={.06} c={INK} z={.002}/>:<><Oval rx={s} ry={s*1.2*(1-.95*blink)} c={INK}/><Oval rx={s*.75} ry={s*.95*(1-.95*blink)} c="#fffdf8" z={.002}/><Oval x={face*s*.2} rx={s*.45} ry={s*.6*(1-.95*blink)} c={INK} z={.004}/></>}
  </group>)}
  {talk>.065?<Oval y={y} rx={w*.6} ry={open+.03} c={INK} z={.005}/>:<><Capsule a={[-w,y+curve]} b={[0,y-curve]} width={.05} c={INK} z={.005}/><Capsule a={[0,y-curve]} b={[w,y+curve]} width={.05} c={INK} z={.005}/></>}
 </group>;
}
export function GeneratedPerson({poseState,design,z=.8}){
 const pose=rigPose(poseState),{x,face,scale,p1,p2,left,right,hipL,hipR,ankL,ankR,kneeL,kneeR,head,bodyS,torsoX,hipY,nod,actor}=pose,{limbs}=design;
 const leg=(hip,knee,ankle,foot,at)=><><Bone a={hip} b={knee} part={limbs.thigh} z={at}/><Bone a={knee} b={ankle} part={limbs.shin} z={at+.011}/><Foot at={ankle} angle={foot.rotation} face={face} c={design.footColor} z={at+.023}/></>;
 const arm=(a,at)=><><Bone a={a.shoulder} b={a.elbow} part={limbs.upperArm} z={at}/><Bone a={a.elbow} b={a.hand} part={limbs.forearm} z={at+.011}/><group position={[a.hand[0],a.hand[1],at+.03]}><Oval rx={.13} ry={.14} c={INK}/><Oval rx={.095} ry={.105} c={design.skin} z={.004}/></group></>;
 const headAt=depth=>({position:[head[0],head[1],depth],rotation:[0,0,nod+bodyS]});
 return <group position={[x,0,z]} scale={scale}>
  <Oval y={.04} rx={.74} ry={.13} c="#4b524f" opacity={.28} z={-.015}/>
  {leg(hipL,kneeL,ankL,p1,.02)}{arm(left,.05)}{leg(hipR,kneeR,ankR,p2,.055)}
  <group {...headAt(.092)}><Part shapes={design.hairBack} z={0}/></group>
  <group position={[torsoX,hipY,.14]} rotation={[0,0,bodyS]}><Part shapes={design.torso} z={0}/>
   {actor.prop==='bag'&&<><Capsule a={[-.3,.82]} b={[.34,.05]} width={.08} c={INK} z={.05}/><Rect x={.4} y={0} w={.42} h={.38} c="#b47d62" z={.052}/></>}</group>
  {arm(right,.21)}
  <group {...headAt(.29)}><Part shapes={design.head} z={0}/><Face design={design} pose={pose} z={.05}/><Part shapes={design.hairFront} z={.07}/></group>
 </group>;
}
// A plain setting for stories that draw their own places.
export function PlainStage(){return <><Sky c="#b9d3df"/><Rect x={0} y={7} w={60} h={20} c="#b9d3df" z={-2}/><Rect x={0} y={-5} w={60} h={10.1} c="#9a9184" z={-1}/></>}
