import React from 'react';
import {AbsoluteFill, Composition, OffthreadVideo, Sequence, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import {ToolAction, fps, paperLength, paperStart} from './tool-action-scene';
import {place} from './stage';
import cues from './cues.json';

const filmStart = 1459;
const queryHold = 32;
const leadFrames = paperStart + queryHold;
const insertFrames = leadFrames + paperLength;

function Insert({captions}:{captions:boolean}) {
  const frame=useCurrentFrame();
  const sec=(filmStart+frame)/fps;
  const cue=captions&&sec<75.905?cues.find(([a,b])=>Number(a)<=sec&&sec<Number(b)):undefined;
  return <AbsoluteFill style={{fontFamily:'"PingFang SC",sans-serif'}}>
    <Sequence from={0} durationInFrames={leadFrames} name="筛选工具、运行查单、回包写入">
      <ToolAction sound={false} sketch queryHold={queryHold}/>
    </Sequence>
    <Sequence from={leadFrames} durationInFrames={paperLength} name="已通过的像素手绘短样">
      <OffthreadVideo src={staticFile('approved-paper-cut.mp4')} muted style={{width:'100%',height:'100%'}}/>
    </Sequence>
    {cue&&<div style={{...place(64,977,1792,74),zIndex:25,display:'flex',justifyContent:'center',alignItems:'center'}}>
      <div style={{fontSize:43,fontWeight:560,color:'white',background:'rgba(12,18,15,.79)',borderRadius:10,
        padding:'7px 20px 10px',lineHeight:1.18,letterSpacing:.15,whiteSpace:'nowrap'}}>{cue[2]}</div>
    </div>}
  </AbsoluteFill>;
}
registerRoot(()=> <Composition id="ApprovedToolInsert" component={Insert} defaultProps={{captions:true}}
  width={1920} height={1080} fps={fps} durationInFrames={insertFrames}/>);
