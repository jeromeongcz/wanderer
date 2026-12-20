const rational=v=>{const [a,b]=String(v).split('/').map(Number);return b>0?a/b:NaN};
export function verifyRenderedVideo(probe,composition,requiresAudio=false){
 const v=probe.streams?.find(s=>s.codec_type==='video'&&s.codec_name==='h264'),audio=probe.streams?.some(s=>s.codec_type==='audio'&&s.codec_name==='aac')??false;
 const fps=rational(v?.avg_frame_rate),frames=Number(v?.nb_read_frames??v?.nb_frames),duration=Number(probe.format?.duration);
 if(!v||v.width!==composition.width||v.height!==composition.height||!Number.isFinite(fps)||Math.abs(fps-composition.fps)>1e-6||frames!==composition.durationInFrames)throw Error('Output codec, dimensions, measured FPS or frame count does not match composition');
 if(!Number.isFinite(duration)||Math.abs(duration-frames/fps)>.15||duration<=0)throw Error('Output duration mismatch');
 if(requiresAudio&&!audio)throw Error('Expected AAC audio is missing');
 return {duration,width:v.width,height:v.height,fps,frames,codec:v.codec_name,audio};
}
