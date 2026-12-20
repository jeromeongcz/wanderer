import React,{useMemo,useEffect} from 'react';
import * as THREE from 'three';
import {Oval,Rect,Poly,Path,Capsule,Sky,useArtworkTreatment} from './art.jsx';
import {rigPose} from './rig.mjs';
const C={ink:'#1a1723',skin:'#fff4de',boy:'#efab38',pants:'#263a59',father:'#c56a66',shoe:'#1a1723'};
function OutlinedBone({a,b,w,c,z}){const art=useArtworkTreatment();return <><Capsule a={a} b={b} width={(w+.055)*art.limbs} c={C.ink} z={z}/><Capsule a={a} b={b} width={w*art.limbs} c={c} z={z+.008}/></>}
function Limb({a,b,c,w,fill,z}){return <><OutlinedBone a={a} b={b} w={w} c={fill} z={z}/><OutlinedBone a={b} b={c} w={w*.88} c={fill} z={z+.012}/></>}
function Hand({x,y,z,angle=0,open=false}){const art=useArtworkTreatment();return <group position={[x,y,z]} rotation={[0,0,angle]}><Oval rx={.115} ry={.13} c={C.ink}/>{art.id!=='bold-line'&&<Oval rx={.078} ry={.088} c={C.skin} z={.008}/>} {open&&[-1,0,1].map((k,i)=><Capsule key={i} a={[k*.035,.03]} b={[k*.065,.19-(Math.abs(k)*.035)]} width={.052} c={C.ink} z={.012}/>)}</group>}
function SplineSmile({z,w=.27,curve=.12,cy=-.36,c=C.ink}){return <Path z={z} c={c} cmd={[['M',-w,cy],['Q',0,cy-curve,w,cy],['Q',0,cy-curve-.075,-w,cy-.045],['Z']]}/>}
function Head({x,y,z,t,old=false,talking=false,face=1,nod=0,blink=0,turn=0,emotion=0,fear=0}){
 const art=useArtworkTreatment();
 const skin=old?'#fff0d9':C.skin,hair=old?'#6b6478':'#292332',mouth=talking*(.07+.17*Math.pow(Math.abs(Math.sin(t*13)*Math.sin(t*5.4+.7)),.8));
 const by=(1-.98*blink)*(1+.13*fear),squish=1-.06*turn;
 return <group position={[x,y,z]} rotation={[0,0,nod]} scale={[1.11*squish*art.head,1.02*art.head,1]}>
 <Oval rx={1.03} ry={.93} c={C.ink}/><Oval rx={1.03-.097*art.outline} ry={.93-.094*art.outline} c={skin} z={.008}/>
 <Oval x={-.97} y={-.05} rx={.16} ry={.19} c={C.ink} z={-.004}/><Oval x={.97} y={-.05} rx={.16} ry={.19} c={C.ink} z={-.004}/>
 {old?<><Path c={C.ink} z={.016} cmd={[['M',-.99,.11],['C',-.98,.64,-.58,1.02,-.10,.95],['C',.45,.96,1.03,.68,.99,.14],['Q',.54,.19,.15,.51],['Q',-.26,.31,-.46,.46],['Q',-.68,.18,-.99,.11],['Z']]}/><Path c={hair} z={.021} cmd={[['M',-.88,.26],['C',-.86,.65,-.54,.92,-.12,.86],['C',.40,.87,.86,.63,.88,.28],['Q',.50,.31,.14,.63],['Q',-.24,.42,-.46,.56],['Q',-.67,.31,-.88,.26],['Z']]}/></>:<><Path c={C.ink} z={.018} cmd={[['M',-.99,.12],['Q',-.99,.62,-.73,.81],['Q',-.88,.98,-.56,1.05],['Q',-.37,1.06,-.21,.90],['Q',-.03,1.24,.29,.99],['Q',.58,1.1,.68,.86],['Q',1.04,.71,.99,.12],['Q',.59,.31,.45,.50],['Q',.18,.35,-.06,.57],['Q',-.36,.30,-.68,.55],['Q',-.80,.34,-.99,.12],['Z']]}/><Path c={hair} z={.023} cmd={[['M',-.62,.78],['Q',-.78,.97,-.53,.97],['Q',-.35,.98,-.23,.78],['Q',-.42,.84,-.62,.78],['Z']]}/></>}
 {[-.39,.39].map((xx,i)=><group key={i} position={[xx+face*(.10+.14*turn),.045,.04]}>
 <Capsule a={[-.15,.31+emotion*(i===0?.1:-.1)]} b={[.16,.32+emotion*(i===0?-.09:.09)]} width={.095*art.outline} c={C.ink}/>
 {blink>.7?<Capsule a={[-.20,0]} b={[.20,0]} width={.081*art.outline} c={C.ink} z={.012}/>:art.dotEyes?<Oval x={face*.035} rx={.087} ry={.145*by} c={C.ink} z={.012}/>:<group scale={[1,by,1]}><Oval rx={.207} ry={.261} c={C.ink}/><Oval rx={.153} ry={.204} c="#fffdf8" z={.008}/><Oval x={face*.05} rx={.095} ry={.143} c={C.ink} z={.015}/><Oval x={face*.05-.035} y={.07} rx={.032} c="#fffdf8" z={.027}/></group>}
 </group>)}
 <Oval x={face*.12} y={-.22} rx={.05} ry={.025} c={C.ink} z={.043}/>
 {old&&<><Path c={C.ink} z={.044} cmd={[['M',-.28,-.29],['Q',-.13,-.19,0,-.32],['Q',.13,-.19,.28,-.29],['Q',0,-.41,-.28,-.29],['Z']]}/><Capsule a={[-.73,.02]} b={[-.68,-.12]} width={.036} c="#6b6478" z={.04}/><Capsule a={[.73,.02]} b={[.68,-.12]} width={.036} c="#6b6478" z={.04}/></>}
 {talking>.065?<><Oval x={face*.04} y={-.44} rx={.25} ry={mouth+.025} c={C.ink} z={.048}/><Oval x={face*.04} y={-.44-mouth*.38} rx={.135} ry={Math.max(.026,mouth*.28)} c="#e9696c" z={.052}/></>:<SplineSmile z={.049} cy={old?-.47:-.42} w={.24} curve={.12+emotion*.28}/>}
 </group>
}
function Shoe({x,y,z,angle=0,face=1}){return <group position={[x,y-.085,z]} rotation={[0,0,angle]}><Oval x={face*.10} rx={.26} ry={.126} c={C.ink}/><Oval x={face*.10} y={.012} rx={.193} ry={.065} c="#ef9851" z={.008}/></group>}
export function StickPerson({poseState,z=.8}){
 const art=useArtworkTreatment();
 const {actor,t,x,face,feet,stride,gait,running,gesture,directions,blink,sitting,old,scale,p1,p2,wave,point,shrug,talk,nod,left,right,hipL,hipR,ankL,ankR,kneeL,kneeR,head,bodyS,torsoX,hipY,waveDir,wag,shirt,tone}=rigPose(poseState);
 return <group position={[x,0,z]} scale={scale}>
 <Oval x={0} y={.04} rx={.74} ry={.13} c="#4b524f" opacity={.28} z={-.015}/>
 <Limb a={hipL} b={kneeL} c={ankL} w={.09} fill={C.ink} z={.02}/><Shoe x={ankL[0]} y={ankL[1]} angle={p1.rotation} z={.043} face={face}/>
 <Limb a={left.shoulder} b={left.elbow} c={left.hand} w={.10} fill={C.ink} z={.05}/><Hand x={left.hand[0]} y={left.hand[1]} z={.083} angle={waveDir<0?wave*(.45+wag):0} open={waveDir<0&&wave>.2}/>
 <Limb a={hipR} b={kneeR} c={ankR} w={.09} fill={C.ink} z={.06}/><Shoe x={ankR[0]} y={ankR[1]} angle={p2.rotation} z={.080} face={face}/>
 <group position={[torsoX,hipY,.10]} rotation={[0,0,bodyS]}><group position={[0,-1.55,0]}>
 <Path c={C.ink} z={.02} cmd={[['M',-.44,2.56],['Q',-.65,2.45,-.61,2.20],['L',-.51,1.37],['Q',0,1.22,.51,1.37],['L',.61,2.20],['Q',.65,2.45,.44,2.56],['Z']]}/>
 <Path c={shirt} z={.028} cmd={[['M',-.40,2.45],['Q',-.53,2.38,-.51,2.20],['L',-.43,1.48],['Q',0,1.35,.43,1.48],['L',.51,2.20],['Q',.53,2.38,.40,2.45],['Z']]}/>
 {art.shade&&<Poly points={[[.24,2.44],[.45,2.28],[.43,1.48],[.13,1.44]]} c={tone} z={.032}/>}
 <Rect x={0} y={1.70} w={.91} h={.12} c={old?'#eac4a5':'#fff0b0'} z={.035}/>
 <Rect x={0} y={1.34} w={.99} h={.41} c={C.ink} z={.04}/><Rect x={-.247} y={1.34} w={.375} h={.30} c={old?'#6a5356':'#334f78'} z={.046}/><Rect x={.247} y={1.34} w={.375} h={.30} c={old?'#6a5356':'#334f78'} z={.046}/>
 {actor.prop==='bag'&&<><Capsule a={[-.34,2.39]} b={[.32,1.51]} width={.09} c={C.ink} z={.050}/><Rect x={.37} y={1.51} w={.42} h={.39} c={C.ink} z={.055}/><Rect x={.37} y={1.51} w={.30} h={.27} c="#8e6552" z={.060}/></>}
 </group></group>
 <Limb a={right.shoulder} b={right.elbow} c={right.hand} w={.10} fill={C.ink} z={.20}/><Hand x={right.hand[0]} y={right.hand[1]} z={.237} angle={waveDir>0?wave*(-.45+wag):0} open={wave>.2&&waveDir>0}/>
 <Head x={head[0]} y={head[1]} z={.29} t={t} old={old} talking={talk} face={face} nod={nod+bodyS} blink={blink} turn={Math.max(stride,gesture.turn)} emotion={gesture.smile-gesture.sad-gesture.fear*.5} fear={gesture.fear}/>
 </group>
}
function Panel({x,y,w,h,c,z=0,line=.055}){const art=useArtworkTreatment(),edge=line*art.outline;return <><Rect x={x} y={y} w={w+edge*2} h={h+edge*2} c={C.ink} z={z}/><Rect x={x} y={y} w={w} h={h} c={c} z={z+.009}/></>}
function ShopSign({x,y,z}){const art=useArtworkTreatment();const map=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=960;canvas.height=192;const ctx=canvas.getContext('2d');ctx.fillStyle=art.color('#efbd67');ctx.fillRect(0,0,960,192);ctx.fillStyle=art.color('#28334b');ctx.font='bold 74px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('SILONG STORE',480,96);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex},[art]);useEffect(()=>()=>map.dispose(),[map]);return <mesh position={[x,y,z]}><planeGeometry args={[3.48,.70]}/><meshBasicMaterial map={map}/></mesh>}
export function Village({effect='none'}={}){const dark=effect==='rain'||effect==='flicker',sky=dark?'#283c5b':'#8ed2dd',clouds=dark?'#364d68':'#d6eff0',hill=dark?'#1e3047':'#6ba2a1';return <>
 <Sky c={sky}/>
 <Rect x={0} y={7} w={40} h={14} c={sky} z={-2}/>
 <Oval x={-3.8} y={6.6} rx={.42} c={dark?"#e8dcc5":"#f8d57a"} z={-1.99}/>
 {[-5,-3,0,3,6].map((x,i)=><Oval key={i} x={x} y={6.7+(i%2)*.6} rx={1.75} ry={.42} c={clouds} z={-1.95}/>)}
 <Poly points={[[-20,1.1],[-20,3.6],[-10,5.4],[-6,4.4],[-3,5.2],[1,4.2],[5,5.6],[10,4.1],[20,5.1],[20,1.1]]} c={hill} z={-1.9}/>
 <group position={[.44,.44,-.9]}>
 <Panel x={0} y={2.54} w={7.1} h={5.02} c="#5b9d9b" z={0} line={.083}/>
 {Array.from({length:13},(_,i)=><Rect key={i} x={-3.3+i*.55} y={2.54} w={.045} h={5.02} c="#2d535f" z={.03}/>)}
 <Panel x={2.30} y={1.69} w={1.54} h={3.13} c="#bd773d" z={.045} line={.08}/>
 <Panel x={2.30} y={1.69} w={1.25} h={2.85} c="#f1d38e" z={.069} line={.055}/>
 <Rect x={2.32} y={1.69} w={.045} h={2.86} c="#b58950" z={.09}/><Oval x={2.85} y={1.31} rx={.06} c={C.ink} z={.10}/>
 <Panel x={-1.24} y={2.05} w={3.6} h={2.28} c="#f6d39b" z={.05} line={.09}/>
 <Rect x={-1.24} y={2.05} w={3.45} h={.06} c="#9a603e" z={.075}/><Rect x={-1.24} y={2.64} w={3.45} h={.06} c="#9a603e" z={.075}/>
 {Array.from({length:9},(_,i)=><group key={i} position={[-2.76+i*.38,2.35,.11]}><Panel x={0} y={0} w={.24} h={.37} c={['#bd5750','#e7b84d','#508392','#a65c85','#71a86d'][i%5]} line={.025}/><Rect x={0} y={.08} w={.17} h={.09} c="#fff1c4" z={.03}/></group>)}
 {Array.from({length:8},(_,i)=><group key={i} position={[-2.72+i*.45,1.71,.11]}><Panel x={0} y={0} w={.29} h={.44} c={['#81a66c','#ebaa58','#cb6f5f','#6c9fbc'][i%4]} line={.025}/><Rect x={0} y={-.07} w={.23} h={.13} c="#fff1d3" z={.03}/></group>)}
 <Panel x={-1.24} y={.86} w={3.72} h={.41} c="#9c603a" z={.15} line={.065}/>
 <Panel x={0} y={4.33} w={3.60} h={.81} c="#efbd67" z={.1} line={.065}/><ShopSign x={0} y={4.33} z={.145}/>
 <Poly points={[[-3.89,4.94],[3.89,4.94],[3.14,5.71],[-3.28,5.71]]} c={C.ink} z={.17}/>
 <Poly points={[[-3.72,5.03],[3.72,5.03],[3.02,5.61],[-3.17,5.61]]} c="#bc5d58" z={.18}/>
 {Array.from({length:15},(_,i)=><Capsule key={i} a={[-3.56+i*.51,5.06]} b={[-3.04+i*.42,5.58]} width={.032} c="#753d49" z={.19}/>)}
 <Poly points={[[-3.73,3.22],[.80,3.22],[.6,3.73],[-3.42,3.73]]} c={C.ink} z={.16}/>
 {Array.from({length:8},(_,i)=><Poly key={i} points={[[-3.62+i*.54,3.31],[-3.09+i*.54,3.31],[-2.91+i*.49,3.64],[-3.40+i*.49,3.64]]} c={i%2?'#f7e0bc':'#c65f59'} z={.18}/>)}
 <Capsule a={[1.4,3.55]} b={[1.4,3.9]} width={.061} c={C.ink} z={.15}/><Oval x={1.4} y={3.54} rx={.23} ry={.14} c="#ffdc87" z={.17}/>
 <Panel x={-3.45} y={.36} w={.45} h={.60} c="#a96944" z={.12}/><Oval x={-3.58} y={.84} rx={.18} ry={.45} angle={.55} c="#356b4f" z={.13}/><Oval x={-3.34} y={.84} rx={.18} ry={.47} angle={-.55} c="#498552" z={.13}/>
 <Panel x={0} y={.13} w={7.42} h={.22} c="#8d8e92" z={.18}/>
 </group>
 <Rect x={0} y={-.18} w={40} h={1.4} c="#a0a0a2" z={-.35}/>
 {Array.from({length:11},(_,i)=><Rect key={i} x={-10+i*2.1} y={-.18} w={.04} h={1.4} c="#5c646f" z={-.29}/>)}
 <Rect x={0} y={-.83} w={40} h={.11} c={C.ink} z={-.27}/>
 <Rect x={0} y={-4} w={40} h={6.3} c="#4e6376" z={-.25}/>
 {Array.from({length:10},(_,i)=><group key={i}><Oval x={-10+i*2.2} y={-1.1-(i%3)*1.0} rx={.61+(i%3)*.13} ry={.11} c="#68879c" opacity={.65} z={-.20}/><Oval x={-10+i*2.2} y={-1.1-(i%3)*1.0} rx={.38} ry={.045} c="#a6b9ca" opacity={.50} z={-.19}/></group>)}
 </>}

function Tree({x,y=0,scale=1,z=-.9}){return <group position={[x,y,z]} scale={scale}><Capsule a={[0,0]} b={[0,3.1]} width={.34} c={C.ink}/><Capsule a={[0,.1]} b={[0,3.1]} width={.21} c="#916f45" z={.01}/>{[[-.64,2.9,1],[.48,3.03,.99],[0,3.8,1.03]].map(([x,y,r],i)=><group key={i}><Oval x={x} y={y} rx={r} ry={r*.78} c={C.ink} z={.03+i*.02}/><Oval x={x} y={y} rx={r-.055} ry={r*.78-.055} c={['#548e68','#78b17a','#629a6f'][i]} z={.04+i*.02}/></group>)}</group>}
export function Forest({effect='none'}={}){const dark=effect==='rain',sky=dark?'#36516a':'#a9ded8';return <>
 <Sky c={sky}/><Rect x={0} y={6} w={40} h={12} c={sky} z={-2}/>
 <Poly points={[[-20,1],[-20,3.8],[-14,5.1],[-9,4.4],[-5,5.6],[0,4.2],[6,5.4],[12,4.3],[20,5],[20,0]]} c={dark?'#345b60':'#7db3a3'} z={-1.9}/>
 {[-9,-6,-3,1,4,7,10].map((x,i)=><Tree key={i} x={x} y={.55} scale={.85+(i%3)*.19} z={-.9+i*.02}/>)}
 <Panel x={0} y={-.19} w={40} h={1.36} c="#c5b48a" z={-.4} line={.05}/><Rect x={0} y={-3.5} w={40} h={5.1} c="#638d73" z={-.35}/>
 {Array.from({length:12},(_,i)=><group key={i} position={[-10+i*1.8,-1.2-(i%2)*1.5,-.28]}><Capsule a={[0,0]} b={[-.17,.24]} width={.05} c="#365c4c"/><Capsule a={[0,0]} b={[.18,.28]} width={.05} c="#365c4c"/><Oval x={.16} y={.29} rx={.09} c="#ecc46b"/></group>)}
 </>}
export function Room(){return <>
 <Sky c="#efd6aa"/><Rect x={0} y={5} w={40} h={11} c="#efd6aa" z={-2}/>
 {Array.from({length:26},(_,i)=><Rect key={i} x={-12+i*.95} y={3.2} w={.039} h={6.5} c="#c8a87d" z={-1.8}/>)}
 <Panel x={-2.7} y={3.20} w={2.25} h={2.0} c="#86b9d0" z={-.9} line={.09}/><Rect x={-2.7} y={3.20} w={.075} h={2.0} c={C.ink} z={-.87}/><Rect x={-2.7} y={3.20} w={2.25} h={.075} c={C.ink} z={-.87}/>
 <Panel x={2.6} y={1.70} w={1.57} h={2.72} c="#ba7857" z={-.8} line={.075}/><Panel x={2.6} y={2.08} w={1.15} h={1.22} c="#d8a974" z={-.76} line={.035}/><Oval x={2.10} y={1.49} rx={.068} c={C.ink} z={-.73}/>
 <Panel x={.35} y={3.85} w={1.19} h={.90} c="#fff3ce" z={-.75} line={.07}/><Oval x={.35} y={3.85} rx={.20} c="#db976e" z={-.71}/><Poly points={[[-.10,3.55],[.80,3.55],[.35,4.10]]} c="#6c927b" z={-.70}/>
 <Panel x={-4.25} y={1.15} w={1.45} h={.23} c="#b77e57" z={-.3} line={.06}/><Panel x={-4.73} y={.58} w={.15} h={1.03} c="#a96c4c" z={-.3}/><Panel x={-3.77} y={.58} w={.15} h={1.03} c="#a96c4c" z={-.3}/>
 <Panel x={0} y={.35} w={40} h={.14} c="#7c5945" z={-.4} line={.02}/><Rect x={0} y={-2.2} w={40} h={5} c="#b99072" z={-.38}/>
 {Array.from({length:8},(_,i)=><Rect key={i} x={0} y={-.2-i*.55} w={40} h={.035} c="#987359" z={-.35}/>)}
 <Panel x={0} y={-1.3} w={4.9} h={1.05} c="#6e9e92" z={-.3} line={.035}/><Rect x={0} y={-1.3} w={4.55} h={.76} c="#d1c49c" z={-.27}/><Rect x={0} y={-1.3} w={4.2} h={.50} c="#c2856e" z={-.26}/>
 </>}
export function School(){return <>
 <Sky c="#8ccedf"/><Rect x={0} y={6} w={40} h={12} c="#8ccedf" z={-2}/>
 <Panel x={0} y={2.58} w={11.8} h={4.75} c="#e8c883" z={-1.2} line={.08}/>
 <Poly points={[[-6.3,4.91],[6.3,4.91],[5.4,5.75],[-5.5,5.75]]} c={C.ink} z={-1.11}/><Poly points={[[-6.1,5.02],[6.08,5.02],[5.32,5.63],[-5.4,5.63]]} c="#9b6559" z={-1.10}/>
 <Panel x={0} y={1.75} w={1.75} h={3.0} c="#528f99" z={-1} line={.08}/><Rect x={0} y={1.75} w={.055} h={3.0} c={C.ink} z={-.97}/>
 {[-4.2,-2.2,2.2,4.2].map(x=><group key={x}><Panel x={x} y={2.65} w={1.35} h={1.5} c="#9bc4cb" z={-1} line={.07}/><Rect x={x} y={2.65} w={.055} h={1.5} c={C.ink} z={-.97}/><Rect x={x} y={2.65} w={1.35} h={.055} c={C.ink} z={-.97}/></group>)}
 <Panel x={0} y={4.15} w={2.8} h={.48} c="#f6dfab" z={-.99} line={.055}/><Rect x={0} y={4.15} w={1.60} h={.08} c="#aa765a" z={-.96}/>
 <Tree x={-6.8} y={.6} scale={.86}/><Tree x={6.8} y={.6} scale={.9}/><Rect x={0} y={-.19} w={40} h={1.4} c="#b0afaa" z={-.4}/><Rect x={0} y={-.84} w={40} h={.1} c={C.ink} z={-.35}/><Rect x={0} y={-3} w={40} h={4.4} c="#82a086" z={-.34}/>
 </>}
