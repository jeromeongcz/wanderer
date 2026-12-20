import React,{useMemo,useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {kneeFor,mix} from './motion.mjs';
const C={ink:'#453630',skin:'#ebbb91',boy:'#d5a64e',pants:'#485865',father:'#6e9a8e',shoe:'#483c37'};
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
function Head({x,y,z,t,old=false,talking=false,face=1,nod=0,blink=0,turn=0,emotion=0,fear=0}){
 const skin=old?'#e0b38c':C.skin, hair=old?'#8c837b':'#4a362f';
 const mouth=talking*(.045+.115*Math.pow(Math.abs(Math.sin(t*14.5)*Math.sin(t*5.6+.6)),.8));
 const by=(1-.98*blink)*(1+.13*fear);
 return <group position={[x,y,z]} rotation={[0,0,nod]} scale={[1-.055*turn,1,1]}>
 <Oval rx={.97} ry={.92} c={C.ink} z={0}/><Oval rx={.916} ry={.869} c={skin} z={.006}/>
 <Oval x={-.94} y={-.05} rx={.15} ry={.21} c={C.ink} z={-.002}/><Oval x={-.94} y={-.05} rx={.115} ry={.177} c={skin} z={.008}/>
 <Oval x={.94} y={-.05} rx={.15} ry={.21} c={C.ink} z={-.002}/><Oval x={.94} y={-.05} rx={.115} ry={.177} c={skin} z={.008}/>
 <Path c={C.ink} z={.013} cmd={[['M',-.91,.13],['C',-.99,.53,-.64,.98,-.22,.92],['Q',.22,1.08,.45,.81],['Q',1.01,.73,.92,.18],['Q',.65,.21,.39,.49],['Q',.18,.28,-.15,.62],['Q',-.46,.20,-.91,.13],['Z']]}/>
 <Path c={hair} z={.020} cmd={[['M',-.86,.20],['C',-.89,.55,-.60,.92,-.22,.86],['Q',.22,1.00,.43,.74],['Q',.94,.65,.86,.24],['Q',.65,.27,.39,.55],['Q',.18,.36,-.15,.69],['Q',-.46,.28,-.86,.20],['Z']]}/>
 <Path c={old?'#aaa099':'#6d5040'} z={.023} cmd={[['M',-.64,.66],['Q',-.42,.85,-.12,.81],['Q',-.38,.77,-.64,.61],['Z']]}/>
 {[-.39,.39].map((xx,i)=><group key={i} position={[xx+face*(.065+.13*turn),.08,.032]} scale={[i===1?1-.19*turn:1,1,1]}>
 <Capsule a={[-.15,.24]} b={[.15,.26+(i===0?.02:-.02)+emotion*(i===0?.085:-.085)]} width={.07} c={hair} z={0}/>
 {blink>.80?<Capsule a={[-.19,0]} b={[.19,0]} width={.065} c={C.ink} z={.012}/>:<group scale={[1,by,1]}>
 <Oval rx={.147} ry={.194} c={C.ink}/><Oval rx={.126} ry={.171} c="#fff7e8" z={.008}/>
 <Oval x={face*.036} y={.005} rx={.074} ry={.117} c="#684c3a" z={.014}/><Oval x={face*.036} y={.008} rx={.043} ry={.075} c="#352c29" z={.020}/><Oval x={face*.036-.034} y={.072} rx={.021} c="#fffdf5" z={.026}/>
 </group>}</group>)}
 <Oval x={-.57} y={-.22} rx={.15} ry={.07} c="#d88e85" opacity={.20} z={.04}/><Oval x={.57} y={-.22} rx={.15} ry={.07} c="#d88e85" opacity={.20} z={.04}/>
 <Oval x={face*(.06+.22*turn)} y={-.12} rx={.075} ry={.042} c="#bd876d" z={.040}/>
 {old&&<><Path z={.043} c="#867161" cmd={[['M',-.18,-.30],['Q',-.01,-.24,.18,-.30],['Q',.02,-.37,-.18,-.30],['Z']]}/>{Array.from({length:7},(_,i)=><Oval key={i} x={-.23+i*.075} y={-.61+Math.abs(i-3)*.018} rx={.017} c="#987d6e" z={.045}/>)}</>}
 {talking>.065?<><Oval x={face*.03} y={-.41} rx={.235} ry={mouth+.027} c={C.ink} z={.048}/><Oval x={face*.03} y={-.41-mouth*.35} rx={.13} ry={Math.max(.025,mouth*.3)} c="#d4887c" z={.051}/><Rect x={face*.03} y={-.41+mouth*.43} w={.23} h={Math.max(.026,mouth*.25)} c="#fff1d9" z={.052}/></>:<group position={[face*.15*turn,0,0]}><SplineSmile z={.048} cy={-.39} w={.24} curve={.13+emotion*.23}/></group>}
 </group>
}
function Shoe({x,y,z,angle=0,face=1}){return <group position={[x,y-.085,z]} rotation={[0,0,angle]}><Oval x={face*.10} rx={.275} ry={.115} c={C.ink} z={0}/><Oval x={face*.10} y={.012} rx={.238} ry={.083} c="#5d5148" z={.007}/><Rect x={face*.09} y={-.061} w={.38} h={.045} c="#9d8a77" z={.013}/></group>}
function armPose(shoulder,upperAngle,lowerAngle,len=.55){const elbow=[shoulder[0]+Math.sin(upperAngle)*len,shoulder[1]-Math.cos(upperAngle)*len];const hand=[elbow[0]+Math.sin(lowerAngle)*.49,elbow[1]-Math.cos(lowerAngle)*.49];return {shoulder,elbow,hand}}
export function StickPerson({poseState,z=.8}){
 const {actor,t,x,face,feet,stride,gait,running,gesture,directions={},blink,sitting}=poseState;
 const {old,scale}=actor, p1=feet[0],p2=feet[1],wave=gesture.wave,point=gesture.point,shrug=gesture.shrug,talk=gesture.talk,nod=gesture.nod*.085*Math.sin(t*7)+talk*.042*Math.sin(t*6);
 const breathing=.013*Math.sin(t*3.0+(old?1.8:0));
 const desiredHip=1.55-.075*stride+.045*stride*(1-Math.cos(gait*2))+breathing+(running?.09*stride*Math.max(0,Math.sin(gait*2)):0)-sitting*.55;
 const hipSpread=mix(.17,.075,stride);
 const reach=(p,hx)=>p.y+Math.sqrt(Math.max(.25,1.40**2-(p.x-hx)**2))-.016;
 const limit=Math.min(reach(p1,-hipSpread),reach(p2,hipSpread));
 const hipY=Math.min(desiredHip,limit),bob=hipY-1.55;
 const shirt=actor.color,tone=old?'#547c71':'#857053';
 // Arms counter-swing against the opposite leg; elbow trails the shoulder.
 const counter=Math.cos(gait)*(running?1.05:.69)*stride*face;
 const bodyS=-.095*stride*face-.11*(running?stride*face:0)+.016*Math.sin(gait)*stride+.009*Math.sin(t*2.6);
 const torsoX=.055*stride*face;
 const pose=(x,y)=>[torsoX+x*Math.cos(bodyS)-(y-1.55)*Math.sin(bodyS),hipY+x*Math.sin(bodyS)+(y-1.55)*Math.cos(bodyS)];
 const Lsh=pose(mix(-.46,-.24,stride),2.30),Rsh=pose(mix(.46,.29,stride),2.30);
 const idleL=-.14+.022*Math.sin(t*2.4),idleR=.14+.025*Math.sin(t*2.2+.8);
 const normalL=mix(idleL,counter-.05,stride),normalR=mix(idleR,-counter+.05,stride);
 const wag=.23*Math.sin(t*9.5)+.055*Math.sin(t*19);
 const waveDir=directions.wave??(face<0?-1:1),pointDir=directions.point??(face<0?-1:1);const leftW=Math.max(waveDir<0?wave:0,pointDir<0?point:0),rightW=Math.max(waveDir>0?wave:0,pointDir>0?point:0);
 const left=armPose(Lsh,mix(normalL,-2.05+point*.40-shrug*.1,leftW),mix(normalL+mix(-.12,.24,stride)-shrug*.8,-2.88+wag*wave+point*1.1,leftW));
 const right=armPose(Rsh,mix(normalR,2.05-point*.40+shrug*.1,rightW),mix(normalR+mix(.12,.30,stride)+shrug*.8,2.88+wag*wave-point*1.1,rightW));
 const hipL=[-hipSpread,hipY],hipR=[hipSpread,hipY],ankL=[p1.x,p1.y],ankR=[p2.x,p2.y];
 const kneeL=kneeFor(hipL,ankL,.72,.69,1),kneeR=kneeFor(hipR,ankR,.72,.69,1);
 const head=pose(0,3.35);

 return <group position={[x,0,z]} scale={scale}>
 <Oval x={0} y={.04} rx={.74} ry={.13} c="#4b524f" opacity={.28} z={-.015}/>
 <Limb a={hipL} b={kneeL} c={ankL} w={.19} fill={old?'#465653':'#637484'} z={.02}/><Shoe x={ankL[0]} y={ankL[1]} angle={p1.rotation} z={.043} face={face}/>
 <Limb a={left.shoulder} b={left.elbow} c={left.hand} w={.12} fill={C.skin} z={.05}/><Hand x={left.hand[0]} y={left.hand[1]} z={.083} angle={waveDir<0?wave*(.45+wag):0} open={waveDir<0&&wave>.2}/>
 <Limb a={hipR} b={kneeR} c={ankR} w={.20} fill={old?'#465653':'#637484'} z={.06}/><Shoe x={ankR[0]} y={ankR[1]} angle={p2.rotation} z={.080} face={face}/>
 <group position={[torsoX,hipY,.10]} rotation={[0,0,bodyS]}><group position={[0,-1.55,0]}>
 <Rect x={0} y={2.54} w={.25} h={.43} c={C.ink} z={.005}/><Rect x={0} y={2.53} w={.19} h={.39} c={C.skin} z={.01}/>
 <Path c={C.ink} z={.02} cmd={[['M',-.45,2.49],['Q',-.59,2.43,-.62,2.18],['L',-.49,1.42],['Q',0,1.31,.49,1.42],['L',.62,2.18],['Q',.59,2.43,.45,2.49],['Z']]}/>
 <Path c={shirt} z={.027} cmd={[['M',-.42,2.45],['Q',-.54,2.40,-.57,2.18],['L',-.44,1.46],['Q',0,1.37,.44,1.46],['L',.57,2.18],['Q',.54,2.40,.42,2.45],['Z']]}/>
 <Poly points={[[-.40,2.44],[0,2.18],[-.15,2.48]]} c={tone} z={.035}/><Poly points={[[.40,2.44],[0,2.18],[.15,2.48]]} c={tone} z={.035}/>
 <Capsule a={[0,2.18]} b={[0,1.50]} width={.025} c={tone} z={.039}/>
 {[1.72,1.93,2.10].map(a=><Oval key={a} x={.02} y={a} rx={.045} c={C.ink} z={.045}/>)}
 {actor.prop!=='bag'?<Rect x={.24} y={2.0} w={.18} h={.20} c={tone} z={.043}/>:<><Capsule a={[-.31,2.43]} b={[.28,1.50]} width={.095} c="#895d4a" z={.042}/><Rect x={.39} y={1.46} w={.45} h={.40} c={C.ink} z={.047}/><Rect x={.39} y={1.46} w={.40} h={.35} c="#b47d62" z={.051}/><Rect x={.39} y={1.55} w={.36} h={.04} c="#8c5848" z={.055}/></>}
 </group></group>
 <Limb a={right.shoulder} b={right.elbow} c={right.hand} w={.125} fill={C.skin} z={.20}/><Hand x={right.hand[0]} y={right.hand[1]} z={.237} angle={waveDir>0?wave*(-.45+wag):0} open={wave>.2&&waveDir>0}/>
 <Head x={head[0]} y={head[1]} z={.29} t={t} old={old} talking={talk} face={face} nod={nod+bodyS} blink={blink} turn={Math.max(stride,gesture.turn)} emotion={gesture.smile-gesture.sad-gesture.fear*.5} fear={gesture.fear}/>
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
export function Village(){return <>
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

export {Oval,Rect,Poly,Tree,House,Capsule};
