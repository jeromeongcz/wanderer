import {referencesOf} from '../app/shared/references.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createStore} from '../app/server/store.mjs';
import {createJobs} from '../app/server/jobs.mjs';
import {sampleProject,validateProject,readiness} from '../app/shared/domain.mjs';
import {initialDraft,initialPlanInput,normalizeInitialPlan,storyboardSceneInput,normalizeStoryboardScene,initialPlanSchema} from '../app/server/initial-plan.mjs';
import {candidateChanges,applyCandidateChanges} from '../app/shared/candidates.mjs';
import {workflowStages,researchIsStale} from '../app/shared/planning.mjs';

const request={title:'The Rainy Walk',premise:'A boy returns home in the rain and reunites with his father.',language:'Tagalog',artStyle:'graphic-novel'};
const rawPlan=()=>({...sampleProject(),research:{storyType:'Fiction',summary:'A simple family reunion with a clear beginning and payoff.',visualDirection:'Use warm shirts and a dark village during rain.',findings:[{claim:'Rain is useful as a storytelling motif.',kind:'Creative direction',sources:[]},{claim:'Local context needs checking.',kind:'Fact',sources:['https://example.com/context','https://fake.invalid/made-up','javascript:alert(1)']}]}});
const waitFor=async fn=>{for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,10))}throw Error('Timed out')};
const setup=async fn=>{const dir=await mkdtemp(join(tmpdir(),'wanderer-planning-')),store=createStore(dir);try{await fn(store,dir)}finally{store.close();await rm(dir,{recursive:true,force:true})}};

