import {makeCandidate} from '../app/shared/candidates.mjs';
import {makeProject,sampleProject,validateProject} from '../app/shared/domain.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {creativePrompt,discoveryPrompt} from '../app/server/discovery.mjs';

const project={title:'Coming home',premise:'A boy comes home in the rain.',genre:'Drama',language:'English',format:'16:9',fps:30,artStyle:'bold-line',script:'OLD SCRIPT',scenes:[]};
const inputOf=text=>text.split('Input: ')[1].split('\nSchema')[0];

test('whole-plan prompt is built from the user inputs and does not send the old script', ()=>{
  const prompt=creativePrompt(project,'creative-plan','');
  const input=JSON.parse(inputOf(prompt));
  assert.deepEqual([input.genre,input.language,input.aspectRatio,input.frameRate,input.premise],['Drama','English','16:9',30,'A boy comes home in the rain.']);
  assert.equal('script' in input,false);
  assert.match(prompt,/Aspect ratio 16:9 and frame rate 30 fps are fixed/);
});

test('script refinement still receives the script it refines', ()=>{
  assert.equal(JSON.parse(inputOf(creativePrompt(project,'script-refinement',''))).script,'OLD SCRIPT');
});

test('prompt states the motion rules and errors say where they broke',()=>{
 assert.match(creativePrompt(sampleProject()),/stand needs an earlier sit/);
 const p=sampleProject();p.scenes[0].actions=[{id:'stand',subject:'nico',kind:'stand',start:2,duration:1}];
 assert.throws(()=>validateProject(p),/Sit before standing Nico \(scene "Coming home", Nico, at 2s\)/);
});

test('an untitled story asks the plan for a title, a named one keeps it',()=>{
 assert.match(creativePrompt({...project,title:'Untitled story'}),/placeholder/);
 assert.doesNotMatch(creativePrompt(project),/placeholder/);
});

test('speaker names become cast IDs and an off-cast speaker is named in the error',()=>{
 const base=sampleProject(),scene=structuredClone(base.scenes[0]);
 scene.cues=scene.cues.map(c=>({...c,speaker:c.speaker==='narrator'?'Narrator':scene.actors.find(a=>a.id===c.speaker).name}));
 const out=makeCandidate('creative-plan',base,{title:base.title,premise:base.premise,script:base.script,scenes:[scene]},null);
 assert.deepEqual(out.scenes[0].cues.map(c=>c.speaker),base.scenes[0].cues.map(c=>c.speaker));
 scene.cues[0].speaker='Lola';
 assert.throws(()=>makeCandidate('creative-plan',base,{title:base.title,premise:base.premise,script:base.script,scenes:[scene]},null),/Unknown speaker "Lola"/);
});

test('unsupported cosmetic values are cleaned up instead of failing the plan',()=>{
 const base=sampleProject(),scene=structuredClone(base.scenes[0]);
 Object.assign(scene.actors[0],{prop:'umbrella',scale:2,seed:5000,color:'red'});scene.effect='snow';scene.camera='dolly';
 const out=makeCandidate('creative-plan',base,{title:base.title,premise:base.premise,script:base.script,scenes:[scene]},null).scenes[0];
 assert.deepEqual([out.actors[0].prop,out.actors[0].scale,out.actors[0].seed,out.effect,out.camera],['none',1.35,999,'none','static']);
 assert.match(out.actors[0].color,/^#/);
});

test('discovery asks for stories already improved and within what the engine can draw',()=>{
 const prompt=discoveryPrompt({messages:[],cards:[]});
 assert.match(prompt,/improve every card/);assert.match(prompt,/village, room, forest, school/);assert.match(prompt,/seconds adding up/);
});

test('a new story is planned from the selected inputs, not from the placeholder scene',()=>{
 const p={...makeProject('Ang Ilaw'),premise:'A girl lights a lamp.',genre:'Horror'};p.scenes[0].duration=60;
 const prompt=creativePrompt(p),input=JSON.parse(inputOf(prompt));
 assert.equal('scenes' in input,false);assert.equal(input.targetSeconds,60);assert.equal(input.genre,'Horror');assert.doesNotMatch(prompt,/Preserve existing scene/);
 assert.ok(JSON.parse(inputOf(creativePrompt(sampleProject()))).scenes.length);
});
