import {openSync,closeSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
/** One local process owns a workspace. No killing of other processes. */
export function lockWorkspace(dir){
 const path=join(dir,'.workspace.lock'),token=randomUUID(),owner={pid:process.pid,token};
 let fd;
 for(let i=0;i<2;i++){
  try{fd=openSync(path,'wx',0o600);break}catch(e){
   if(e.code!=='EEXIST')throw e;
   let existing;try{existing=JSON.parse(readFileSync(path,'utf8'))}catch{throw Error('Workspace lock cannot be verified. Close other studio processes before checking the lock.')}
   if(!Number.isInteger(existing.pid)||existing.pid<1)throw Error('Workspace lock cannot be verified.');
   try{process.kill(existing.pid,0);throw Error('Workspace is already open in another Wanderer process.')}catch(e){if(e.code!=='ESRCH')throw e}
   // Only remove the exact dead owner observed above.
   if(JSON.parse(readFileSync(path,'utf8')).token!==existing.token)throw Error('Workspace lock changed; retry startup.');
   unlinkSync(path);
  }
 }
 if(fd===undefined)throw Error('Workspace already locked');
 try{writeFileSync(fd,JSON.stringify(owner))}finally{closeSync(fd)}
 let released=false;return ()=>{if(released)return;released=true;try{if(JSON.parse(readFileSync(path,'utf8')).token===token)unlinkSync(path)}catch{}};
}
