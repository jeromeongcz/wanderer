import React,{useMemo,useState,useId} from 'react';
import {Player} from '@remotion/player';
import {artStyleInfo} from '../shared/art-styles.mjs';
import {Film} from '../../remotion/film.jsx';
import {motions,environments,effects,cameras,colors,makeActor,blankScene,dimensions,framesFor,validateProject,readiness} from '../shared/domain.mjs';
import {uid,importAudio,request} from './api.mjs';
import {attachRecording} from './workspace-state.mjs';
import {Icon} from './icons.jsx';
export function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
export function NumberField({label,value,onChange,min=0,max=120,step=.1}){return <Field label={label}><input type="number" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/></Field>}
export function SelectField({label,value,onChange,options}){return <Field label={label}><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=>typeof o==='string'?<option key={o} value={o}>{o}</option>:<option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>}
export function Preview({project,assets,full=false}){
 const valid=useMemo(()=>{try{return {p:validateProject(project)}}catch(e){return {error:e.message}}},[project]);
 const urls=useMemo(()=>Object.fromEntries(assets.map(a=>[a.id,a.url])),[assets]);
 const dimensions0=dimensions(project);
 if(valid.error)return <div className="preview-error"><Icon name="film" size={32}/><strong>Preview needs correction</strong><p>{valid.error}</p></div>;
 return <div className={'player-wrap '+(full?'wide':'')}><Player component={Film} inputProps={{project:valid.p,mediaUrls:urls}} durationInFrames={framesFor(valid.p)} fps={valid.p.fps} compositionWidth={dimensions0.width} compositionHeight={dimensions0.height} style={{width:'100%',maxHeight:full?'65vh':'55vh',aspectRatio:dimensions0.width+'/'+dimensions0.height}} controls loop showVolumeControls allowFullscreen/></div>
}
function ActionCard({action,scene,update,remove}){
 const movement=['walk','run'].includes(action.kind);
 return <div className="subcard"><div className="line"><strong>{action.kind}</strong><button className="danger ghost small" onClick={remove}>Remove</button></div><div className="form-grid">
 <SelectField label="Subject" value={action.subject} onChange={v=>update({subject:v})} options={scene.actors.map(a=>({value:a.id,label:a.name}))}/>
 <SelectField label="Motion" value={action.kind} onChange={v=>update({kind:v,...(['walk','run'].includes(v)?{targetX:action.targetX??0}:{})})} options={motions}/>
 <NumberField label="Start (s)" value={action.start} onChange={v=>update({start:v})} max={scene.duration}/>
 <NumberField label="Duration (s)" value={action.duration} onChange={v=>update({duration:v})} min={.05} max={scene.duration}/>
 {movement?<NumberField label="Destination X" value={action.targetX??0} onChange={v=>update({targetX:v})} min={-12} max={12}/>:['wave','point','talk','nod','shrug','blink','smile','sad','fear'].includes(action.kind)?<NumberField label="Intensity" value={action.intensity??1} onChange={v=>update({intensity:v})} min={0} max={1}/>:null}
 {['wave','point','turn'].includes(action.kind)&&<SelectField label="Direction" value={action.direction??'right'} onChange={v=>update({direction:v})} options={['left','right']}/>}
 </div></div>
}
function SpeechCueCard({cue:c,scene,assets,expanded,onToggle,onUpdate,onRemove,uploading,onUpload}){
 const detailId=useId(),speaker=scene.actors.find(a=>a.id===c.speaker)?.name||'Narrator',recording=assets.find(a=>a.id===c.assetId);
 const importing=uploading?.sceneId===scene.id&&uploading.target===c.id;
 const status=importing?'Importing…':recording?'Recording attached':c.assetId?'Missing recording':'Caption only';
 return <div className={'speech-cue'+(expanded?' expanded':'')}>
 <button type="button" className="speech-cue-toggle" aria-expanded={expanded} aria-controls={detailId} onClick={onToggle}>
  <span className="speech-cue-icon"><Icon name="audio" size={17}/></span>
  <span className="speech-cue-heading">
   <span className="speech-cue-name"><strong>{speaker}</strong><span className={'tag '+(recording?'good':'')}>{status}</span></span>
   <span className="speech-cue-timing">{c.start.toFixed(2)} – {(c.start+c.duration).toFixed(2)}s · {c.duration.toFixed(2)}s</span>
   <span className="speech-cue-text">{c.text.trim()||'No dialogue entered'}</span>
  </span>
  <span className="speech-cue-chevron"><Icon name="chevron" size={18}/></span>
 </button>
 <div id={detailId} className="speech-cue-details" hidden={!expanded}>{expanded&&<>
  <Field label="Exact dialogue / narration"><textarea value={c.text} rows={3} onChange={e=>onUpdate({text:e.target.value})}/></Field>
  <div className="form-grid">
   <SelectField label="Speaker" value={c.speaker} onChange={v=>onUpdate({speaker:v})} options={[{value:'narrator',label:'Narrator'},...scene.actors.map(a=>({value:a.id,label:a.name}))]}/>
   <NumberField label="Start (s)" value={c.start} onChange={v=>onUpdate({start:v})} max={scene.duration}/>
   <NumberField label="Duration (s)" value={c.duration} onChange={v=>onUpdate({duration:v})} min={.05} max={scene.duration}/>
   <NumberField label="Gain" value={c.volume} onChange={v=>onUpdate({volume:v})} max={2}/>
  </div>
  <SelectField label="Recording" value={c.assetId||''} onChange={v=>onUpdate({assetId:v||null,envelope:assets.find(a=>a.id===v)?.envelope??[]})} options={[{value:'',label:'Caption / visual rehearsal only'},...assets.map(a=>({value:a.id,label:a.name+' · '+a.duration.toFixed(1)+'s'}))]}/>
  {recording&&<small className="speech-recording-name">{recording.name} · {recording.duration.toFixed(2)}s recording</small>}
  {c.assetId&&!recording&&<p className="error">Recording is missing. Select or upload another recording.</p>}
  <label className="file-btn">⤒ {importing?'Importing…':'Upload recording'}<input type="file" accept=".wav,.mp3,.m4a,.flac,.ogg" disabled={uploading!==null} onChange={e=>onUpload(e.target.files?.[0])}/></label>
  {recording&&<audio controls preload="metadata" src={recording.url}/>}
  <div className="speech-cue-actions"><button type="button" className="danger ghost small" onClick={onRemove}>Remove cue</button></div>
 </>}</div>
 </div>;
}
export function AudioEditor({scene,change,assets,onRefresh,report}){
 const [uploading,setUploading]=useState(null),[expandedByScene,setExpandedByScene]=useState(()=>new Map());
 const expanded=expandedByScene.get(scene.id)||new Set();
 const setExpanded=fn=>setExpandedByScene(previous=>{const next=new Map(previous);next.set(scene.id,fn(previous.get(scene.id)||new Set()));return next});
 const toggle=id=>setExpanded(ids=>{const next=new Set(ids);if(next.has(id))next.delete(id);else next.add(id);return next});
 const update=(id,fields)=>change(s=>({cues:s.cues.map(c=>c.id===id?{...c,...fields}:c)}));
 function addCue(){const id=uid();change(s=>({cues:[...s.cues,{id,speaker:'narrator',text:'New narration',start:0,duration:Math.min(3,s.duration),assetId:null,volume:1}]}));setExpanded(ids=>new Set([...ids,id]))}
 function removeCue(id){change(s=>({cues:s.cues.filter(c=>c.id!==id)}));setExpanded(ids=>{const next=new Set(ids);next.delete(id);return next})}
 async function upload(file,id){if(!file)return;const expected=structuredClone(id==='music'?scene.music:scene.cues.find(c=>c.id===id));setUploading({sceneId:scene.id,target:id});try{const a=await importAudio(file);const applied=change(s=>attachRecording(s,id,expected,a));await onRefresh();report(applied?'Audio imported. Check its duration before approval.':'Audio imported to the library; its original target changed. Attach it manually.')}catch(e){report(e.message,true)}finally{setUploading(null)}}
 const visibleExpanded=scene.cues.filter(c=>expanded.has(c.id)).length,attached=scene.cues.filter(c=>assets.some(a=>a.id===c.assetId)).length;
 return <div className="section-stack"><div className="speech-cue-header"><div className="line wrap"><h3>Speech cues</h3><button type="button" className="small" onClick={addCue}>+ Add cue</button></div>
 <small>{scene.cues.length} {scene.cues.length===1?'cue':'cues'} · {attached} recordings attached</small>
 {scene.cues.length>0&&<div className="speech-cue-bulk"><button type="button" className="small ghost" disabled={visibleExpanded===scene.cues.length} onClick={()=>setExpanded(()=>new Set(scene.cues.map(c=>c.id)))}>Expand all</button><button type="button" className="small ghost" disabled={visibleExpanded===0} onClick={()=>setExpanded(()=>new Set())}>Collapse all</button></div>}
 </div>
 {!scene.cues.length&&<p className="empty">No speech cues yet. Add a narration or dialogue cue.</p>}
 <div className="speech-cue-list">{scene.cues.map(c=><SpeechCueCard key={c.id} cue={c} scene={scene} assets={assets} expanded={expanded.has(c.id)} onToggle={()=>toggle(c.id)} onUpdate={fields=>update(c.id,fields)} onRemove={()=>removeCue(c.id)} uploading={uploading} onUpload={file=>upload(file,c.id)}/>)}</div>
 <div className="subcard"><h3>Music & ambience</h3><SelectField label="Track" value={scene.music?.assetId||''} onChange={v=>change({music:v?{assetId:v,volume:.45}:null})} options={[{value:'',label:'No music'},{value:'builtin',label:'Original rainy home sound bed'},...assets.map(a=>({value:a.id,label:a.name}))]}/>{scene.music&&<NumberField label="Volume" value={scene.music.volume} onChange={v=>change({music:{...scene.music,volume:v}})} max={1}/>}<label className="file-btn">⤒ Upload music / ambience<input type="file" accept=".wav,.mp3,.m4a,.flac,.ogg" disabled={uploading!==null} onChange={e=>upload(e.target.files?.[0],'music')}/></label><small>Recorded speech drives an amplitude-based mouth animation. Caption word timings are estimated.</small></div>
 </div>
}