test('Storyboard uses a new stable stage ID without shifting existing saved stages',()=>{
 assert.deepEqual(workflowStages.map(s=>s.id),[0,4,5,1,2,3]);for(const stage of [0,1,2,3,4,5])assert.equal(validateProject({...sampleProject(),stage}).stage,stage);
});
test('initial request uses premise, language, artwork, exact duration, supported rig and explicit research mode',()=>{
 const p=initialDraft(request);assert.equal(p.approved,false);assert.equal(p.scenes[0].actors.length,0);assert.equal(p.script,'');
 const spec=initialPlanInput(p,'development',9);assert.match(spec.prompt,/graphic-novel/);assert.match(spec.prompt,/Tagalog/);assert.match(spec.prompt,/No browsing/);assert.match(spec.prompt,/exactly 9 seconds/);assert.match(spec.prompt,/walking distance/);
 assert.ok(initialPlanSchema.required.includes('research'));assert.throws(()=>initialDraft({...request,premise:' '}),/premise/);assert.throws(()=>initialPlanInput(p,'research',601),/duration/);assert.throws(()=>initialPlanInput(p,'invented',9),/mode/);
});
test('research output strips invented sources, preserves user selections and builds a complete renderable draft',()=>{
 const p=initialDraft(request),raw=rawPlan();
 const draft=normalizeInitialPlan(p,raw,initialPlanInput(p,'research',9),'test-job',[{url:'https://example.com/context'}]);
 assert.equal(draft.title,request.title);assert.equal(draft.premise,request.premise);assert.equal(draft.language,'Tagalog');assert.equal(draft.artStyle,'graphic-novel');assert.equal(draft.approved,false);
 assert.deepEqual(draft.initialResearch.findings[1].sources,['https://example.com/context']);assert.equal(draft.initialResearch.findings[1].kind,'Unverified');assert.equal(readiness(draft).blockers.length,0);
 const noWeb=normalizeInitialPlan(p,raw,initialPlanInput(p,'development',9),'test-job',[{url:'https://example.com/context'}]);assert.deepEqual(noWeb.initialResearch.findings[1].sources,[]);assert.equal(researchIsStale({...noWeb,language:'English'}),true);
 assert.throws(()=>normalizeInitialPlan(p,raw,initialPlanInput(p,'development',60),'test-job'),/durations/);
 const wrong=rawPlan();wrong.scenes[0].cues[0].text='word '.repeat(100);assert.throws(()=>normalizeInitialPlan(p,wrong,initialPlanInput(p,'development',9),'test-job'),/speaking time/);
 const inconsistent=rawPlan();inconsistent.scenes.push({...structuredClone(inconsistent.scenes[0]),id:'other'});inconsistent.scenes[1].actors[0].color='#ff0011';assert.throws(()=>normalizeInitialPlan(p,inconsistent,initialPlanInput(p,'development',18),'test-job'),/appearance changed/);
});
test('one initial AI job produces a reviewable candidate with research, never silently applies, and storyboard approval snapshots the scene',()=>setup(async(store,dir)=>{
 let p=store.createProject(initialDraft(request)),calls=0;
 const route={provider:'Codex',model:'test-model',reasoning:'default'},provider={catalog:async()=>[{id:route.model,reasoning:['default']}],generate:async(_route,prompt,schema)=>{calls++;if(schema.required.includes('research')){assert.match(prompt,/Develop an ORIGINAL/);return {result:rawPlan()}}assert.match(prompt,/Approved storyboard scene/);return {result:rawPlan()}}};
 const runner=createJobs({store,dir,providers:{Codex:provider}});
 const spec=initialPlanInput(p,'development',9),payload={project:p,projectId:p.id,revision:p.revision,...spec};
 const j=runner.submit('initial-plan',payload,{name:'Initial plan',scope:{type:'project',id:p.id},route,key:'initial'});
 await waitFor(()=>store.job(j.id).state==='completed');assert.equal(calls,1);assert.equal(store.project(p.id).script,'');assert.equal(store.latestInitialPlan(p.id).id,j.id);
 const candidate=store.job(j.id).result.candidate;assert.equal(candidate.initialResearch.jobId,j.id);
 p=store.updateProject(p.id,p.revision,applyCandidateChanges(p,candidate,candidateChanges(p,candidate).map(c=>c.id)));assert.ok(p.script);assert.equal(p.initialResearch.mode,'development');assert.equal(p.approved,false);
 assert.throws(()=>store.approve(p.id,p.revision,p.scenes[0].id),/storyboard/);p=store.approve(p.id,p.revision,'storyboard');assert.ok(p.storyboard);const locked=structuredClone(p.storyboard);
 // Production edit cannot change the approved storyboard, including via fabricated client data.
 p.scenes[0].actors[0].x=-2.5;p.storyboard.scenes[0].actors[0].color='#ff0000';p=store.updateProject(p.id,p.revision,p);
 assert.deepEqual(p.storyboard,locked);assert.ok(p.approved);
 assert.throws(()=>storyboardSceneInput(p,p.scenes[0].id),/references/);for(const r of referencesOf(p))p=store.approve(p.id,p.revision,'ref:'+r.key);
 const scene=p.scenes[0].id,spec2=storyboardSceneInput(p,scene);
 assert.match(spec2.prompt,/Approved storyboard scene/);assert.match(spec2.prompt,/graphic-novel|Graphic Novel/);
 const proposed=rawPlan();proposed.scenes[0].actors[0].x=-2.4;
 const generated=normalizeStoryboardScene(p,proposed,scene);assert.deepEqual(generated.storyboard,locked);assert.equal(generated.scenes[0].actors[0].x,-2.4);
 const sceneJob=runner.submit('storyboard-scene',{project:p,projectId:p.id,revision:p.revision,sceneId:scene,prompt:spec2.prompt},{name:'Generate scene',scope:{type:'project',id:p.id,sceneId:scene},route,key:'scene'});
 await waitFor(()=>store.job(sceneJob.id).state==='completed');assert.equal(calls,2);assert.equal(store.job(sceneJob.id).result.sceneId,scene);assert.deepEqual(store.job(sceneJob.id).result.candidate.storyboard,locked);assert.equal(store.project(p.id).scenes[0].actors[0].x,-2.5);
 const wrong=rawPlan();wrong.scenes[0].environment='room';assert.throws(()=>normalizeStoryboardScene(p,wrong,scene),/location/);
 p.premise='A different story';p=store.updateProject(p.id,p.revision,p);assert.equal(p.storyboard,undefined);assert.equal(p.approved,false);assert.throws(()=>storyboardSceneInput(p,scene),/Approve/);
 await runner.stop();
}));
test('research job calls only selected Claude WebSearch adapter, unsupported research fails without fallback',()=>setup(async(store,dir)=>{
 const p=store.createProject(initialDraft(request)),spec=initialPlanInput(p,'research',9),payload={project:p,projectId:p.id,revision:p.revision,...spec};
 let researchCalls=0,generateCalls=0;
 const models=async()=>[{id:'exact',reasoning:['default']}],adapter={catalog:models,generate:async()=>{generateCalls++;return {result:rawPlan()}},research:async()=>{researchCalls++;return {result:rawPlan(),sources:[{url:'https://example.com/context'}]}}};
 const runner=createJobs({store,dir,providers:{'Claude Code':adapter,Codex:adapter}});
 const submit=provider=>runner.submit('initial-plan',payload,{name:'Research',scope:{type:'project',id:p.id},route:{provider,model:'exact',reasoning:'default'},key:provider});
 const bad=submit('Codex');await waitFor(()=>store.job(bad.id).state==='failed');assert.equal(generateCalls,0);assert.equal(researchCalls,0);
 const good=submit('Claude Code');await waitFor(()=>store.job(good.id).state==='completed');assert.equal(researchCalls,1);assert.equal(generateCalls,0);assert.deepEqual(store.job(good.id).result.candidate.initialResearch.findings[1].sources,['https://example.com/context']);await runner.stop();
}));
