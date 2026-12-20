import React,{useMemo,useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,interpolate,Audio,staticFile} from 'remotion';
const C={ink:'#453630',skin:'#ebbb91',boy:'#d5a64e',pants:'#485865',father:'#6e9a8e',shoe:'#483c37'};
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'};
const L=(x,a,b,c,d)=>interpolate(x,[a,b],[c,d],clamp);
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const mod=(n,m)=>((n%m)+m)%m;
function Oval({x=0,y=0,z=0,rx=1,ry=rx,c,angle=0,opacity=1}){return <mesh position={[x,y,z]} scale={[rx,ry,1]} rotation={[0,0,angle]}><circleGeometry args={[1,32]}/><meshBasicMaterial color={c} transparent={opacity<1} opacity={opacity} depthWrite={opacity===1}/></mesh>}
function Rect({x=0,y=0,z=0,w,h,c,r=0,opacity=1}){return <mesh position={[x,y,z]} rotation={[0,0,r]}><planeGeometry args={[w,h]}/><meshBasicMaterial color={c} transparent={opacity<1} opacity={opacity} depthWrite={opacity===1} side={THREE.DoubleSide}/></mesh>}
function Poly({points,c,z=0}){const g=useMemo(()=>{let s=new THREE.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return new THREE.ShapeGeometry(s)},[JSON.stringify(points)]);return <mesh position={[0,0,z]} geometry={g}><meshBasicMaterial color={c} side={THREE.DoubleSide}/></mesh>}
function Path({cmd,c,z=0}){const g=useMemo(()=>{const s=new THREE.Shape();for(const v of cmd){const [type,...a]=v;if(type==='M')s.moveTo(...a);else if(type==='L')s.lineTo(...a);else if(type==='Q')s.quadraticCurveTo(...a);else if(type==='C')s.bezierCurveTo(...a);else s.closePath()}return new THREE.ShapeGeometry(s)},[JSON.stringify(cmd)]);return <mesh geometry={g} position={[0,0,z]}><meshBasicMaterial color={c} side={THREE.DoubleSide}/></mesh>}
function Capsule({a,b,width,c,z=0}){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),rot=Math.atan2(dy,dx);return <group><Rect x={(a[0]+b[0])/2} y={(a[1]+b[1])/2} z={z} w={d} h={width} c={c} r={rot}/><Oval x={a[0]} y={a[1]} z={z+.002} rx={width/2} c={c}/><Oval x={b[0]} y={b[1]} z={z+.003} rx={width/2} c={c}/></group>}
function OutlinedBone({a,b,w,c,z}){return <><Capsule a={a} b={b} width={w+.055} c={C.ink} z={z}/><Capsule a={a} b={b} width={w} c={c} z={z+.008}/></>}
function Limb({a,b,c,w,fill,z}){return <><OutlinedBone a={a} b={b} w={w} c={fill} z={z}/><OutlinedBone a={b} b={c} w={w*.88} c={fill} z={z+.012}/></>}
function Hand({x,y,z,angle=0,open=false}){return <group position={[x,y,z]} rotation={[0,0,angle]}><Oval rx={.13} ry={.15} c={C.ink}/><Oval rx={.105} ry={.125} c={C.skin} z={.005}/>{open&&[-1,0,1].map((k,i)=><Capsule key={i} a={[k*.045,.04]} b={[k*.066,.20-(Math.abs(k)*.03)]} width={.05} c={C.skin} z={.012}/>)}</group>}
function SplineSmile({z,w=.28,curve=.13,cy=-.28,c=C.ink}){return <Path z={z} c={c} cmd={[['M',-w,cy],['Q',0,cy-curve,w,cy+.035],['Q',0,cy-curve-.055,-w,cy-.028],['Z']]}/>}
function Head({x,y,z,t,old=false,talking=false,face=1,nod=0,blink=0,turn=0}){
 const skin=old?'#e0b38c':C.skin, hair=old?'#8c837b':'#4a362f';
 const mouth=talking*(.045+.115*Math.pow(Math.abs(Math.sin(t*14.5)*Math.sin(t*5.6+.6)),.8));
 const by=1-.98*blink;
 return <group position={[x,y,z]} rotation={[0,0,nod]} scale={[1-.055*turn,1,1]}>
 <Oval rx={.97} ry={.92} c={C.ink} z={0}/><Oval rx={.916} ry={.869} c={skin} z={.006}/>
 <Oval x={-.94} y={-.05} rx={.15} ry={.21} c={C.ink} z={-.002}/><Oval x={-.94} y={-.05} rx={.115} ry={.177} c={skin} z={.008}/>
 <Oval x={.94} y={-.05} rx={.15} ry={.21} c={C.ink} z={-.002}/><Oval x={.94} y={-.05} rx={.115} ry={.177} c={skin} z={.008}/>
 <Path c={C.ink} z={.013} cmd={[['M',-.91,.13],['C',-.99,.53,-.64,.98,-.22,.92],['Q',.22,1.08,.45,.81],['Q',1.01,.73,.92,.18],['Q',.65,.21,.39,.49],['Q',.18,.28,-.15,.62],['Q',-.46,.20,-.91,.13],['Z']]}/>
 <Path c={hair} z={.020} cmd={[['M',-.86,.20],['C',-.89,.55,-.60,.92,-.22,.86],['Q',.22,1.00,.43,.74],['Q',.94,.65,.86,.24],['Q',.65,.27,.39,.55],['Q',.18,.36,-.15,.69],['Q',-.46,.28,-.86,.20],['Z']]}/>
 <Path c={old?'#aaa099':'#6d5040'} z={.023} cmd={[['M',-.64,.66],['Q',-.42,.85,-.12,.81],['Q',-.38,.77,-.64,.61],['Z']]}/>
 {[-.39,.39].map((xx,i)=><group key={i} position={[xx+face*(.065+.13*turn),.08,.032]} scale={[i===1?1-.19*turn:1,1,1]}>
 <Capsule a={[-.15,.24]} b={[.15,.26+(i===0?.02:-.02)]} width={.07} c={hair} z={0}/>
 {blink>.80?<Capsule a={[-.19,0]} b={[.19,0]} width={.065} c={C.ink} z={.012}/>:<group scale={[1,by,1]}>
 <Oval rx={.147} ry={.194} c={C.ink}/><Oval rx={.126} ry={.171} c="#fff7e8" z={.008}/>
 <Oval x={face*.036} y={.005} rx={.074} ry={.117} c="#684c3a" z={.014}/><Oval x={face*.036} y={.008} rx={.043} ry={.075} c="#352c29" z={.020}/><Oval x={face*.036-.034} y={.072} rx={.021} c="#fffdf5" z={.026}/>
 </group>}</group>)}
 <Oval x={-.57} y={-.22} rx={.15} ry={.07} c="#d88e85" opacity={.20} z={.04}/><Oval x={.57} y={-.22} rx={.15} ry={.07} c="#d88e85" opacity={.20} z={.04}/>
 <Oval x={face*(.06+.22*turn)} y={-.12} rx={.075} ry={.042} c="#bd876d" z={.040}/>
 {old&&<><Path z={.043} c="#867161" cmd={[['M',-.18,-.30],['Q',-.01,-.24,.18,-.30],['Q',.02,-.37,-.18,-.30],['Z']]}/>{Array.from({length:7},(_,i)=><Oval key={i} x={-.23+i*.075} y={-.61+Math.abs(i-3)*.018} rx={.017} c="#987d6e" z={.045}/>)}</>}
 {talking>.065?<><Oval x={face*.03} y={-.41} rx={.235} ry={mouth+.027} c={C.ink} z={.048}/><Oval x={face*.03} y={-.41-mouth*.35} rx={.13} ry={Math.max(.025,mouth*.3)} c="#d4887c" z={.051}/><Rect x={face*.03} y={-.41+mouth*.43} w={.23} h={Math.max(.026,mouth*.25)} c="#fff1d9" z={.052}/></>:<group position={[face*.15*turn,0,0]}><SplineSmile z={.048} cy={-.39} w={.24}/></group>}
 </group>
}
function blinkAt(t,arr){let v=0;for(const q of arr){let d=Math.abs(t-q);if(d<.115)v=Math.max(v,1-d/.115)}return v}
function kneeFor(hip,ankle,len1=.72,len2=.69){let dx=ankle[0]-hip[0],dy=ankle[1]-hip[1];let d=Math.min(len1+len2-.002,Math.max(.1,Math.hypot(dx,dy)));let ux=dx/Math.hypot(dx,dy),uy=dy/Math.hypot(dx,dy);let a=(len1*len1-len2*len2+d*d)/(2*d),b=Math.sqrt(Math.max(0,len1*len1-a*a));return [hip[0]+ux*a-uy*b,hip[1]+uy*a+ux*b]}
// A walking path and contact schedule share the same world-space distance.
// Each foot is fixed in world space between swing intervals; the torso passes over it.
const rootKeys=[[0,0,0],[.18,.018,.30],[.61,.29,1.05],[1.11,.85,1.12],[1.61,1.41,1.12],[2.11,1.97,1.12],[2.61,2.53,1.10],[3.11,3.04,.79],[3.46,3.34,0]];
const steps=[
 {leg:1,a:.12,b:.61,to:.58},
 {leg:0,a:.66,b:1.11,to:1.14},
 {leg:1,a:1.16,b:1.61,to:1.70},
 {leg:0,a:1.66,b:2.11,to:2.26},
 {leg:1,a:2.16,b:2.61,to:2.82},
 {leg:0,a:2.66,b:3.11,to:3.14},
 {leg:1,a:3.14,b:3.46,to:3.54}
];
const mix=(a,b,q)=>a+(b-a)*q;
const ease=q=>{q=Math.max(0,Math.min(1,q));return q*q*q*(q*(q*6-15)+10)};
function rootAt(t){
 if(t<=0)return 0;if(t>=3.46)return 3.34;
 for(let i=1;i<rootKeys.length;i++){const [a,x,v]=rootKeys[i-1],[b,y,w]=rootKeys[i];
 if(t<=b){const q=(t-a)/(b-a),q2=q*q,q3=q2*q,d=b-a;
 return (2*q3-3*q2+1)*x+(q3-2*q2+q)*d*v+(-2*q3+3*q2)*y+(q3-q2)*d*w;
 }}return 3.34;
}
function plantedFoot(t,leg){
 let last=leg===0?-.20:.20;
 for(const step of steps.filter(s=>s.leg===leg)){
 if(t<step.a)break;
 if(t<step.b){
  const q=(t-step.a)/(step.b-step.a),p=ease(q),arc=Math.pow(Math.sin(Math.PI*q),1.15);
  // Push off with the toe; land heel-first. No rotation during planted support.
  const rotation=-.36*Math.sin(Math.PI*2*q)*Math.pow(Math.sin(Math.PI*q),.7);
  const lift=(step.b-step.a<.35?.17:.35)*arc+.10*Math.abs(rotation);
  return {x:mix(last,step.to,p)-rootAt(t),y:.17+lift,rotation};
 }
 last=step.to;
 }
 return {x:last-rootAt(t),y:.17,rotation:0};
}
function idleFoot(leg){return {x:leg===0?-.20:.20,y:.17,rotation:0}}
function waveMotion(t,start,hold,end){
 const gain=ease((t-start)/.40)*(1-ease((t-hold)/(end-hold)));
 return gain;
}
function Shoe({x,y,z,angle=0,face=1}){return <group position={[x,y-.085,z]} rotation={[0,0,angle]}><Oval x={face*.10} rx={.275} ry={.115} c={C.ink} z={0}/><Oval x={face*.10} y={.012} rx={.238} ry={.083} c="#5d5148" z={.007}/><Rect x={face*.09} y={-.061} w={.38} h={.045} c="#9d8a77" z={.013}/></group>}
function armPose(shoulder,upperAngle,lowerAngle,len=.55){const elbow=[shoulder[0]+Math.sin(upperAngle)*len,shoulder[1]-Math.cos(upperAngle)*len];const hand=[elbow[0]+Math.sin(lowerAngle)*.49,elbow[1]-Math.cos(lowerAngle)*.49];return {shoulder,elbow,hand}}
function StickPerson({x,z,t,old=false,scale=1,walk=0,wave=0,talk=false,nod=0,face=1}){
 const p1=old?idleFoot(0):plantedFoot(t,0),p2=old?idleFoot(1):plantedFoot(t,1);
 const stride=old?0:ease((t-.10)/.48)*(1-ease((t-2.94)/.52));
 // Weight rises over the supporting leg, lowers at each contact.
 const gait=2*Math.PI*(t-.61)/1.0;
 const breathing=.013*Math.sin(t*3.0+(old?1.8:0));
 const desiredHip=1.55-.075*stride+.045*stride*(1-Math.cos(gait*2))+breathing;
 const hipSpread=mix(.17,.075,stride);
 const reach=(p,hx)=>p.y+Math.sqrt(Math.max(.25,1.40**2-(p.x-hx)**2))-.016;
 const limit=Math.min(reach(p1,-hipSpread),reach(p2,hipSpread));
 const hipY=Math.min(desiredHip,limit),bob=hipY-1.55;
 const shirt=old?C.father:C.boy,tone=old?'#547c71':'#b78e43';
 // Arms counter-swing against the opposite leg; elbow trails the shoulder.
 const counter=Math.cos(gait)*.69*stride;
 const bodyS=-.095*stride+.016*Math.sin(gait)*stride+.009*Math.sin(t*2.6);
 const torsoX=.055*stride;
 const pose=(x,y)=>[torsoX+x*Math.cos(bodyS)-(y-1.55)*Math.sin(bodyS),hipY+x*Math.sin(bodyS)+(y-1.55)*Math.cos(bodyS)];
 const Lsh=pose(mix(-.46,-.24,stride),2.30),Rsh=pose(mix(.46,.29,stride),2.30);
 const idleL=-.14+.022*Math.sin(t*2.4),idleR=.14+.025*Math.sin(t*2.2+.8);
 const normalL=mix(idleL,counter-.05,stride),normalR=mix(idleR,-counter+.05,stride);
 const wag=.23*Math.sin(t*9.5)+.055*Math.sin(t*19);
 const leftW=old?wave:0,rightW=old?0:wave;
 const left=armPose(Lsh,mix(normalL,-2.05,leftW),mix(normalL+mix(-.12,.24,stride),-2.88+wag,leftW));
 const right=armPose(Rsh,mix(normalR,2.05,rightW),mix(normalR+mix(.12,.30,stride),2.88+wag,rightW));
 const hipL=[-hipSpread,hipY],hipR=[hipSpread,hipY],ankL=[p1.x,p1.y],ankR=[p2.x,p2.y];
 const kneeL=kneeFor(hipL,ankL),kneeR=kneeFor(hipR,ankR);
 const head=pose(0,3.35);
 const blink=blinkAt(t,old?[1.7,4.8,7.45]:[.9,2.7,5.1,7.6]);
 return <group position={[x,0,z]} scale={scale}>
 <Oval x={0} y={.04} rx={.74} ry={.13} c="#4b524f" opacity={.28} z={-.015}/>
 <Limb a={hipL} b={kneeL} c={ankL} w={.19} fill={old?'#465653':'#637484'} z={.02}/><Shoe x={ankL[0]} y={ankL[1]} angle={p1.rotation} z={.043} face={face}/>
 <Limb a={left.shoulder} b={left.elbow} c={left.hand} w={.12} fill={C.skin} z={.05}/><Hand x={left.hand[0]} y={left.hand[1]} z={.083} angle={old?wave*(.45+wag):0} open={old&&wave>.2}/>
 <Limb a={hipR} b={kneeR} c={ankR} w={.20} fill={old?'#465653':'#637484'} z={.06}/><Shoe x={ankR[0]} y={ankR[1]} angle={p2.rotation} z={.080} face={face}/>
 <group position={[torsoX,hipY,.10]} rotation={[0,0,bodyS]}><group position={[0,-1.55,0]}>
 <Rect x={0} y={2.54} w={.25} h={.43} c={C.ink} z={.005}/><Rect x={0} y={2.53} w={.19} h={.39} c={C.skin} z={.01}/>
 <Path c={C.ink} z={.02} cmd={[['M',-.45,2.49],['Q',-.59,2.43,-.62,2.18],['L',-.49,1.42],['Q',0,1.31,.49,1.42],['L',.62,2.18],['Q',.59,2.43,.45,2.49],['Z']]}/>
 <Path c={shirt} z={.027} cmd={[['M',-.42,2.45],['Q',-.54,2.40,-.57,2.18],['L',-.44,1.46],['Q',0,1.37,.44,1.46],['L',.57,2.18],['Q',.54,2.40,.42,2.45],['Z']]}/>
 <Poly points={[[-.40,2.44],[0,2.18],[-.15,2.48]]} c={tone} z={.035}/><Poly points={[[.40,2.44],[0,2.18],[.15,2.48]]} c={tone} z={.035}/>
 <Capsule a={[0,2.18]} b={[0,1.50]} width={.025} c={tone} z={.039}/>
 {[1.72,1.93,2.10].map(a=><Oval key={a} x={.02} y={a} rx={.045} c={C.ink} z={.045}/>)}
 {old?<Rect x={.24} y={2.0} w={.18} h={.20} c={tone} z={.043}/>:<><Capsule a={[-.31,2.43]} b={[.28,1.50]} width={.095} c="#895d4a" z={.042}/><Rect x={.39} y={1.46} w={.45} h={.40} c={C.ink} z={.047}/><Rect x={.39} y={1.46} w={.40} h={.35} c="#b47d62" z={.051}/><Rect x={.39} y={1.55} w={.36} h={.04} c="#8c5848" z={.055}/></>}
 </group></group>
 <Limb a={right.shoulder} b={right.elbow} c={right.hand} w={.125} fill={C.skin} z={.20}/><Hand x={right.hand[0]} y={right.hand[1]} z={.237} angle={!old?wave*(-.45+wag):0} open={wave>.2&&!old}/>
 <Head x={head[0]} y={head[1]} z={.29} t={t} old={old} talking={talk} face={face} nod={nod+bodyS} blink={blink} turn={stride}/>
 </group>
}
function House({x,y=.72,w=5.2,h=3.9,z=-.7,c='#afa795',roof='#83665e'}){return <group position={[x,y,z]}>
 <Rect x={0} y={h/2} w={w} h={h} c={c}/>
 <Rect x={0} y={.40} w={w} h={.18} c="#776d62" z={.011}/>
 <Poly points={[[-w*.62,h-.1],[w*.62,h-.1],[w*.55,h+.65],[-w*.23,h+.65]]} c={roof} z={.03}/>
 {Array.from({length:23},(_,i)=><Capsule key={i} a={[-w*.59+i*w*1.18/22,h-.04]} b={[-w*.22+i*w*.76/22,h+.60]} width={.026} c="#665957" z={.035}/>)}
 <Rect x={w*.20} y={1.22} w={.94} h={2.37} c="#5f5750" z={.025}/>
 <Rect x={w*.20} y={1.22} w={.83} h={2.24} c="#826a55" z={.030}/>
 <Oval x={w*.20+.30} y={1.14} rx={.05} c="#c5ae72" z={.035}/>
 <Rect x={-w*.23} y={2.20} w={1.47} h={1.39} c="#6c5e4d" z={.025}/><Rect x={-w*.23} y={2.20} w={1.33} h={1.25} c="#ebc17c" z={.030}/>
 {[-.43,0,.43].map(d=><Rect key={d} x={-w*.23+d} y={2.20} w={.035} h={1.28} c="#806749" z={.035}/>)}
 {[-.42,0,.42].map(d=><Rect key={d} x={-w*.23} y={2.20+d} w={1.35} h={.038} c="#806749" z={.035}/>)}
 <Rect x={0} y={.04} w={w+.26} h={.17} c="#b2a99a" z={.028}/>
 </group>}
