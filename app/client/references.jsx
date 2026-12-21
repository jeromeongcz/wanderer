import React,{useState} from 'react';
import {Preview} from './scene.jsx';
import {Icon} from './icons.jsx';
import {referencesOf,isApproved,pendingReferences} from '../shared/references.mjs';
import {blankScene,makeActor} from '../shared/domain.mjs';

const groups=[['character','Characters'],['environment','Environments'],['object','Objects'],['effect','Effects']];
function sheet(project,ref,look){
 const scene={...blankScene('reference',ref.name,2),actions:[],cues:[],caption:''},actor=fields=>({...makeActor(),x:0,...fields});
 if(ref.type==='character'){const {design,...fields}=look;Object.assign(scene,{environment:'room',actors:[actor({...fields,id:ref.id})]});if(design)project={...project,characters:[...(project.characters??[]).filter(c=>c.id!==ref.id),{...design,id:ref.id}]}}
 else if(ref.model){Object.assign(scene,{environment:'room',actors:[],props:[{model:ref.model,x:0,y:0,scale:1,front:false}]});if(look.shapes)project={...project,models:project.models.map(m=>m.id===ref.model?{...m,shapes:look.shapes}:m)}}
 else if(ref.type==='object')Object.assign(scene,{environment:'room',actors:[actor({prop:ref.id})]});
 else if(ref.type==='effect')Object.assign(scene,{environment:project.storyboard.scenes.find(s=>s.effect===ref.id).environment,effect:ref.id,actors:[]});
 else Object.assign(scene,{environment:ref.id,actors:[]});
 return {...project,storyboard:undefined,initialResearch:undefined,scenes:[scene]};
}
function Detail({project,reference:ref,assets,busy,job,onApprove,onDesign}){
 const [look,setLook]=useState(ref.look),[instruction,setInstruction]=useState('');
 const set=fields=>setLook(old=>({...old,...fields}));
 const character=ref.type==='character',designable=character||!!ref.model,running=['queued','running','paused'].includes(job?.state),changed=JSON.stringify(look)!==JSON.stringify(ref.look);
 return <section className="panel section-stack">
  <div className="line wrap"><h3>{ref.name}</h3><span className={'tag '+(isApproved(project,ref)?'good':'')}>{isApproved(project,ref)?'Approved':'Needs approval'}</span></div>
  <div style={{width:'100%',maxWidth:project.format==='9:16'?220:480}}><Preview project={sheet(project,ref,look)} assets={assets}/></div>
  {character&&<div className="storyboard-facts">
    <label><small>Shirt color</small><input type="color" value={look.color} onChange={e=>set({color:e.target.value})}/></label>
    <label><small>Size</small><input type="number" min="0.5" max="1.35" step="0.05" value={look.scale} onChange={e=>set({scale:Number(e.target.value)})}/></label>
    <label><small>Face variation</small><input type="number" min="0" max="999" value={look.seed} onChange={e=>set({seed:Number(e.target.value)})}/></label>
    <label><small>Object</small><select value={look.prop} onChange={e=>set({prop:e.target.value})}><option value="none">None</option><option value="bag">Bag</option></select></label>
    <label><small>Older</small><input type="checkbox" checked={look.old} onChange={e=>set({old:e.target.checked})}/></label>
   </div>}
  {designable&&<>
   <div className="storyboard-regen-row">
    <input aria-label="Design instruction" placeholder="Describe the look for AI, e.g. warm red shirt, small and young" value={instruction} onChange={e=>setInstruction(e.target.value)}/>
    <button disabled={busy||running} onClick={()=>onDesign(ref.key,instruction)}><Icon name="spark"/> Design with AI</button>
    {job&&<span className="tag">{running?job.stage:job.state}</span>}
    {job?.result?.look&&<button onClick={()=>setLook({...ref.look,...job.result.look})}>Use AI design</button>}
   </div>
   {job&&['failed','cancelled','interrupted','limit'].includes(job.state)&&<small>{job.detail}</small>}
  </>}
  <div className="line wrap"><button className="primary" disabled={busy||isApproved(project,ref)&&!changed} onClick={()=>onApprove('ref:'+ref.key,designable?look:undefined)}>Approve reference</button>{changed&&<small>Approving applies this design to every scene with {ref.name}.</small>}</div>
 </section>;
}
export function References({project,assets,busy,jobs=[],onApprove,onDesign,onStoryboard,onContinue}){
 const [key,setKey]=useState('');
 if(!project.storyboard)return <section className="panel section-stack"><h2>References</h2><p>Approve the storyboard first. Its characters, environments, objects and effects become the references.</p><div><button onClick={onStoryboard}>Open Storyboard</button></div></section>;
 const refs=referencesOf(project),pending=pendingReferences(project),selected=refs.find(r=>r.key===key)||pending[0]||refs[0];
 return <div className="section-stack storyboard">
  <section className="panel storyboard-status"><div><b>References</b> <small>{refs.length-pending.length} of {refs.length} approved</small><p>{pending.length?'Approve each one to open Scene Production. They keep every scene consistent.':'All references approved.'}</p></div><button className="primary" disabled={!!pending.length} onClick={onContinue}>Open Scene Production <Icon name="arrow" size={16}/></button></section>
  <div className="storyboard-layout">
   <div className="panel storyboard-scenes">{groups.map(([type,title])=>{const items=refs.filter(r=>r.type===type);return items.length?<React.Fragment key={type}><small className="storyboard-label">{title}</small>{items.map(r=><button key={r.key} type="button" className={'storyboard-scene'+(selected.key===r.key?' selected':'')} aria-pressed={selected.key===r.key} onClick={()=>setKey(r.key)}><span className="scene-index">{isApproved(project,r)?<Icon name="check" size={13}/>:'·'}</span><span><strong>{r.name}</strong><small>{isApproved(project,r)?'Approved':'Needs approval'}</small></span></button>)}</React.Fragment>:null})}</div>
   {selected&&<Detail key={selected.key+selected.signature} project={project} reference={selected} assets={assets} busy={busy} job={jobs.find(j=>j.scope?.refKey===selected.key)} onApprove={onApprove} onDesign={onDesign}/>}
  </div>
 </div>;
}