function Timeline({scene}){const rows=scene.actors.map(a=>({id:a.id,name:a.name,clips:scene.actions.filter(x=>x.subject===a.id).map(x=>({...x,label:x.kind,color:['walk','run'].includes(x.kind)?'motion':'gesture'}))}));rows.push({id:'speech',name:'Speech',clips:scene.cues.map(x=>({...x,label:x.text,color:'speech'}))},{id:'effect',name:'Effects',clips:scene.effect==='none'?[]:[{id:'wx',start:0,duration:scene.duration,label:scene.effect,color:'effect'}]});return <div className="timeline"><div className="line"><h3>Action timeline</h3><small>{scene.duration.toFixed(2)} seconds</small></div><div className="ruler">{Array.from({length:6},(_,i)=><span key={i}>{(scene.duration*i/5).toFixed(1)}s</span>)}</div>{rows.map(row=><div className="track" key={row.id}><b>{row.name}</b><div className="rail">{row.clips.map((c,i)=><span key={c.id} className={'clip '+c.color} title={c.label} style={{left:Math.max(0,100*c.start/scene.duration)+'%',width:Math.max(1,Math.min(100-100*c.start/scene.duration,100*c.duration/scene.duration))+'%',top:3+(i%2)*15}}>{c.label}</span>)}</div></div>)}</div>}
export function SceneEditor({project,change,assets,onRefresh,report,sceneId,setSceneId,onlyAudio=false,approve,busy,templates=[],onGenerateScene,onStoryboard,sceneGenerationJob,onReviewScene,onSceneJobAction,sceneRoute,dirty=false}){
 const [tab,setTab]=useState('motion');const scene=project.scenes.find(s=>s.id===sceneId)||project.scenes[0];
 const update=fields=>change(p=>{const target=p.scenes.find(s=>s.id===scene.id);if(!target)return null;const patch=typeof fields==='function'?fields(target):fields;if(!patch)return null;return {scenes:p.scenes.map(s=>s.id===scene.id?{...s,...patch,approved:false}:s)}});
 const updateActor=(id,fields)=>update(s=>({actors:s.actors.map(a=>a.id===id?{...a,...fields}:a)}));
 const addScene=()=>{const s=blankScene(uid(),'Scene '+(project.scenes.length+1),9);change({scenes:[...project.scenes,s]});setSceneId(s.id)};
 const selectedTab=onlyAudio?'audio':tab;
 const ready=readiness({...project,scenes:[scene]},assets);
 return <div className="editor-grid"><aside className="scene-nav panel"><div className="line"><h3>Scenes</h3><button className="icon" title="Add scene" onClick={addScene}><Icon name="plus"/></button></div>{project.scenes.map((s,i)=><button key={s.id} className={'scene-item '+(s.id===scene.id?'selected':'')} onClick={()=>setSceneId(s.id)}><span className="scene-index">{String(i+1).padStart(2,'0')}</span><span><b>{s.title}</b><small>{s.duration}s · {s.actors.length} actors</small></span>{s.approved&&<Icon name="check"/>}</button>)}</aside>
 <section className="editor-center"><div className="panel preview-panel"><div className="line"><div><h3>{scene.title}</h3><small>{project.format} · {project.fps} FPS · {artStyleInfo(project).label}</small></div><span className={'tag '+(scene.approved?'good':'')}>{scene.approved?'Approved':'Draft'}</span></div><Preview project={{...project,scenes:[scene]}} assets={assets}/><div className="line"><button disabled={busy||!project.approved||!!project.initialResearch&&!project.storyboard} onClick={()=>approve(scene.id)}>Approve scene</button><small>{ready.blockers.length?ready.blockers.length+' blockers':ready.warnings.length?ready.warnings.length+' notices':'Ready for review'}</small></div>{ready.blockers.map(w=><p key={w} className="error">{w}</p>)}</div><Timeline scene={scene}/></section>
 <section className="panel inspector"><div className="line"><h3>Scene editor</h3><button className="danger ghost small" disabled={project.scenes.length<2} onClick={()=>{if(project.scenes.length>1){change({scenes:project.scenes.filter(s=>s.id!==scene.id)});setSceneId(project.scenes.find(s=>s.id!==scene.id).id)}}}>Remove scene</button></div>
 {!onlyAudio&&<div className="subcard section-stack scene-generation"><h3>Generate Scene</h3>{project.storyboard&&project.approved?<><small>Approved storyboard · revision {project.storyboard.sourceRevision}</small><small>{sceneRoute?sceneRoute.provider+' · '+sceneRoute.model:'Configure the Scene Direction AI route in Settings.'}</small><div className="line wrap"><button className="primary" disabled={busy||!sceneRoute||['queued','running','paused'].includes(sceneGenerationJob?.state)} onClick={()=>onGenerateScene(scene.id)}><Icon name="spark"/> Generate with AI</button><button disabled={busy} onClick={()=>change(p=>{const planned=p.storyboard?.scenes.find(x=>x.id===scene.id);return planned?{scenes:p.scenes.map(x=>x.id===scene.id?{...planned,approved:false}:x)}:null})}>Use approved storyboard plan (no AI)</button></div><small>Use the predefined plan to set this scene's cast, environment, actions and speech exactly as approved, without AI.</small>{sceneGenerationJob&&<><span className="tag">{sceneGenerationJob.stage}</span>{sceneGenerationJob.result?.hasCandidate&&sceneGenerationJob.result.revision===project.revision&&<button className="small" disabled={busy||dirty} onClick={()=>onReviewScene(sceneGenerationJob)}>Review generated scene</button>}{['queued','running'].includes(sceneGenerationJob.state)&&<button className="small" onClick={()=>onSceneJobAction(sceneGenerationJob,'cancel')}>Cancel</button>}{['failed','cancelled','interrupted','limit'].includes(sceneGenerationJob.state)&&<small>{sceneGenerationJob.detail}</small>}</>}</>:<><p>Approve the storyboard to generate a scene from its planned cast, environment and actions.</p><button className="small" onClick={onStoryboard}>Open Storyboard</button></>}</div>}
 {!onlyAudio&&<div className="tabs">{[['motion','Actions'],['cast','Characters'],['scene','Environment'],['audio','Audio']].map(([k,l])=><button key={k} aria-pressed={selectedTab===k} onClick={()=>setTab(k)}>{l}</button>)}</div>}
 {selectedTab==='motion'&&<><div className="line"><h3>Motion</h3><button className="small" disabled={!scene.actors.length} onClick={()=>update({actions:[...scene.actions,{id:uid(),subject:scene.actors[0].id,kind:'wave',start:0,duration:Math.min(2,scene.duration),intensity:1,direction:'right'}]})}>+ Add action</button></div>{scene.actions.length===0&&<p className="empty">No motion yet. Add an action to animate a character.</p>}{scene.actions.map(a=><ActionCard key={a.id} action={a} scene={scene} update={fields=>update({actions:scene.actions.map(x=>x.id===a.id?{...x,...fields}:x)})} remove={()=>update({actions:scene.actions.filter(x=>x.id!==a.id)})}/>)}</>}
 {selectedTab==='cast'&&<><div className="line"><h3>Cast</h3><button className="small" disabled={scene.actors.length>=8} onClick={()=>update({actors:[...scene.actors,makeActor(uid(),'Character '+(scene.actors.length+1),Math.min(4,scene.actors.length*1.7),false,colors[scene.actors.length%colors.length])]})}>+ Actor</button></div>{templates.length>0&&<SelectField label="Add saved character" value="" options={[{value:'',label:'Choose template'},...templates.map(t=>({value:t.id,label:t.name}))]} onChange={v=>{const a=templates.find(t=>t.id===v);if(a&&scene.actors.length<8)update({actors:[...scene.actors,{...a,id:uid()}]})}}/>}{scene.actors.map(a=><div className="subcard" key={a.id}><div className="line"><strong>{a.name}</strong><button className="danger ghost small" onClick={()=>update({actors:scene.actors.filter(x=>x.id!==a.id),actions:scene.actions.filter(x=>x.subject!==a.id),cues:scene.cues.filter(x=>x.speaker!==a.id)})}>Remove</button></div><Field label="Name"><input value={a.name} onChange={e=>updateActor(a.id,{name:e.target.value})}/></Field><div className="form-grid"><NumberField label="Position X" value={a.x} min={-12} max={12} onChange={v=>updateActor(a.id,{x:v})}/><NumberField label="Size" value={a.scale} min={.5} max={1.35} step={.025} onChange={v=>updateActor(a.id,{scale:v})}/><Field label="Shirt"><input type="color" value={a.color} onChange={e=>updateActor(a.id,{color:e.target.value})}/></Field><SelectField label="Age style" value={a.old?'older':'younger'} onChange={v=>updateActor(a.id,{old:v==='older'})} options={['younger','older']}/><SelectField label="Prop" value={a.prop} onChange={v=>updateActor(a.id,{prop:v})} options={['none','bag']}/><SelectField label="Facing" value={a.face===1?'right':'left'} onChange={v=>updateActor(a.id,{face:v==='right'?1:-1})} options={['right','left']}/></div><button className="small" onClick={async()=>{try{await request('/templates/characters',{actor:a});await onRefresh();report('Character saved to library')}catch(e){report(e.message,true)}}}>Save character template</button></div>)}</>}
 {selectedTab==='scene'&&<div className="section-stack"><Field label="Scene title"><input value={scene.title} onChange={e=>update({title:e.target.value})}/></Field><NumberField label="Duration (seconds)" value={scene.duration} onChange={v=>update({duration:v})} min={1} max={120}/><SelectField label="Environment" value={scene.environment} onChange={v=>update({environment:v})} options={environments}/><SelectField label="Effect" value={scene.effect} onChange={v=>update({effect:v})} options={effects}/><SelectField label="Camera" value={scene.camera} onChange={v=>update({camera:v})} options={cameras}/><Field label="Fallback caption"><textarea value={scene.caption} onChange={e=>update({caption:e.target.value})}/></Field><div className="line"><button disabled={project.scenes.indexOf(scene)===0} onClick={()=>{let a=[...project.scenes],i=a.indexOf(scene);[a[i-1],a[i]]=[a[i],a[i-1]];change({scenes:a})}}>Move earlier</button><button disabled={project.scenes.indexOf(scene)===project.scenes.length-1} onClick={()=>{let a=[...project.scenes],i=a.indexOf(scene);[a[i+1],a[i]]=[a[i],a[i+1]];change({scenes:a})}}>Move later</button></div></div>}
 {selectedTab==='audio'&&<AudioEditor scene={scene} change={update} assets={assets} onRefresh={onRefresh} report={report}/>}
 </section></div>
}
