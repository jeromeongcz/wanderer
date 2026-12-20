import React,{useEffect,useState} from 'react';
import {request} from './api.mjs';
import {processes} from '../shared/domain.mjs';
import {Field,SelectField} from './scene.jsx';
const providerIds=['Codex','Claude Code','OpenRouter Free'];
const notes={Codex:'Installed Codex CLI, signed in with ChatGPT. No API-key billing.','Claude Code':'Supported Claude Agent SDK and a locally verified Claude Pro or Max subscription.','OpenRouter Free':'Only verified free text routes. Set OPENROUTER_API_KEY on the local host.'};
export function Providers({state,refresh,report}){
 const [routes,setRoutes]=useState(state.routes),[busy,setBusy]=useState(false);
 useEffect(()=>setRoutes(state.routes),[JSON.stringify(state.routes)]);
 const act=async(fn)=>{setBusy(true);try{await fn();await refresh()}catch(e){report(e.message,true)}finally{setBusy(false)}};
 function pick(route,change,allowInherit=false){
 const p=route?.provider||'',models=state.catalogs[p]||[],model=models.find(m=>m.id===route?.model);
 return <div className="route-pick"><SelectField label="Provider" value={p} onChange={v=>change(v?{provider:v,model:'',reasoning:'default'}:null)} options={[{value:'',label:allowInherit?'Inherit default':'Not configured'},...providerIds]}/>
 {p&&<><SelectField label="Model" value={route.model||''} onChange={v=>change({...route,model:v,reasoning:'default'})} options={[{value:'',label:models.length?'Select model':'Discover models first'},...models.map(m=>({value:m.id,label:m.label||m.id}))]}/><SelectField label="Reasoning" value={route.reasoning} onChange={v=>change({...route,reasoning:v})} options={model?.reasoning??['default']}/></>}</div>
 }
 return <div className="section-stack"><div className="cards three">{providerIds.map(p=><div className="panel section-stack" key={p}><div className="line"><h3>{p}</h3><span className={'tag '+(state.catalogs[p]?.length?'good':'')}>{state.catalogs[p]?.length?state.catalogs[p].length+' models':'Not checked'}</span></div><p>{notes[p]}</p>{state.limits.includes(p)&&<p className="error">Usage limit reported</p>}<button disabled={busy||state.jobs.some(j=>j.key==='catalog:'+p&&['running','queued'].includes(j.state))} onClick={()=>act(()=>request('/providers/catalog',{provider:p}))}>Check connection / discover models</button></div>)}</div><section className="panel section-stack"><h2>Global default</h2>{pick(routes.default,r=>setRoutes({...routes,default:r}))}<p className="muted">Model and reasoning options come from the installed provider. No automatic fallback.</p></section><section className="panel section-stack"><h2>Per-process overrides</h2>{processes.map(p=><div className="subcard" key={p}><strong>{p.replaceAll('-',' ')}</strong>{pick(routes.overrides[p]??null,r=>setRoutes({...routes,overrides:{...routes.overrides,[p]:r}}),true)}</div>)}<button className="primary" disabled={busy} onClick={()=>act(async()=>{await request('/settings/routes',routes,'PUT');report('AI routes saved. Applies to future jobs only.')})}>Save AI settings</button></section></div>
}
