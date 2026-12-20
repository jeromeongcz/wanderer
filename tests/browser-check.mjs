import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {artStyleIds} from '../app/shared/art-styles.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),temp=await mkdtemp(join(tmpdir(),'wanderer-browser-'));
const chrome=process.env.SMOKE_CHROME;if(!chrome||!existsSync(chrome))throw Error('Set SMOKE_CHROME to a compatible Chromium executable');
const port=4322,debug=9227,base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['app/server/index.mjs'],{env:{...process.env,WANDERER_STUDIO_PORT:String(port),WANDERER_STUDIO_DATA:join(temp,'workspace')},stdio:['ignore','ignore','inherit']});
const browser=spawn(chrome,['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port='+debug,'--user-data-dir='+join(temp,'browser'),'--window-size=1440,900','about:blank'],{stdio:['ignore','ignore','ignore']});
let ws;
try{
 for(let i=0;i<80;i++){try{await fetch(base+'/api/health');let r=await fetch('http://127.0.0.1:'+debug+'/json/list');if(r.ok)break}catch{}await wait(125);if(i===79)throw Error('Browser or server failed to start');}
 const pages=await (await fetch('http://127.0.0.1:'+debug+'/json/list')).json();
 const url=pages.find(x=>x.type==='page').webSocketDebuggerUrl;
 ws=new WebSocket(url);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 let version=0;const pending=new Map(),errors=[];ws.addEventListener('message',e=>{const v=JSON.parse(e.data);if(v.id){let p=pending.get(v.id);if(p){pending.delete(v.id);v.error?p.reject(Error(v.error.message)):p.resolve(v.result)}}else if(v.method==='Runtime.exceptionThrown')errors.push(v.params.exceptionDetails.text+' '+(v.params.exceptionDetails.exception?.description||''));});
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++version;const timeout=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},20000);pending.set(id,{resolve:v=>{clearTimeout(timeout);resolve(v)},reject:e=>{clearTimeout(timeout);reject(e)}});ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>(await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result?.value;
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await cmd('Page.navigate',{url:base});
 for(let i=0;i<40;i++){if(await ev("document.body.innerText.includes('Coming home')"))break;await wait(250)}
 assert.equal(await ev("document.body.innerText.includes('Bring your story')"),true);
 if(process.env.SMOKE_SCREENSHOT){const shot=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(process.env.SMOKE_SCREENSHOT,Buffer.from(shot.data,'base64'))}
 await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Open').click()");await wait(700);
 assert.equal(await ev("document.body.innerText.includes('Creative Studio')"),true);
 assert.equal(await ev("document.querySelector('input[type=radio][value=soft-illustration]').checked"),true);
 assert.equal(await ev("document.querySelectorAll('.art-style-option').length"),6);
 assert.equal(await ev("[...document.querySelectorAll('.art-style-option img')].every(i=>i.complete&&i.naturalWidth>0)"),true);
 for(const style of artStyleIds){await ev(`document.querySelector('input[type=radio][value=${style}]').click()`);await wait(80);assert.equal(await ev(`document.querySelector('input[type=radio][value=${style}]').checked`),true)}
 await ev("document.querySelector('input[type=radio][value=bold-line]').click()");await wait(150);
 assert.equal(await ev("document.querySelector('input[type=radio][value=bold-line]').checked"),true);
 await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Save changes')).click()");await wait(350);
 assert.equal((await (await fetch(base+'/api/state')).json()).projects[0].artStyle,'bold-line');

 await ev("[...document.querySelectorAll('.stepper button')].find(b=>b.innerText.includes('Scene Production')).click()");await wait(1400);
 assert.equal(await ev("document.body.innerText.includes('Action timeline')"),true);
 assert.equal(await ev("document.body.innerText.includes('Bold Line Stickman')"),true);
 assert.ok(await ev("document.querySelectorAll('canvas').length")>0);
 if(process.env.SMOKE_EDITOR_SCREENSHOT){const shot=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(process.env.SMOKE_EDITOR_SCREENSHOT,Buffer.from(shot.data,'base64'))}
 await ev("[...document.querySelectorAll('.tabs button')].find(b=>b.textContent==='Characters').click()");await wait(250);
 await ev("[...document.querySelectorAll('button')].find(b=>b.textContent==='Save character template').click()");await wait(400);
 assert.equal((await (await fetch(base+'/api/state')).json()).characterTemplates.length,1);
 await ev("[...document.querySelectorAll('.stepper button')].find(b=>b.innerText.includes('Creative Studio')).click()");await wait(150);
 const setTitle=val=>ev(`(()=>{let i=[...document.querySelectorAll('label.field')].find(x=>x.textContent.startsWith('Title')).querySelector('input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(val)});i.dispatchEvent(new Event('input',{bubbles:true}));return i.value})()`);
 await setTitle('First saved title');
 await ev("window.originalFetch=window.fetch;window.fetch=async(...args)=>{const response=await window.originalFetch(...args);if(args[1]?.method==='PUT'&&String(args[0]).includes('/projects/'))await new Promise(r=>setTimeout(r,1200));return response}");
 await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Save changes')).click()");await wait(350);await setTitle('New unsaved edit while saving');await wait(1500);
 assert.equal(await ev("[...document.querySelectorAll('label.field')].find(x=>x.textContent.startsWith('Title')).querySelector('input').value"),'New unsaved edit while saving');
 assert.equal(await ev("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Save changes')).disabled"),false);
 await ev("window.fetch=window.originalFetch;[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Save changes')).click()");await wait(400);
 assert.equal((await (await fetch(base+'/api/state')).json()).projects[0].title,'New unsaved edit while saving');
 await ev("document.querySelector('.nav-list button[aria-label=\"Asset & Motion Library\"]').click()");await wait(700);
 assert.equal(await ev("document.querySelectorAll('.art-style-option').length"),6);
 const previews=new Set();
 for(const style of artStyleIds){
  await ev(`document.querySelector('input[type=radio][value=${style}]').click()`);await wait(500);
  assert.equal(await ev(`document.querySelector('input[type=radio][value=${style}]').checked`),true);
  const png=await ev("document.querySelector('.player-wrap canvas')?.toDataURL('image/png')");assert.ok(png?.startsWith('data:image/png'));previews.add(png);
 }
 assert.equal(previews.size,6);
 await ev("[...document.querySelectorAll('.nav-list button')].find(b=>b.textContent.includes('Settings')).click()");await wait(200);
 await ev("[...document.querySelectorAll('.segments button')].find(b=>b.textContent==='light').click()");for(let i=0;i<20&&await ev("document.documentElement.dataset.theme")!=='light';i++)await wait(100);assert.equal(await ev("document.documentElement.dataset.theme"),'light');
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(300);
 assert.equal(await ev("document.documentElement.scrollWidth <= window.innerWidth + 2"),true);
 if(process.env.SMOKE_MOBILE_SCREENSHOT){const shot=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(process.env.SMOKE_MOBILE_SCREENSHOT,Buffer.from(shot.data,'base64'))}
 await ev("document.querySelector('.nav-list button[aria-label=\"Create Video\"]').click()");await wait(300);
 assert.equal(await ev("document.querySelector('input[type=radio][value=bold-line]').checked"),true);
 assert.equal(await ev("document.documentElement.scrollWidth <= window.innerWidth + 2"),true);
 assert.deepEqual(errors,[]);console.log('Browser smoke passed: desktop dashboard, six artwork selectors, distinct rendered previews and persistence, project editor/ThreeCanvas, template save, delayed save race, appearance and mobile artwork selector without overflow.');
}finally{ws?.close();browser.kill('SIGTERM');server.kill('SIGTERM');await wait(500);await rm(temp,{recursive:true,force:true}).catch(()=>{})}