function Tree({x,y=0,z=-.9,scale=1}){return <group position={[x,y,z]} scale={scale}><Capsule a={[0,0]} b={[0,3.1]} width={.26} c="#746351"/>{[[-.64,2.75,.94],[.45,3,.95],[0,3.8,1.05],[-.62,3.55,.77],[.66,3.65,.77]].map(([x,y,r],i)=><Oval key={i} x={x} y={y} rx={r} ry={r*.72} c={['#66867c','#749486','#567d72'][i%3]} z={.04+i*.003}/>)}</group>}
function Village(){return <>
 <color attach="background" args={['#b3c7c8']}/>
 <Rect x={0} y={7} w={35} h={14} c="#b8cbd0" z={-2}/>
 <Poly points={[[-18,3.4],[-12,5.5],[-8,4.7],[-4,6],[0,4.4],[4,6],[7,4.9],[12,6.2],[18,4.8],[18,.4],[-18,.4]]} c="#8faeaa" z={-1.9}/>
 <House x={-5.3} w={4.7} c="#91aaa0" roof="#6d7d78" z={-1.15}/>
 <House x={.4} w={5.0} c="#bfaf91" roof="#956e62" z={-.95}/>
 <House x={6.0} w={5.1} c="#98ada6" roof="#737e7e" z={-1.1}/>
 <Tree x={-3.40} y={.75} z={-.70} scale={.94}/><Tree x={4.75} y={.7} z={-.70} scale={1.03}/>
 <Rect x={0} y={.57} w={35} h={.19} c="#b2ab97" z={-.35}/>
 <Rect x={0} y={-.19} w={35} h={1.4} c="#a69d8b" z={-.38}/>
 <Rect x={0} y={-1.45} w={35} h={1.8} c="#788c8a" z={-.36}/>
 <Rect x={0} y={-5.4} w={35} h={7} c="#818b8d" z={-.34}/>
 <Rect x={0} y={-.83} w={35} h={.07} c="#c2b9a7" z={-.30}/>
 {Array.from({length:12},(_,i)=><Oval key={i} x={-9+i*1.7} y={-1.1-(i%3)*1.0} rx={.61+(i%3)*.13} ry={.12+(i%3)*.018} c="#adbbba" opacity={.45} z={-.25}/>)}
 {[-3.8,3.75].map((x,i)=><group key={i} position={[x,.77,-.2]}><Poly points={[[-.29,0],[.29,0],[.21,-.40],[-.20,-.40]]} c="#a26950"/><Oval x={-.15} y={.33} rx={.13} ry={.36} c="#4f7863" angle={.5}/><Oval x={.13} y={.34} rx={.13} ry={.38} c="#608a6f" angle={-.5}/><Oval x={0} y={.42} rx={.11} ry={.40} c="#63896e"/></group>)}
 </>}
