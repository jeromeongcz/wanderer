import {referencesOf,pendingReferences,sceneDrift} from '../shared/references.mjs';
import {artStyleOf} from '../shared/art-styles.mjs';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {validateProject,sampleProject,readiness} from '../shared/domain.mjs';
const parse=JSON.parse,encode=JSON.stringify,now=Date.now;
export const newId=()=>randomUUID();
export const fault=(status,message)=>Object.assign(new Error(message),{status});
const terminal=new Set(['completed','failed','cancelled','interrupted','limit']);
const activeStates=['running','queued','paused'];
const docTypes=new Set(['conversations','stories','profiles']);
const equals=(a,b)=>encode(a)===encode(b);
const clearApprovals=p=>({...p,approved:false,scenes:p.scenes.map(s=>({...s,approved:false}))});
const storyKey=p=>[p.title,p.premise,p.script,p.language,p.genre,artStyleOf(p),p.initialResearch??null,p.models??null,p.characters??null];
const layoutKey=p=>p.scenes.map(s=>[s.id,s.title,s.duration,s.props??null]);
const outputKey=p=>[p.format,p.resolution,p.fps,p.captionMode];
const sceneKey=s=>({...s,approved:false});
export function createStore(dir,emit=()=>{}){
 mkdirSync(dir,{recursive:true});const db=new DatabaseSync(join(dir,'wanderer.sqlite'));
 db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version>2){db.close();throw fault(409,'Workspace was created by a newer Wanderer version. Upgrade before opening.');}
 const get=(sql,...params)=>db.prepare(sql).get(...params),all=(sql,...params)=>db.prepare(sql).all(...params),run=(sql,...params)=>db.prepare(sql).run(...params);
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}};
 tx(()=>{
  db.exec(`CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS project_versions(project_id TEXT NOT NULL, revision INTEGER NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(project_id,revision), FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, state TEXT NOT NULL, process TEXT NOT NULL, payload TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS notices(id TEXT PRIMARY KEY, job_id TEXT, data TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
 CREATE UNIQUE INDEX IF NOT EXISTS notice_job_state ON notices(job_id,json_extract(data,'$.state')) WHERE job_id IS NOT NULL;
 CREATE TABLE IF NOT EXISTS preferences(key TEXT PRIMARY KEY, value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS conversations(id TEXT PRIMARY KEY,data TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS stories(id TEXT PRIMARY KEY,data TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,data TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS exports(id TEXT PRIMARY KEY,data TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS jobs_state_created ON jobs(state,created);
 CREATE INDEX IF NOT EXISTS jobs_active_key ON jobs(json_extract(data,'$.key')) WHERE state IN ('running','queued','paused');
 CREATE INDEX IF NOT EXISTS exports_file ON exports(json_extract(data,'$.file'));`);
  if(version<2){
   for(const type of docTypes)if(!all('PRAGMA table_info('+type+')').some(c=>c.name==='revision'))db.exec('ALTER TABLE '+type+' ADD COLUMN revision INTEGER NOT NULL DEFAULT 1');
   // Legacy clients could set approval flags without review. Keep their exact historical revisions but require re-approval.
   if(version===1)for(const row of all('SELECT * FROM projects')){
    const p=parse(row.data);if(!p.approved&&!p.scenes.some(s=>s.approved))continue;
    const data=clearApprovals(p),rev=row.revision+1,t=now();run('UPDATE projects SET revision=?,data=?,updated=? WHERE id=?',rev,encode(data),t,row.id);run('INSERT INTO project_versions VALUES (?,?,?,?)',row.id,rev,encode(data),t);
   }
   db.exec('PRAGMA user_version=2');
  }
 });
 const pref=(k,fallback)=>{const r=get('SELECT value FROM preferences WHERE key=?',k);return r?parse(r.value):fallback;};
 const setPref=(k,v,area=k.startsWith('limit:')?'activity':'workspace')=>{run('INSERT OR REPLACE INTO preferences VALUES (?,?)',k,encode(v));emit(area);return v;};
 const projectRow=r=>{if(!r)return r;const data=parse(r.data);return {id:r.id,revision:r.revision,created:r.created,updated:r.updated,...data,artStyle:artStyleOf(data)}};
 const project=id=>projectRow(get('SELECT * FROM projects WHERE id=?',id));
 function requireProject(id,rev){const p=project(id);if(!p)throw fault(404,'Project not found');if(rev!==p.revision)throw fault(409,'Project changed in another tab. Reload before saving.');return p}
 function persistProject(before,data){const t=now(),next=before.revision+1;const result=run('UPDATE projects SET revision=?,data=?,updated=? WHERE id=? AND revision=?',next,encode(data),t,before.id,before.revision);if(result.changes!==1)throw fault(409,'Project changed. Reload.');run('INSERT INTO project_versions VALUES (?,?,?,?)',before.id,next,encode(data),t);return project(before.id)}
 function createProject(input){
  const data=clearApprovals(validateProject({...input,storyboard:undefined,references:undefined})),id=newId(),t=now();tx(()=>{run('INSERT INTO projects VALUES (?,?,?,?,?)',id,1,encode(data),t,t);run('INSERT INTO project_versions VALUES (?,?,?,?)',id,1,encode(data),t)});emit('workspace');return project(id);
 }
 function updateProject(id,rev,input){
  const validated=validateProject(input);const p=tx(()=>{
   const before=requireProject(id,rev),storyChanged=!equals(storyKey(before),storyKey(validated)),outputChanged=!equals(outputKey(before),outputKey(validated)),layoutChanged=!equals(layoutKey(before),layoutKey(validated));
   validated.approved=before.approved&&!storyChanged&&!layoutChanged;
   // Storyboards are approved server-side snapshots, not client-settable approval data.
   if(before.storyboard&&!storyChanged&&!layoutChanged)validated.storyboard=before.storyboard;
   else delete validated.storyboard;
   // Reference approvals are server-owned; a changed look no longer matches its signature.
   delete validated.references;if(before.references)validated.references=before.references;
   validated.scenes=validated.scenes.map(s=>{const old=before.scenes.find(x=>x.id===s.id);return {...s,approved:!!(old?.approved&&!storyChanged&&!outputChanged&&equals(sceneKey(old),sceneKey(s)))};});
   return persistProject(before,validated);
  });emit('workspace');return p;
 }
 function applySceneBeats(id,rev,sceneId,actions){
  if(!Array.isArray(actions))throw fault(400,'Regenerated scene has no actions');
  return tx(()=>{const before=requireProject(id,rev),data=structuredClone(before);
   if(!data.storyboard)throw fault(409,'Approve the storyboard first');
   const idx=data.storyboard.scenes.findIndex(s=>s.id===sceneId);if(idx<0)throw fault(400,'Choose a storyboard scene');
   data.storyboard.scenes[idx]={...data.storyboard.scenes[idx],actions};
   data.scenes=data.scenes.map(s=>s.id===sceneId?{...s,actions,approved:false}:s);
   return persistProject(before,validateProject(data));
  });
 }
 function approve(id,rev,scope,look){
  const result=tx(()=>{const p=requireProject(id,rev);let data=validateProject(p);
   if(String(scope).startsWith('ref:')){
    if(!data.storyboard)throw fault(409,'Approve the storyboard first');
    const key=String(scope).slice(4);let ref=referencesOf(data).find(r=>r.key===key);if(!ref)throw fault(404,'Reference not found');
    if(look&&ref.type==='character'){
     const next=Object.fromEntries(['color','scale','seed','prop','old'].filter(k=>look[k]!==undefined).map(k=>[k,look[k]]));
     const restyle=s=>({...s,actors:s.actors.map(a=>a.id===ref.id?{...a,...next}:a)});
     data.scenes=data.scenes.map(s=>{const n=restyle(s);return equals(n,s)?s:{...n,approved:false}});
     data.storyboard={...data.storyboard,scenes:data.storyboard.scenes.map(restyle)};
     data=validateProject(data);ref=referencesOf(data).find(r=>r.key===key);
    }
    if(look?.design&&ref.type==='character'){data=validateProject({...data,characters:[...(data.characters??[]).filter(c=>c.id!==ref.id),{...look.design,id:ref.id}]});ref=referencesOf(data).find(r=>r.key===key)}
    if(look?.shapes&&ref.model){data=validateProject({...data,models:data.models.map(m=>m.id===ref.model?{...m,shapes:look.shapes}:m)});ref=referencesOf(data).find(r=>r.key===key);if(!ref)throw fault(400,'Design has no drawable shapes')}
    data.references={...data.references,[key]:ref.signature};
   }
   else if(scope==='creative'){data.approved=true}
   else if(scope==='storyboard'){
    const ready=readiness(data,assets());if(ready.blockers.length)throw fault(400,ready.blockers.join('; '));
    if(!data.scenes.some(s=>s.actors.length))throw fault(400,'Plan at least one character before approving the storyboard');
    data.storyboard={sourceRevision:p.revision,scenes:data.scenes.map(s=>({...s,approved:false}))};data.approved=true;
   }
   else{if(!data.approved)throw fault(409,'Approve the storyboard before approving scenes');if(data.initialResearch&&!data.storyboard)throw fault(409,'Approve the storyboard before approving scenes');const s=data.scenes.find(x=>x.id===scope);if(!s)throw fault(404,'Scene not found');if(data.storyboard){if(pendingReferences(data).length)throw fault(409,'Approve all references before approving scenes');const drift=sceneDrift(data,s);if(drift.length)throw fault(409,'Scene no longer matches the approved references: '+drift.join(', '));}const ready=readiness({...data,scenes:[s]},assets());if(ready.blockers.length)throw fault(400,ready.blockers.join('; '));s.approved=true;}
   return persistProject(p,data);
  });emit('workspace');return result;
 }
 function notice(title,detail,jobId=null,state='info',scope=null){
  const n={id:newId(),title,detail,state,scope,jobId,created:now(),seen:false};
  run('INSERT OR IGNORE INTO notices VALUES (?,?,?,?,?)',n.id,jobId,encode(n),0,n.created);return n;
 }
 const jobRow=r=>r&&{id:r.id,state:r.state,process:r.process,created:r.created,updated:r.updated,...parse(r.data)};
 const job=id=>jobRow(get('SELECT * FROM jobs WHERE id=?',id));
 const latestInitialPlan=id=>jobRow(get("SELECT * FROM jobs WHERE process='initial-plan' AND json_extract(data,'$.scope.id')=? ORDER BY created DESC,rowid DESC LIMIT 1",id));
 const jobPayload=id=>{const r=get('SELECT payload FROM jobs WHERE id=?',id);return r&&parse(r.payload)};
 const activeJobs=()=>all("SELECT * FROM jobs WHERE state IN ('running','queued','paused') ORDER BY created ASC,id ASC").map(jobRow);
 const jobs=(limit=200,offset=0)=>all("SELECT * FROM jobs WHERE state NOT IN ('running','queued','paused') ORDER BY created DESC,id DESC LIMIT ? OFFSET ?",limit,offset).map(jobRow);
 const visibleJobs=()=>[...activeJobs(),...jobs()];
 const jobCount=()=>get("SELECT count(*) AS n FROM jobs WHERE state NOT IN ('running','queued','paused')").n;
 function createJob(process,payload,meta){
  const j=tx(()=>{const active=meta.key&&get("SELECT * FROM jobs WHERE state IN ('queued','running','paused') AND json_extract(data,'$.key')=? LIMIT 1",meta.key);if(active)return jobRow(active);
   const id=newId(),t=now(),data={...meta,stage:'Queued',done:null,total:null,detail:'',result:null,started:null,finished:null};run('INSERT INTO jobs VALUES (?,?,?,?,?,?,?)',id,'queued',process,encode(payload),encode(data),t,t);return job(id);
  });emit('activity');return j;
 }
 function updateJob(id,changes,commit){
  const result=tx(()=>{const j=job(id);if(!j)throw fault(404,'Job not found');if(terminal.has(j.state))return j;
   const {id:_,process,created,updated,state,...data}=j;
   const next=changes.state??state;
   const legal={queued:['queued','running','paused','cancelled','interrupted','limit'],running:['running','completed','failed','cancelled','interrupted','limit'],paused:['paused','queued','cancelled','interrupted','limit']};
   if(!legal[state]?.includes(next))throw Error('Invalid job transition '+state+' -> '+next);
   const {state:_state,...rest}=changes;const merged={...data,...rest};
   if(next==='running'&&!merged.started)merged.started=now();if(terminal.has(next))merged.finished=now();
   if(commit)commit();
   run('UPDATE jobs SET state=?,data=?,updated=? WHERE id=?',next,encode(merged),now(),id);
   if(terminal.has(next))notice(j.name+' · '+next,merged.detail||merged.stage,id,next,j.scope);
   return job(id);
  });emit('activity');return result;
 }
 for(const j of activeJobs())updateJob(j.id,{state:'interrupted',stage:'Interrupted by restart',detail:'Review the saved input and explicitly retry.'});
 function checkType(type){if(!docTypes.has(type))throw Error('Unknown document type')}
 const docRow=r=>r&&{...parse(r.data),id:r.id,updated:r.updated,docRevision:r.revision};
 function getDoc(type,id){checkType(type);return docRow(get('SELECT * FROM '+type+' WHERE id=?',id))}
 function listDocs(type){checkType(type);return all('SELECT * FROM '+type+' ORDER BY updated DESC').map(docRow)}
 function docData(data){const {docRevision,updated,...fields}=data;return fields}
 function putDoc(type,id,data){checkType(type);if(getDoc(type,id))throw fault(409,'Document already exists; use a revision-checked update');run('INSERT INTO '+type+'(id,data,updated,revision) VALUES (?,?,?,1)',id,encode(docData(data)),now());emit('workspace');return getDoc(type,id)}
 function updateDoc(type,id,mutate,expected){checkType(type);const result=tx(()=>{const doc=getDoc(type,id);if(!doc)throw fault(404,'Item not found');if(expected!==undefined&&expected!==doc.docRevision)throw fault(409,'Document changed. Reload before editing.');const v=mutate(doc);const changed=run('UPDATE '+type+' SET data=?,updated=?,revision=? WHERE id=? AND revision=?',encode(docData(v)),now(),doc.docRevision+1,id,doc.docRevision);if(changed.changes!==1)throw fault(409,'Document changed. Reload.');return getDoc(type,id)});emit('workspace');return result}
 const deleteDoc=(type,id)=>{checkType(type);run('DELETE FROM '+type+' WHERE id=?',id);emit('workspace')};
 const assets=()=>all('SELECT data FROM assets').map(r=>parse(r.data));
 const addExport=a=>{run('INSERT INTO exports VALUES (?,?,?)',a.id,encode(a),a.created);};
 if(!pref('initialSampleCreated',false)){createProject(sampleProject());setPref('initialSampleCreated',true);}
 return {db,project,createProject,updateProject,approve,applySceneBeats,projects:()=>all('SELECT * FROM projects ORDER BY updated DESC').map(projectRow),
  versions:id=>all('SELECT revision,created FROM project_versions WHERE project_id=? ORDER BY revision DESC',id),
  version:(id,rev)=>{const r=get('SELECT revision,created,data FROM project_versions WHERE project_id=? AND revision=?',id,rev);return r&&{...r,data:parse(r.data)}},
  deleteProject(id){run('DELETE FROM projects WHERE id=?',id);emit('workspace')},pref,setPref,job,jobPayload,latestInitialPlan,jobs:visibleJobs,jobHistory:jobs,jobCount,failedUploads:()=>all("SELECT * FROM jobs WHERE process='upload' AND state IN ('interrupted','failed','cancelled')").map(jobRow),activeJobs,createJob,updateJob,notice,
  notices:()=>all('SELECT * FROM notices ORDER BY created DESC LIMIT 200').map(r=>({...parse(r.data),seen:!!r.seen})),
  unreadCount:()=>get('SELECT count(*) AS n FROM notices WHERE seen=0').n,
  readNotice(id){id?run('UPDATE notices SET seen=1 WHERE id=?',id):run('UPDATE notices SET seen=1');emit('activity')},
  assets,asset:id=>{const r=get('SELECT data FROM assets WHERE id=?',id);return r&&parse(r.data)},
  addAsset(a){run('INSERT INTO assets VALUES (?,?)',a.id,encode(a));emit('workspace');return a},
  exports:()=>all('SELECT data FROM exports ORDER BY created DESC').map(r=>parse(r.data)),
  exportFile:file=>{const r=get("SELECT data FROM exports WHERE json_extract(data,'$.file')=?",file);return r&&parse(r.data)},
  addExport(a){addExport(a);emit('workspace');return a},
  completeExport(id,result,meta){const j=updateJob(id,{state:'completed',stage:'Completed',detail:'Result saved',result,meta,done:result.frames,total:result.frames},()=>addExport(result));emit('workspace');return j},
  getDoc,listDocs,putDoc,updateDoc,deleteDoc,close:()=>db.close()};
}
