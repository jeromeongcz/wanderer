import React from 'react';
import {Composition,registerRoot} from 'remotion';
import {Film} from './film.jsx';
import {ReferenceFilm} from './reference.jsx';
import {sampleProject,framesFor,dimensions} from '../app/shared/domain.mjs';
const sample=sampleProject();
function Root(){return <><Composition id="Wanderer" component={Film} defaultProps={{project:sample,mediaUrls:{},silent:false}} width={720} height={1280} fps={60} durationInFrames={540} calculateMetadata={({props})=>({...dimensions(props.project),fps:props.project.fps,durationInFrames:framesFor(props.project)})}/><Composition id="Reference" component={ReferenceFilm} width={720} height={1280} fps={60} durationInFrames={540}/></>}
registerRoot(Root);
