import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createStore} from '../app/server/store.mjs';
import {sampleProject} from '../app/shared/domain.mjs';
test('SQLite revision history, stale writes, independent saved cards, jobs notifications and restart recovery',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'wanderer-store-'));let s;
 try{s=createStore(dir);assert.equal(s.projects().length,1);let p=s.createProject(sampleProject());p=s.updateProject(p.id,p.revision,{...p,title:'Changed'});assert.equal(p.revision,2);assert.equal(s.versions(p.id).length,2);assert.throws(()=>s.updateProject(p.id,1,p),/changed/);
 p=s.approve(p.id,p.revision,'creative');assert.equal(p.approved,true);p=s.approve(p.id,p.revision,p.scenes[0].id);assert.equal(p.scenes[0].approved,true);
 p.scenes[0].caption='New caption';p=s.updateProject(p.id,p.revision,p);assert.equal(p.scenes[0].approved,false);
 s.putDoc('conversations','conversation',{title:'Ideas',messages:[],cards:[]});s.putDoc('stories','saved',{card:{title:'Story'},conversationId:'conversation'});s.deleteDoc('conversations','conversation');assert.equal(s.listDocs('stories').length,1);
 const a=s.createJob('render',{}, {name:'Video',key:'unique',scope:{type:'project',id:p.id}});assert.equal(s.createJob('render',{}, {name:'Video',key:'unique'}).id,a.id);s.updateJob(a.id,{state:'running',stage:'Rendering',done:10,total:50});s.updateJob(a.id,{state:'completed',stage:'Complete'});s.updateJob(a.id,{state:'failed'});assert.equal(s.job(a.id).state,'completed');assert.equal(s.notices().length,1);s.readNotice();assert.equal(s.notices()[0].seen,true);
 const interrupted=s.createJob('creative-plan',{}, {name:'AI'});s.updateJob(interrupted.id,{state:'running'});s.close();s=createStore(dir);assert.equal(s.job(interrupted.id).state,'interrupted');assert.equal(s.projects().length,2);
 }finally{s?.close();await rm(dir,{recursive:true,force:true})}
});
