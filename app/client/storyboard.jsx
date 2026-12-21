import React,{useMemo,useState} from 'react';
import {artStyleInfo} from '../shared/art-styles.mjs';
import {researchIsStale,safeSource} from '../shared/planning.mjs';
import {Icon} from './icons.jsx';

const label=v=>v.replaceAll('-',' ');
const time=s=>Number(s).toFixed(1)+'s';
export function ResearchNotes({project}){
 const r=project.initialResearch;if(!r)return null;
 return <section className="panel section-stack research-notes">
  <div className="line wrap"><h3>Story research & direction</h3><span className="tag">{r.storyType}</span></div>
  <div className="line wrap"><small>{r.mode==='research'?'Web research requested · links from provider search, unchecked':'Premise-based AI development · no live web research'}</small>{researchIsStale(project)&&<span className="tag bad">Input changed since research</span>}</div>
  <p>{r.summary}</p><h4>Visual direction</h4><p>{r.visualDirection}</p>
  {r.findings.length>0&&<details><summary>{r.findings.length} research / creative notes</summary><div className="section-stack">{r.findings.map((f,i)=><div className="subcard" key={i}><span className="tag">{f.kind}</span><p>{f.claim}</p>{f.sources.filter(safeSource).map(url=><a className="break" key={url} href={url} target="_blank" rel="noopener noreferrer">{url}</a>)}</div>)}</div></details>}
  <small>Check factual claims independently. These are planning notes, not verified historical sources or generated media.</small>
 </section>;
}
export function SceneDetails({scene}){
 const actorName=id=>scene.actors.find(a=>a.id===id)?.name||(id==='narrator'?'Narrator':id);
 const actions=[...scene.actions].sort((a,b)=>a.start-b.start),cues=[...scene.cues].sort((a,b)=>a.start-b.start);
 return <div className="section-stack storyboard-details">
  <div className="storyboard-facts"><span><small>Environment</small><b>{label(scene.environment)}</b></span><span><small>Camera</small><b>{label(scene.camera)}</b></span><span><small>Effect</small><b>{label(scene.effect)}</b></span><span><small>Duration</small><b>{time(scene.duration)}</b></span></div>
  <div><small className="storyboard-label">Cast</small>{scene.actors.length?<div className="storyboard-chips">{scene.actors.map(a=><span key={a.id} className="storyboard-chip"><i style={{background:a.color}}/>{a.name} · {a.old?'older':'younger'} · {a.scale.toFixed(2)}× · {a.prop==='bag'?'bag':'no prop'}</span>)}</div>:<small className="empty">No cast planned.</small>}</div>
  <div><small className="storyboard-label">Actions</small>{actions.length?<ul className="storyboard-lines">{actions.map(a=><li key={a.id}><small>{time(a.start)} – {time(a.start+a.duration)}</small><span><b>{actorName(a.subject)}</b> {label(a.kind)}{['walk','run','wave','point','turn'].includes(a.kind)?' '+a.direction:''}{['walk','run'].includes(a.kind)?' → X '+a.targetX:''}</span></li>)}</ul>:<small className="empty">No movement planned.</small>}</div>
  <div><small className="storyboard-label">Narration & dialogue</small>{cues.length?<ul className="storyboard-lines">{cues.map(c=><li key={c.id}><small>{time(c.start)} – {time(c.start+c.duration)}</small><span><b>{actorName(c.speaker)}</b> {c.text}</span></li>)}</ul>:<small className="empty">No speech planned.</small>}</div>
  {scene.caption&&<small><b>Caption:</b> {scene.caption}</small>}
 </div>;
}
function SceneActions({scene,productionApproved,busy,job,canReview,onRegenerate,onReview}){
 const [instruction,setInstruction]=useState('');
 const running=['queued','running','paused'].includes(job?.state);
 return <div className="subcard section-stack storyboard-regen">
  <div className="line wrap"><b>Scene actions</b><small>{productionApproved?'Approved in Scene Production · new actions need approval again':'Approve in Scene Production once the actions are final'}</small></div>
  <div className="storyboard-regen-row">
   <input aria-label="Refinement instruction" placeholder="Optional for Refine, e.g. slower walk, pause before the line" value={instruction} onChange={e=>setInstruction(e.target.value)}/>
   <button disabled={busy||running} onClick={()=>onRegenerate(scene.id,'')}>Regenerate</button>
   <button disabled={busy||running||!instruction.trim()} onClick={()=>onRegenerate(scene.id,instruction.trim())}>Refine</button>
   {job&&<span className="tag">{running?job.stage:job.state}</span>}
   {canReview&&<button className="small primary" disabled={busy} onClick={()=>onReview(job)}>Review new actions</button>}
  </div>
  {job&&['failed','cancelled','interrupted','limit'].includes(job.state)&&<small>{job.detail}</small>}
 </div>;
}
export function Storyboard({project,sceneId,onSelect,onApprove,onCreative,onProduce,onRegenerate,onReview,regenerationJob=null,busy=false,review=false}){
 const [local,setLocal]=useState(''),scenes=project.storyboard&&!review?project.storyboard.scenes:project.scenes;
 const selected=scenes.find(s=>s.id===(onSelect?sceneId:local))||scenes[0];
 const choose=id=>onSelect?onSelect(id):setLocal(id);
 const offsets=useMemo(()=>{let offset=0;return scenes.map(s=>{const from=offset;offset+=s.duration;return from})},[scenes]);
 if(!selected)return <p className="empty">No scenes planned yet.</p>;
 const locked=!!project.storyboard&&!review;
 const canReview=!!regenerationJob?.result?.hasCandidate&&regenerationJob.result.revision===project.revision&&regenerationJob.result.sceneId===selected.id;
 return <div className="section-stack storyboard">
  {!review&&<section className="panel storyboard-status">
   <div><b>{locked?'Approved storyboard':'Draft storyboard'}</b> <small>{scenes.length} scenes · {time(scenes.reduce((n,s)=>n+s.duration,0))} · {artStyleInfo(project).label}</small><p>{locked?'Scene generation uses this saved snapshot.':'Review each scene, then approve the storyboard.'}</p></div>
   <div className="line wrap"><button onClick={onCreative}>Back to Creative Studio</button>{!locked&&<button className="primary" disabled={busy} onClick={onApprove}>Approve storyboard</button>}{locked&&<button className="primary" onClick={()=>onProduce(selected.id)}>Continue to production <Icon name="arrow" size={16}/></button>}</div>
  </section>}
  <div className="storyboard-layout">
   <div className="panel storyboard-scenes"><small className="storyboard-label">Scene sequence</small>{scenes.map((s,i)=><button key={s.id} type="button" className={'storyboard-scene'+(selected.id===s.id?' selected':'')} aria-pressed={selected.id===s.id} onClick={()=>choose(s.id)}><span className="scene-index">{i+1}</span><span><strong>{s.title}</strong><small>{time(offsets[i])} – {time(offsets[i]+s.duration)} · {s.actors.length} cast · {s.actions.length} actions</small></span></button>)}</div>
   <section className="panel section-stack storyboard-info">
    <div className="line wrap"><h3>{selected.title}</h3><span className="tag">{time(selected.duration)}</span></div>
    <SceneDetails scene={selected}/>
    {!review&&locked&&<SceneActions scene={selected} productionApproved={!!project.scenes.find(s=>s.id===selected.id)?.approved} busy={busy} job={regenerationJob} canReview={canReview} onRegenerate={onRegenerate} onReview={onReview}/>}
   </section>
  </div>
 </div>;
}
