import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {artStyles,artStyleIds,artStyleOf,artStyleInfo,DEFAULT_ART_STYLE,LEGACY_ART_STYLE} from '../app/shared/art-styles.mjs';
import {makeProject,sampleProject,validateProject} from '../app/shared/domain.mjs';
import {makeCandidate,candidateChanges,applyCandidateChanges} from '../app/shared/candidates.mjs';
import {creativePrompt} from '../app/server/discovery.mjs';
import {createStore} from '../app/server/store.mjs';
import {actorPose} from '../engine/motion.mjs';
import {rigPose} from '../engine/rig.mjs';
import {artTreatment,treatmentColor,variantStyleIds,sketchRadius} from '../engine/art-treatment.mjs';
test('artwork presets are explicit, new projects default to bold, and legacy data retains original style',()=>{
 assert.deepEqual(artStyleIds,['bold-line','soft-illustration','minimal-line','hand-drawn','graphic-novel','monochrome']);
 assert.equal(makeProject().artStyle,DEFAULT_ART_STYLE);
 assert.equal(sampleProject().artStyle,LEGACY_ART_STYLE);
 const old=sampleProject();delete old.artStyle;
 assert.equal(validateProject(old).artStyle,LEGACY_ART_STYLE);
 assert.equal(artStyleInfo(old).label,'Soft Illustrated Stickman');
 for(const artStyle of artStyleIds)assert.equal(validateProject({...old,artStyle}).artStyle,artStyle);
 assert.throws(()=>validateProject({...old,artStyle:'unknown-style'}),/Invalid artwork style/);
});
test('AI candidates and prompts respect user-selected style and cannot silently replace it',()=>{
 const p=validateProject({...sampleProject(),artStyle:'bold-line'}),raw=structuredClone(p);
 raw.artStyle='soft-illustration';raw.title='A better title';raw.scenes[0].effect='fog';
 for(const process of ['creative-plan','script-refinement','environment-design']){
  const candidate=makeCandidate(process,p,raw,process==='environment-design'?p.scenes[0].id:null);
  assert.equal(candidate.artStyle,'bold-line');
  const changes=candidateChanges(p,candidate);const selected=changes.map(c=>c.id);
  assert.ok(selected.length);assert.equal(applyCandidateChanges(p,candidate,selected).artStyle,'bold-line');
  const prompt=creativePrompt(p,process);assert.match(prompt,/Bold Line Stickman/);assert.match(prompt,/"artStyle":"bold-line"/);assert.match(prompt,/do not change it/);
 }
 for(const style of artStyles){const q={...p,artStyle:style.id};assert.ok(creativePrompt(q).includes(style.label));assert.equal(makeCandidate('creative-plan',q,raw,null).artStyle,style.id)}
});
test('style selection persists through save, restart and revision history; invalidates only approvals and keeps content',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'wanderer-styles-'));let store=createStore(dir);
 try{
  let p=store.createProject(sampleProject());p=store.approve(p.id,p.revision,'creative');p=store.approve(p.id,p.revision,p.scenes[0].id);
  const reviewed=p.revision;const original=structuredClone(p.scenes[0]);
  // Simulate a pre-style schema row: reading and saving unchanged must not invalidate legitimate approvals.
  const data=validateProject(p);delete data.artStyle;store.db.prepare('UPDATE projects SET data=? WHERE id=?').run(JSON.stringify(data),p.id);
  p=store.project(p.id);assert.equal(p.artStyle,LEGACY_ART_STYLE);
  p=store.updateProject(p.id,p.revision,p);assert.equal(p.approved,true);assert.equal(p.scenes[0].approved,true);
  p=store.updateProject(p.id,p.revision,{...p,artStyle:'bold-line',approved:true});
  assert.equal(p.artStyle,'bold-line');assert.equal(p.approved,false);assert.equal(p.scenes[0].approved,false);
  assert.deepEqual({...p.scenes[0],approved:true},original);
  assert.equal(store.version(p.id,reviewed).data.artStyle,LEGACY_ART_STYLE);
  for(const artStyle of artStyleIds.filter(s=>s!=='bold-line')){p=store.approve(p.id,p.revision,'creative');p=store.approve(p.id,p.revision,p.scenes[0].id);p=store.updateProject(p.id,p.revision,{...p,artStyle,approved:true});assert.equal(p.artStyle,artStyle);assert.equal(p.approved,false);assert.equal(p.scenes[0].approved,false);assert.deepEqual({...p.scenes[0],approved:true},original)}
  p=store.updateProject(p.id,p.revision,{...p,artStyle:'bold-line'});const id=p.id;store.close();store=createStore(dir);
  assert.equal(store.project(id).artStyle,'bold-line');assert.equal(artStyleOf(store.project(id)),DEFAULT_ART_STYLE);
 }finally{store.close();await rm(dir,{recursive:true,force:true})}
});
test('style choice does not change the shared motion or inverse-kinematics pose',()=>{
 const p=sampleProject(),scene=p.scenes[0],actor=scene.actors[0];
 for(const t of [0,.25,1,2,3.6,4.1,6,8.7]){
  const classic=rigPose(actorPose(actor,scene,t));
  for(const artStyle of artStyleIds){const variant=rigPose(actorPose(actor,{...scene,artStyle},t));assert.deepEqual(classic,variant);assert.ok([...variant.hipL,...variant.kneeL,...variant.ankL,...variant.head].every(Number.isFinite))}
 }
});

test('renderer treatments are deterministic, distinct, and keep original styles unchanged',()=>{
 assert.deepEqual(variantStyleIds,artStyleIds.slice(2));
 assert.equal(new Set(artStyles.map(s=>s.thumbnail)).size,6);
 for(const id of ['bold-line','soft-illustration'])assert.equal(artTreatment(id).color('#a4b5c6'),'#a4b5c6');
 assert.equal(new Set(variantStyleIds.map(id=>treatmentColor(id,'#a4b5c6'))).size,4);
 assert.equal(artTreatment('minimal-line','actor').dotEyes,true);assert.equal(artTreatment('hand-drawn').rough,true);assert.equal(artTreatment('graphic-novel').shade,true);
 const gray=artTreatment('monochrome','actor').color('#efbd67');assert.equal(gray.slice(1,3),gray.slice(3,5));assert.equal(gray.slice(1,3),gray.slice(5,7));
 assert.notEqual(artTreatment('monochrome').color('#efbd67'),gray);assert.equal(sketchRadius(18,64),sketchRadius(18,64));
});
