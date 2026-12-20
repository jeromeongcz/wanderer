import {test} from 'node:test';
import assert from 'node:assert/strict';
import {providerLaunch} from '../app/server/providers/provider-launch.mjs';

// Simulated npm global folder: the package is found through PATH, not the current folder.
const dir='C:\\Users\\me\\AppData\\Roaming\\npm', root=dir+'\\node_modules\\@anthropic-ai\\claude-code';
const launchWith=files=>(name,bin)=>providerLaunch(name,{platform:'win32',path:dir,exists:p=>p in files,read:p=>{if(!(p in files))throw Error('missing');return files[p]}});

test('Claude Code native entry is launched directly from its own package', ()=>{
  const files={[root+'\\package.json']:JSON.stringify({name:'@anthropic-ai/claude-code',bin:{claude:'bin/claude.exe'}}),[root+'\\bin\\claude.exe']:''};
  assert.deepEqual(launchWith(files)('claude'),{bin:root+'\\bin\\claude.exe',args:[]});
});

test('JavaScript entry still runs through Node, and missing installs fall back to PATH lookup', ()=>{
  const js={[root+'\\package.json']:JSON.stringify({name:'@anthropic-ai/claude-code',bin:{claude:'cli.js'}}),[root+'\\cli.js']:''};
  assert.deepEqual(launchWith(js)('claude').args,[root+'\\cli.js']);
  assert.deepEqual(launchWith({})('claude'),{bin:'claude',args:[]});
});
