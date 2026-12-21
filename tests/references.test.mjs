import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createStore} from '../app/server/store.mjs';
import {sampleProject} from '../app/shared/domain.mjs';
import {referencesOf,pendingReferences} from '../app/shared/references.mjs';
import {normalizeLook} from '../app/server/initial-plan.mjs';

test('scenes cannot be approved until every reference is, and a new look applies everywhere',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'wanderer-refs-')),store=createStore(dir);
 try{
  let p=store.createProject(sampleProject());p=store.approve(p.id,p.revision,'storyboard');
  const scene=p.scenes[0].id;
  assert.throws(()=>store.approve(p.id,p.revision,scene),/references/);
  p=store.approve(p.id,p.revision,'ref:character:nico',{color:'#112233'});
  assert.equal(p.scenes[0].actors[0].color,'#112233');assert.equal(p.storyboard.scenes[0].actors[0].color,'#112233');
  for(const r of referencesOf(p))p=store.approve(p.id,p.revision,'ref:'+r.key);
  assert.equal(pendingReferences(p).length,0);assert.ok(referencesOf(p).some(r=>r.key==='effect:rain'));
  p=store.approve(p.id,p.revision,scene);assert.equal(p.scenes[0].approved,true);
  // A client cannot forge approvals, and a changed artwork style makes them pending again.
  p=store.updateProject(p.id,p.revision,{...p,references:{}});assert.equal(pendingReferences(p).length,0);
  assert.ok(pendingReferences({...p,artStyle:'monochrome'}).length);
  p.scenes[0].actors[0].color='#445566';p=store.updateProject(p.id,p.revision,p);
  assert.throws(()=>store.approve(p.id,p.revision,scene),/no longer matches/);
  assert.throws(()=>normalizeLook({color:'red',scale:1,seed:1,prop:'none',old:false}),/outside/);
 }finally{store.close();await rm(dir,{recursive:true,force:true})}
});