function Camera({t,x}){const {camera}=useThree(),{width}=useVideoConfig();useLayoutEffect(()=>{
 const pan=ease((t-1.90)/1.62),push=ease((t-5.35)/1.0);
 const center=mix(-1.18,1.63,pan),zoom=width/mix(5.8,5.2,push),y=mix(2.0,2.58,push);
 camera.position.set(center,y,12);camera.lookAt(center,y,0);camera.zoom=zoom;camera.updateProjectionMatrix();
 },[t,x,camera,width]);return null}
function Scene({f}){const t=f/30;const x=-2.70+rootAt(t);const walk=1;
 const boyWave=waveMotion(t,3.52,4.85,5.28);
 const dadWave=waveMotion(t,4.34,5.13,5.67);
 const boyTalk=ease((t-5.63)/.12)*(1-ease((t-6.70)/.14)),dadTalk=ease((t-6.96)/.12)*(1-ease((t-8.04)/.16));
 return <><Village/><Camera t={t} x={x}/>
 <StickPerson x={x} z={.8} t={t} walk={walk} wave={boyWave} talk={boyTalk} face={1} nod={boyTalk*.038*Math.sin(t*6.5)}/>
 <StickPerson x={2.85} z={.7} t={t} old scale={1.105} wave={dadWave} talk={dadTalk} face={-1} nod={dadTalk*.052*Math.sin(t*5.7)}/>
 </>}
