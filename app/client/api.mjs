export async function request(path,data,method=data===undefined?'GET':'POST'){
 const res=await fetch('/api'+path,{method,headers:{'x-wanderer-studio':'1',...(data===undefined?{}:{'content-type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});
 let v;try{v=await res.json()}catch{throw Error('Studio returned an invalid response')};if(!res.ok)throw Error(v.error??'Request failed');return v;
}
export async function importAudio(file){
 const res=await fetch('/api/assets/audio',{method:'POST',headers:{'x-wanderer-studio':'1','x-file-name':encodeURIComponent(file.name),'content-type':'application/octet-stream'},body:file});const data=await res.json();if(!res.ok)throw Error(data.error||'Upload failed');return data;
}
export const uid=()=>crypto.randomUUID().slice(0,12);
export async function clipboard(text){await navigator.clipboard.writeText(text)}
