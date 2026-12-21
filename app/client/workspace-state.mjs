// Reconcile an asynchronous save without replacing edits made while it was in progress.
export function reconcileSave(current,saved,unchanged){
 if(unchanged)return saved;
 return {...current,id:saved.id,revision:saved.revision,updated:saved.updated,approved:false,scenes:current.scenes.map(s=>({...s,approved:false}))};
}
export function attachRecording(scene,target,expected,asset){
 if(target==='music'){
  if(JSON.stringify(scene.music)!==JSON.stringify(expected))return null;
  return {music:{assetId:asset.id,volume:.4}};
 }
 const cue=scene.cues.find(c=>c.id===target);
 if(!cue||cue.text!==expected?.text||cue.speaker!==expected?.speaker||cue.assetId!==expected?.assetId)return null;
 return {cues:scene.cues.map(c=>c.id===target?{...c,assetId:asset.id,envelope:asset.envelope}:c)};
}