const drops=Array.from({length:58},(_,i)=>({x:(i*73.83)%100,y:(i*41.73)%100,len:20+(i*19)%45,op:.09+(i%4)*.045}));
function Rain({f}){return <AbsoluteFill style={{pointerEvents:'none'}}>{drops.map((r,i)=><div key={i} style={{position:'absolute',left:((r.x+f*.12)%102)-1+'%',top:((r.y+f*(1.1+i%3*.14))%105)-4+'%',width:1.3,height:r.len,background:'linear-gradient(180deg,transparent,#eff9fa)',opacity:r.op,transform:'rotate(13deg)'}}/>)}</AbsoluteFill>}
export function ReferenceFilm(){const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig(),f=frame*30/fps,t=f/30;let caption=t<3.48?'Umuwi si Nico sa gitna ng ulan.':t<5.55?'Kumaway siya kay Tatay.':t<6.92?'“Tay, nandito na po ako!”':t<8.3?'“Halika, anak.”':'';
 return <AbsoluteFill style={{background:'#b3c7c8',fontFamily:'Arial,sans-serif'}}>
 <ThreeCanvas width={width} height={height} orthographic camera={{position:[0,2,12],zoom:width/5.4,near:.1,far:50}} gl={{antialias:true,alpha:false,preserveDrawingBuffer:true}}><Scene f={f}/></ThreeCanvas>
 <Rain f={f}/>
 <AbsoluteFill style={{pointerEvents:'none',background:'linear-gradient(180deg,rgba(32,51,59,.1),transparent 24%,transparent 68%,rgba(20,37,44,.22))'}}/>
 {caption&&<div style={{position:'absolute',left:34,right:34,bottom:height*.16,fontSize:width*.055,fontWeight:900,color:'#fffaf0',lineHeight:1.12,textAlign:'center',WebkitTextStroke:'1.8px #493e35',paintOrder:'stroke fill',textShadow:'0 2px 5px #3b3432'}}>{caption}</div>}
 <Audio src={staticFile('stick/sound.mp3')}/>
 </AbsoluteFill>
}
