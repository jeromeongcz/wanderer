import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createStore} from '../app/server/store.mjs';
import {sampleProject} from '../app/shared/domain.mjs';
import {normalizeStoryboardBeats} from '../app/server/initial-plan.mjs';
import {candidateChanges} from '../app/shared/candidates.mjs';

const setup=async fn=>{const dir=await mkdtemp(join(tmpdir(),'wanderer-beats-')),store=createStore(dir);try{await fn(store)}finally{store.close();await rm(dir,{recursive:true,force:true})}};

test('regenerated storyboard scene changes only its planned actions',()=>setup(store=>{
 let p=store.createProject(sampleProject());p=store.approve(p.id,p.revision,'storyboard');
 const planned=p.storyboard.scenes[0];
 const raw={scenes:[{...structuredClone(planned),approved:undefined,actions:planned.actions.map((a,i)=>i===0?{...a,intensity:0.8}:a)}]};
 const candidate=normalizeStoryboardBeats(p,raw,planned.id);
 const next=candidate.scenes.find(s=>s.id===planned.id);
 assert.equal(next.actions[0].intensity,0.8);
 assert.equal(next.approved,false);
 assert.equal(next.title,planned.title);assert.deepEqual(next.cues,p.scenes[0].cues);
 assert.ok(candidateChanges(p,candidate).length>0);
}));

test('regeneration rejects a change to the scene duration',()=>setup(store=>{
 let p=store.createProject(sampleProject());p=store.approve(p.id,p.revision,'storyboard');
 const planned=p.storyboard.scenes[0];
 const raw={scenes:[{...structuredClone(planned),approved:undefined,duration:planned.duration+1}]};
 assert.throws(()=>normalizeStoryboardBeats(p,raw,planned.id),/duration/);
}));

test('applying regenerated actions invalidates only that scene and keeps the approved snapshot otherwise',()=>setup(store=>{
 let p=store.createProject(sampleProject());p=store.approve(p.id,p.revision,'storyboard');
 const planned=p.storyboard.scenes[0],snapshot=structuredClone(p.storyboard);
 const actions=planned.actions.map((a,i)=>i===0?{...a,intensity:0.8}:a);
 const updated=store.applySceneBeats(p.id,p.revision,planned.id,actions);
 assert.deepEqual(updated.storyboard.scenes[0].actions,actions);
 assert.deepEqual({...updated.storyboard,scenes:undefined},{...snapshot,scenes:undefined});
 assert.equal(updated.scenes[0].approved,false);
 assert.deepEqual(updated.storyboard.scenes.slice(1),snapshot.scenes.slice(1));
 assert.throws(()=>store.applySceneBeats(p.id,p.revision-1,planned.id,actions),/changed|Reload|conflict/i);
 assert.throws(()=>store.applySceneBeats(p.id,updated.revision,planned.id,undefined),/no actions/);
}));
