import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {fps, length, paperLength, paperStart, previewLength, previewStart, ToolAction} from './tool-action-scene';

registerRoot(()=> <>
  <Composition id="ToolsInMotion" component={ToolAction} defaultProps={{sound:false}} width={1920} height={1080} fps={fps} durationInFrames={length}/>
  <Composition id="ReturnBatches" component={ToolAction} defaultProps={{sound:false,offset:previewStart}} width={1920} height={1080} fps={fps} durationInFrames={previewLength}/>
  <Composition id="PaperCut" component={ToolAction} defaultProps={{sound:false,offset:paperStart,sketch:true}} width={1920} height={1080} fps={fps} durationInFrames={paperLength}/>
  <Composition id="ToolsWithVoice" component={ToolAction} defaultProps={{sound:true}} width={1920} height={1080} fps={fps} durationInFrames={length}/>
</>);
