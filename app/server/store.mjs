import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {validateProject,sampleProject,copy} from '../shared/domain.mjs';
const parse=JSON.parse,encode=JSON.stringify,now=Date.now;
export const newId=()=>randomUUID();
export const fault=(status,message)=>Object.assign(new Error(message),{status});
const terminal=new Set(['completed','failed','cancelled','interrupted','limit']);
export function createStore(dir,emit=()=>{}){
 mkdirSync(dir,{recursive:true});const db=new DatabaseSync(join(dir,'wanderer.sqlite'));
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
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
 PRAGMA user_version=1;`);
 const get=(sql,...params)=>db.prepare(sql).get(...params),all=(sql,...params)=>db.prepare(sql).all(...params),run=(sql,...params)=>db.prepare(sql).run(...params);
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}};
 const pref=(k,fallback)=>{const r=get('SELECT value FROM preferences WHERE key=?',k);return r?parse(r.value):fallback;};
 const setPref=(k,v)=>{run('INSERT OR REPLACE INTO preferences VALUES (?,?)',k,encode(v));emit();return v;};
 const projectRow=r=>r&&({id:r.id,revision:r.revision,created:r.created,updated:r.updated,...parse(r.data)});
 const project=id=>projectRow(get('SELECT * FROM projects WHERE id=?',id));
 function createProject(input){
  const data=validateProject(input),id=newId(),t=now();tx(()=>{run('INSERT INTO projects VALUES (?,?,?,?,?)',id,1,encode(data),t,t);run('INSERT INTO project_versions VALUES (?,?,?,?)',id,1,encode(data),t)});emit();return project(id);
 }
 function updateProject(id,rev,input){
  const data=validateProject(input),before=project(id);if(!before)throw fault(404,'Project not found');if(rev!==before.revision)throw fault(409,'Project changed in another tab. Reload before saving.');
  // Keep per-scene approval only for matching content; creative approval is explicit.
  const equal=(a,b)=>JSON.stringify({...a,approved:false})===JSON.stringify({...b,approved:false});
  data.scenes=data.scenes.map(s=>{const old=before.scenes.find(x=>x.id===s.id);return {...s,approved:s.approved&&(!old||equal(old,s))};});
  const changed=JSON.stringify([before.premise,before.script,before.language,before.genre])!==JSON.stringify([data.premise,data.script,data.language,data.genre]);
  if(changed)data.approved=false;
  tx(()=>{const t=now(),next=rev+1;run('UPDATE projects SET revision=?,data=?,updated=? WHERE id=?',next,encode(data),t,id);run('INSERT INTO project_versions VALUES (?,?,?,?)',id,next,encode(data),t);});emit();return project(id);
 }
 function approve(id,rev,scope){const p=project(id);if(!p)throw fault(404,'Project not found');if(p.revision!==rev)throw fault(409,'Project changed. Reload.');
  if(scope==='creative')p.approved=true;else{const s=p.scenes.find(x=>x.id===scope);if(!s)throw fault(404,'Scene not found');s.approved=true;}
  return updateProject(id,rev,p);
 }
 function notice(title,detail,jobId=null,state='info',scope=null){
  const n={id:newId(),title,detail,state,scope,jobId,created:now(),seen:false};
  run('INSERT OR IGNORE INTO notices VALUES (?,?,?,?,?)',n.id,jobId,encode(n),0,n.created);return n;
 }
 function job(id){const r=get('SELECT * FROM jobs WHERE id=?',id);return r&&{id:r.id,state:r.state,process:r.process,created:r.created,updated:r.updated,...parse(r.data)}}
 function jobPayload(id){const r=get('SELECT payload FROM jobs WHERE id=?',id);return r&&parse(r.payload)}
 function jobs(){return all('SELECT * FROM jobs ORDER BY created DESC LIMIT 200').map(r=>({id:r.id,state:r.state,process:r.process,created:r.created,updated:r.updated,...parse(r.data)}));}
 function createJob(process,payload,meta){
  // Prevent duplicate dispatches while the same immutable work is pending.
  const key=meta.key;const active=key&&jobs().find(j=>j.key===key&&['queued','running','paused'].includes(j.state));if(active)return active;
  const id=newId(),t=now(),data={...meta,stage:'Queued',done:null,total:null,detail:'',result:null,started:null,finished:null};
  run('INSERT INTO jobs VALUES (?,?,?,?,?,?,?)',id,'queued',process,encode(payload),encode(data),t,t);emit();return job(id);
 }
 function updateJob(id,changes){
  const j=job(id);if(!j)throw fault(404,'Job not found');
  if(terminal.has(j.state))return j;const {id:_,process,created,updated,state,...data}=j;
  const next=changes.state??state;if(!['queued','running','paused','completed','failed','cancelled','interrupted','limit'].includes(next))throw Error('Invalid job state');
  const {state:_state,...rest}=changes;const result={...data,...rest};
  if(next==='running'&&!result.started)result.started=now();
  if(terminal.has(next))result.finished=now();
  tx(()=>{run('UPDATE jobs SET state=?,data=?,updated=? WHERE id=?',next,encode(result),now(),id);if(terminal.has(next))notice(j.name+' · '+next,result.detail||result.stage,id,next,j.scope);});
  emit();return job(id);
 }
 // No restart automatically repeats an AI request or render.
 for(const j of jobs().filter(x=>['running','queued','paused'].includes(x.state)))updateJob(j.id,{state:'interrupted',stage:'Interrupted by restart',detail:'Review the saved input and explicitly retry.'});
 function getDoc(type,id){if(!['conversations','stories','profiles'].includes(type))throw Error('Unknown document type');const row=get('SELECT * FROM '+type+' WHERE id=?',id);return row&&{...parse(row.data),id:row.id,updated:row.updated};}
 function listDocs(type){if(!['conversations','stories','profiles'].includes(type))throw Error('Unknown document type');return all('SELECT * FROM '+type+' ORDER BY updated DESC').map(r=>({...parse(r.data),id:r.id,updated:r.updated}));}
 function putDoc(type,id,data){if(!['conversations','stories','profiles'].includes(type))throw Error('Unknown document type');run('INSERT OR REPLACE INTO '+type+' VALUES (?,?,?)',id,encode(data),now());emit();return getDoc(type,id);}
 const deleteDoc=(type,id)=>{if(!['conversations','stories','profiles'].includes(type))throw Error('Unknown document type');run('DELETE FROM '+type+' WHERE id=?',id);emit()};
 if(!pref('initialSampleCreated',false)){createProject(sampleProject());setPref('initialSampleCreated',true);}
 return {db,project,createProject,updateProject,approve,projects:()=>all('SELECT * FROM projects ORDER BY updated DESC').map(projectRow),
  versions:id=>all('SELECT revision,created,data FROM project_versions WHERE project_id=? ORDER BY revision DESC LIMIT 60',id).map(r=>({revision:r.revision,created:r.created,data:parse(r.data)})),
  deleteProject(id){run('DELETE FROM projects WHERE id=?',id);emit();},pref,setPref,job,jobPayload,jobs,createJob,updateJob,notice,
  notices:()=>all('SELECT * FROM notices ORDER BY created DESC LIMIT 200').map(r=>({...parse(r.data),seen:!!r.seen})),
  readNotice(id){id?run('UPDATE notices SET seen=1 WHERE id=?',id):run('UPDATE notices SET seen=1');emit();},
  assets:()=>all('SELECT data FROM assets').map(r=>parse(r.data)),asset:id=>{const r=get('SELECT data FROM assets WHERE id=?',id);return r&&parse(r.data);},
  addAsset(a){run('INSERT INTO assets VALUES (?,?)',a.id,encode(a));emit();return a;},
  exports:()=>all('SELECT data FROM exports ORDER BY created DESC LIMIT 100').map(r=>parse(r.data)),
  addExport(a){run('INSERT INTO exports VALUES (?,?,?)',a.id,encode(a),a.created);emit();return a;},
  getDoc,listDocs,putDoc,deleteDoc,close:()=>db.close()};
}
