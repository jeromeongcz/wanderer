import {sampleProject,validateProject} from '../app/shared/domain.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {creativePrompt} from '../app/server/discovery.mjs';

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
