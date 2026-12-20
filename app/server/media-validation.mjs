import {open} from 'node:fs/promises';
import {extname} from 'node:path';
const formatByExtension={'.wav':'wav','.mp3':'mp3','.m4a':'mov','.ogg':'ogg','.flac':'flac'};
export async function audioInputOptions(path,name){
 const ext=extname(name).toLowerCase(),format=formatByExtension[ext];if(!format)throw Object.assign(Error('Unsupported audio format'),{status:415});
 const fd=await open(path,'r');let bytes;try{const buf=Buffer.alloc(16);const r=await fd.read(buf,0,buf.length,0);bytes=buf.subarray(0,r.bytesRead)}finally{await fd.close()}
 const tag=(start,n)=>bytes.subarray(start,start+n).toString('ascii');
 const valid=ext==='.wav'?['RIFF','RF64','BW64'].includes(tag(0,4))&&tag(8,4)==='WAVE':ext==='.mp3'?tag(0,3)==='ID3'||(bytes.length>=2&&bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0):ext==='.m4a'?tag(4,4)==='ftyp':ext==='.ogg'?tag(0,4)==='OggS':tag(0,4)==='fLaC';
 if(!valid)throw Object.assign(Error('File signature does not match the selected audio format'),{status:415});
 return ['-protocol_whitelist','file,pipe','-format_whitelist',format,'-f',format];
}
