import React from 'react';
import {Rect,Oval,Poly,Capsule,ArtworkTreatmentContext} from './art.jsx';
import {defaultTreatment} from './art-treatment.mjs';
const pairs=points=>Array.from({length:points.length/2},(_,i)=>[points[i*2],points[i*2+1]]);
export function Shape({shape:{type,color:c,points:p,width},z}){
 if(type==='rect')return <Rect x={(p[0]+p[2])/2} y={(p[1]+p[3])/2} w={Math.abs(p[2]-p[0])} h={Math.abs(p[3]-p[1])} c={c} z={z}/>;
 if(type==='ellipse')return <Oval x={p[0]} y={p[1]} rx={Math.abs(p[2])} ry={Math.abs(p[3])} c={c} z={z}/>;
 if(type==='polygon')return <Poly points={pairs(p)} c={c} z={z}/>;
 return <>{pairs(p).slice(1).map((b,i)=><Capsule key={i} a={pairs(p)[i]} b={b} width={width} c={c} z={z}/>)}</>;
}
function Glow({shape:{type,color,points:p},z}){
 const corners=type==='ellipse'?[[p[0]-p[2],p[1]-p[3]],[p[0]+p[2],p[1]+p[3]]]:pairs(p),xs=corners.map(a=>a[0]),ys=corners.map(a=>a[1]);
 const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2,r=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))/2;
 return <>{[3.2,2.3,1.6].map(k=><Oval key={k} x={x} y={y} rx={r*k} c={color} opacity={.11} z={z}/>)}</>;
}
export function Props({models=[],props=[]}){
 return props.map((p,n)=>{const model=models.find(m=>m.id===p.model);if(!model)return null;
  return <group key={n} position={[p.x,p.y,(p.front?1.6:-.15)+n*.05]} scale={[p.scale,p.scale,1]}>{model.shapes.map((s,i)=>{const z=i*.0007;
   // Lit shapes keep their own colour, so a lamp stays warm in grey artwork styles.
   return s.glow?<ArtworkTreatmentContext.Provider key={i} value={defaultTreatment}><Glow shape={s} z={z}/><Shape shape={s} z={z+.0003}/></ArtworkTreatmentContext.Provider>:<Shape key={i} shape={s} z={z}/>})}</group>});
}
