import React,{useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {ArtworkTreatmentContext,Poly,Oval,Rect,Capsule,Tree,House} from './art.jsx';
import {artTreatment} from './art-treatment.mjs';
import * as Bold from './bold-art.jsx';

// Same original geometry with explicitly authored color/line/texture treatments.
// Side houses and foliage frame the central store without changing staging, paths or feet.
function VillageFraming(){return <>
 <House x={-6.9} y={.46} w={4.6} h={3.2} z={-1.22} c="#afbda4" roof="#b47c68"/>
 <House x={6.95} y={.46} w={4.3} h={3.1} z={-1.23} c="#b4baa5" roof="#b47c68"/>
 <Tree x={-5.3} y={.55} scale={1.35} z={-.64}/><Tree x={5.65} y={.55} scale={1.12} z={-.66}/>
 <Rect x={-5.7} y={.33} w={3.1} h={.10} c="#9b8b70" z={-.28}/>
 {[-6.6,-5.9,-5.2,4.5,5.2,5.9,6.6].map((x,i)=><group key={x} position={[x,.56,-.26]}><Capsule a={[0,0]} b={[-.13,.28]} width={.05} c="#41694e"/><Capsule a={[0,0]} b={[.15,.25]} width={.05} c="#41694e"/><Oval x={-.12} y={.27} rx={.075} c={i%2?'#bb805e':'#d8ba65'}/></group>)}
 </>}

const environments={village:Bold.Village,room:Bold.Room,forest:Bold.Forest,school:Bold.School};
export function VariantEnvironment({style,scene}){
 const Environment=environments[scene.environment]||Bold.Village;
 return <ArtworkTreatmentContext.Provider value={artTreatment(style,'environment')}>
  <Environment effect={scene.effect}/>
  {scene.environment==='village'&&<VillageFraming/>}
  {(style==='graphic-novel'||style==='monochrome')&&<group position={[0,0,.2]}>
   <Poly points={[[-12,-.83],[-9,-.83],[-4,-2.2],[-8,-2.2]]} c="#34494b"/>
   <Poly points={[[2.7,-.83],[5.1,-.83],[11,-2.8],[7.3,-2.8]]} c="#34494b"/>
   {scene.effect==='rain'&&<Oval x={-1.8} y={-1.35} rx={.63} ry={.05} c="#a6b9ca" opacity={.42} z={.005}/>}
  </group>}
 </ArtworkTreatmentContext.Provider>
}
export function VariantPerson({style,...props}){
 return <ArtworkTreatmentContext.Provider value={artTreatment(style,'actor')}><Bold.StickPerson {...props}/></ArtworkTreatmentContext.Provider>;
}
// Draw a fixed, seeded paper grain/hatching tile locally, not an imported texture.
// The static texture doesn't jitter when frames are rendered out of order.
export function PaperGrain(){
 const tile=useMemo(()=>{
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');let seed=3927;
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const p=ctx.createImageData(128,128);
  for(let i=0;i<p.data.length;i+=4){const v=95+Math.round(next()*85);p.data[i]=v;p.data[i+1]=v-8;p.data[i+2]=v-18;p.data[i+3]=Math.round(next()*64)}
  ctx.putImageData(p,0,0);ctx.strokeStyle='rgba(83,64,45,.15)';ctx.lineWidth=.6;
  for(let i=0;i<145;i++){const x=next()*128,y=next()*128,l=1+next()*5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l,y-l*.68);ctx.stroke()}
  return 'url("'+c.toDataURL('image/png')+'")';
 },[]);
 return <AbsoluteFill style={{pointerEvents:'none',backgroundImage:tile,backgroundSize:'128px 128px'}}/>;
}
