import test from 'node:test';import assert from 'node:assert/strict';
import {sampleProject,validateProject} from '../app/shared/domain.mjs';
import {makeCandidate} from '../app/shared/candidates.mjs';
import {referencesOf} from '../app/shared/references.mjs';
import {creativePrompt} from '../app/server/discovery.mjs';
import {normalizeLook} from '../app/server/initial-plan.mjs';

const lamp={id:'lamp',name:'Kerosene lamp',shapes:[{type:'rect',color:'#444444',points:[-.2,0,.2,.6],width:.1,glow:false},{type:'ellipse',color:'#ffaa33',points:[0,.8,.2,.25],width:.1,glow:true},{type:'script',color:'#000000',points:[0,0,1,1]}]};

test('AI models are kept as shape data, placed in scenes and turned into references',()=>{
 const raw=sampleProject();raw.models=[lamp];raw.scenes[0].props=[{model:'lamp',x:1,y:0,scale:9,front:false},{model:'missing',x:0,y:0,scale:1}];
 const p=makeCandidate('creative-plan',sampleProject(),raw,null);
 assert.equal(p.models[0].shapes.length,2);assert.deepEqual(p.scenes[0].props,[{model:'lamp',x:1,y:0,scale:4,front:false}]);
 const ref=referencesOf(validateProject({...p,storyboard:{sourceRevision:1,scenes:p.scenes}})).find(r=>r.model==='lamp');
 assert.equal(ref.key,'object:model-lamp');assert.equal(ref.name,'Kerosene lamp');
 assert.equal(makeCandidate('scene-direction',p,{scenes:[{...p.scenes[0],props:[]}]},p.scenes[0].id).scenes[0].props.length,1);
 assert.equal(normalizeLook({shapes:lamp.shapes},'model').shapes.length,2);assert.throws(()=>normalizeLook({shapes:[]},'model'));
});

test('the creative plan asks for three.js models; projects without them are unchanged',()=>{
 assert.match(creativePrompt(sampleProject()),/model in models/);
 const p=validateProject(sampleProject());assert.equal('models' in p,false);assert.equal('props' in p.scenes[0],false);
});

test('AI character designs are kept, drive the reference and survive a look design',()=>{
 const rect=(y)=>({type:'rect',color:'#aa3355',points:[-.4,0,.4,y],width:.1,glow:false});
 const design={id:'nico',skin:'#e8b991',head:[rect(.8)],torso:[rect(.7)],hairFront:[],hairBack:[],eyes:{x:9},limbs:{}};
 const raw=sampleProject();raw.characters=[design,{id:'father',head:[],torso:[]}];
 const p=makeCandidate('creative-plan',sampleProject(),raw,null);
 assert.equal(p.characters.length,1);assert.equal(p.characters[0].eyes.x,.6);assert.equal(p.characters[0].limbs.thigh.color,'#e8b991');
 const snap=validateProject({...p,storyboard:{sourceRevision:1,scenes:p.scenes}}),ref=referencesOf(snap).find(r=>r.key==='character:nico');
 assert.ok(ref.design);assert.match(ref.signature,/#aa3355/);
 const look=normalizeLook({color:'#112233',scale:1,seed:1,prop:'none',old:false,design});
 assert.equal(look.design.head.length,1);
 assert.match(creativePrompt(sampleProject()),/Design every cast member/);
});
