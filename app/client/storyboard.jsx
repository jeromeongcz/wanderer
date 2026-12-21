import React,{useMemo,useState} from 'react';
import {Preview} from './scene.jsx';
import {artStyleInfo} from '../shared/art-styles.mjs';
import {researchIsStale,safeSource} from '../shared/planning.mjs';
import {durationOf} from '../shared/domain.mjs';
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
function CastSummary({scene}){
 return scene.actors.length?<div className="storyboard-cast">{scene.actors.map(a=><div key={a.id} className="storyboard-actor"><i style={{background:a.color}}/><div><strong>{a.name}</strong><small>{a.old?'Older':'Younger'} · {a.scale.toFixed(2)}× · {a.prop==='bag'?'Bag':'No prop'}</small></div></div>)}</div>:<p className="empty">No cast planned.</p>;
}
function SceneDetails({scene}){
 const actorName=id=>scene.actors.find(a=>a.id===id)?.name||(id==='narrator'?'Narrator':id);
 const actions=[...scene.actions].sort((a,b)=>a.start-b.start),cues=[...scene.cues].sort((a,b)=>a.start-b.start);
 return <div className="section-stack storyboard-details">
  <div className="form-grid"><div><small>Environment</small><b>{label(scene.environment)}</b></div><div><small>Camera</small><b>{label(scene.camera)}</b></div><div><small>Effect</small><b>{label(scene.effect)}</b></div><div><small>Duration</small><b>{time(scene.duration)}</b></div></div>
  <h4>Character appearance</h4><CastSummary scene={scene}/>
  <h4>Planned actions</h4>{actions.length?<div className="storyboard-beats">{actions.map(a=><div key={a.id}><small>{time(a.start)} – {time(a.start+a.duration)}</small><span><b>{actorName(a.subject)}</b> · {label(a.kind)}{['walk','run','wave','point','turn'].includes(a.kind)?' '+a.direction:''}{['walk','run'].includes(a.kind)?' → X '+a.targetX:''}</span></div>)}</div>:<p className="empty">No movement planned.</p>}
  <h4>Narration & dialogue</h4>{cues.length?<div className="storyboard-beats">{cues.map(c=><div key={c.id}><small>{time(c.start)} – {time(c.start+c.duration)}</small><span><b>{actorName(c.speaker)}</b> · {c.text}</span></div>)}</div>:<p className="empty">No speech planned.</p>}
  {scene.caption&&<p><b>Caption:</b> {scene.caption}</p>}
 </div>;
}
export function Storyboard({project,assets=[],sceneId,onSelect,onApprove,onCreative,onProduce,busy=false,review=false,editor=null}){
 const [local,setLocal]=useState(''),scenes=project.storyboard&&!review?project.storyboard.scenes:project.scenes;
 const selected=scenes.find(s=>s.id===(onSelect?sceneId:local))||scenes[0];
 const choose=id=>onSelect?onSelect(id):setLocal(id);
 const offsets=useMemo(()=>{let offset=0;return scenes.map(s=>{const from=offset;offset+=s.duration;return from})},[scenes]);
 if(!selected)return <p className="empty">No scenes planned yet.</p>;
 const locked=!!project.storyboard&&!review;
 return <div className="section-stack storyboard">
  {!review&&<div className="page-heading"><div><h2>Storyboard</h2><p>{scenes.length} scenes · {time(scenes.reduce((n,s)=>n+s.duration,0))} · {artStyleInfo(project).label}</p></div><span className={'tag '+(locked?'good':'')}>{locked?'Approved storyboard':'Draft storyboard'}</span></div>}
  {!review&&<section className="panel line wrap"><div><b>{locked?'Approved storyboard is the production reference':'Review the scene plan before production'}</b><p>{locked?'Scene generation uses this saved snapshot. Production edits do not rewrite it.':project.approved?'Check the visuals, cast, actions and narration for each scene.':'Approve the creative plan first, then approve the storyboard.'}</p></div><div className="line wrap">{!project.approved&&<button onClick={onCreative}>Back to Creative Studio</button>}{!locked&&<button className="primary" disabled={!project.approved||busy} onClick={onApprove}>Approve storyboard</button>}{locked&&<button className="primary" onClick={()=>onProduce(selected.id)}>Open scene production <Icon name="arrow" size={16}/></button>}</div></section>}
  <div className="storyboard-layout"><div className="panel section-stack storyboard-scenes"><h3>Scene sequence</h3>{scenes.map((s,i)=><button key={s.id} type="button" className={'storyboard-scene'+(selected.id===s.id?' selected':'')} aria-pressed={selected.id===s.id} onClick={()=>choose(s.id)}><span className="scene-index">{i+1}</span><span><strong>{s.title}</strong><small>{time(offsets[i])} – {time(offsets[i]+s.duration)}</small><small>{s.environment} · {s.actors.length} cast · {s.actions.length} actions · {s.cues.length} cues</small></span><Icon name="chevron" size={15}/></button>)}</div>
   <section className="panel section-stack storyboard-preview"><div className="line wrap"><h3>{selected.title}</h3><span className="tag">{time(selected.duration)}</span></div><Preview key={selected.id} project={{...project,storyboard:undefined,scenes:[selected]}} assets={assets}/><small>Live storyboard preview · scrub or play the planned actions.</small>{!review&&locked&&<button onClick={()=>onProduce(selected.id)}>Generate / edit this scene <Icon name="arrow" size={16}/></button>}</section>
   <section className="panel section-stack storyboard-info"><h3>Scene plan</h3><SceneDetails scene={selected}/></section>
  </div>
  {!review&&editor&&<section className="storyboard-editor"><h3>Approve and edit scenes</h3>{editor}</section>}
 </div>;
}
