import React,{useMemo,useState} from 'react';
import {candidateChanges,applyCandidateChanges} from '../shared/candidates.mjs';
import {Dialog} from './dialog.jsx';
import {Preview} from './scene.jsx';
export function CandidateReview({job,project,assets,close,apply,busy,stale}){
 const changes=useMemo(()=>candidateChanges(project,job.result.candidate),[project,job]);
 const [selected,setSelected]=useState([]);
 const preview=useMemo(()=>{if(!selected.length)return {};try{return {project:applyCandidateChanges(project,job.result.candidate,selected)}}catch(e){return {error:e.message}}},[project,job,selected]);
 return <Dialog title="Review AI candidate" close={close} wide><p>Compare the saved revision and select the changes you accept. Unselected changes remain untouched. Replaced speech may require a new recording.</p>
 {stale&&<p className="error">The project has changed since generation. Close and regenerate from the latest saved revision.</p>}
 <div className="line wrap"><button onClick={()=>setSelected(changes.map(c=>c.id))}>Select all</button><button onClick={()=>setSelected([])}>Clear selection</button><span>{selected.length} of {changes.length} selected</span></div>
 {!changes.length&&<p>No content changes were proposed.</p>}
 {changes.map(c=><div className="subcard" key={c.id}><label className="checkbox"><input type="checkbox" checked={selected.includes(c.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,c.id]:old.filter(id=>id!==c.id))}/><strong>{c.label}</strong></label><details><summary>Compare before and after</summary><div className="candidate-compare"><div><h4>Current</h4><pre>{JSON.stringify(c.before,null,2)}</pre></div><div><h4>Proposed</h4><pre>{JSON.stringify(c.after,null,2)}</pre></div></div></details></div>)}
 {preview.error&&<p className="error">{preview.error} — select dependent changes together or remove the conflicting change.</p>}
 {preview.project&&!stale&&<><h3>Preview selected changes</h3><Preview project={preview.project} assets={assets} full/></>}
 <div className="line"><button onClick={close}>Cancel</button><button className="primary" disabled={busy||stale||!preview.project} onClick={()=>apply(selected)}>Accept selected changes</button></div></Dialog>
}
