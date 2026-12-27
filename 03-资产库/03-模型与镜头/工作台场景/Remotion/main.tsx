import React, {useContext} from 'react';
import {AbsoluteFill,Audio,Composition,Sequence,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import {Backdrop,Media,PaperLook,ease,green,ink,place} from './stage';
import {Graph,Helix,Projects} from './evidence';
import {CompareRuns,Handoff,Outro,PaperOutro,ToolFlow} from './workbench';
import cues from './cues.json';
import {InkEdge,notebook,pencilWash} from './paper-ink';

const FPS=24;
const cut=[0,77,177,548,868,1167,1183,1459,1823,2010,2290,2672] as const;
const monitorMatchStart=166;

function harnessFrameAt(f:number){
 // The monitor texture starts 24 frames into the same Harness capture.
 if(f<=176) return f-53;
 const elapsed=f-176;
 return Math.min(191,Math.round(123+.53*elapsed+.47*12*(1-Math.exp(-elapsed/12))));
}

function Caption({text}:{text:string}){
 return <div style={{...place(64,977,1792,74),zIndex:25,fontFamily:'"PingFang SC",sans-serif',
  display:'flex',justifyContent:'center',alignItems:'center'}}>
 <div style={{fontSize:43,fontWeight:560,color:'white',background:'rgba(12,18,15,.79)',borderRadius:10,
  padding:'7px 20px 10px',lineHeight:1.18,letterSpacing:.15,whiteSpace:'nowrap'}}>{text}</div>
 </div>;
}

function MonitorCaption(){
 return <Caption text={cues.find(([a,b])=>Number(a)<=monitorMatchStart/FPS&&monitorMatchStart/FPS<Number(b))![2]}/>;
}

function PaperFootage({name,label}:{name:string,label?:string}){
 const paper=useContext(PaperLook);
 if(!paper) return <Media name={name}/>;
 return <Backdrop>
  <div style={{...place(61,32,1798,1011),borderRadius:15,overflow:'hidden',boxShadow:'8px 12px 0 #6f695721,0 25px 45px -21px #534f4266'}}>
   <Media name={name}/>
   <div style={{...place(0,0,1798,1011),background:'#e6cfa5',mixBlendMode:'soft-light',opacity:.24,pointerEvents:'none'}}/>
   <InkEdge width={1798} height={1011} seed={8}/>
  </div>
  {label&&<div style={{...place(85,934),background:pencilWash(notebook.face),border:'1px solid #b5a68c',
   borderRadius:5,padding:'7px 13px',fontSize:22,color:notebook.ink}}>{label}</div>}
 </Backdrop>;
}
const Lasso=()=> <PaperFootage name="lasso.mp4"/>;
function Desk({showTitle=true}:{showTitle?:boolean}={}){
 const t=useCurrentFrame()/FPS;
 const paper=useContext(PaperLook);
 const enter=ease(t,.16,.68),out=ease(t,1.47,2.22);
 return <AbsoluteFill style={{background:'#dce9d9',color:ink,overflow:'hidden'}}>
   {paper?<PaperFootage name="blender-desk-action.mp4"/>:<Media name="blender-desk-action.mp4"/>}
   {showTitle&&paper&&<div style={{...place(103,95,576,298),opacity:enter*(1-out),background:'linear-gradient(90deg,#f9f1dfed,#f9f1dfbd 72%,#f9f1df00)',borderRadius:7}}/>}
   {showTitle&&<>
   <div style={{...place(126,106),fontSize:31,fontWeight:670,opacity:enter*(1-out),letterSpacing:3}}>刘大胆</div>
   <div style={{...place(121,153),fontSize:80,lineHeight:1.09,letterSpacing:-4,fontWeight:760,opacity:enter*(1-out),
    transform:`translateY(${(1-enter)*16}px)`,textShadow:'0 0 19px #e8f0e5ab'}}>把有意思的 AI<br/>跑一遍</div>
   <div style={{...place(126,353,80*enter*(1-out),4),background:green}}/>
   </>}
 </AbsoluteFill>
}
function IntroIdentity(){
 const f=useCurrentFrame();
 const lasso=f<cut[1];
 const sideNoteIn=ease(f,79,91);
 const noteOut=1-ease(f,117,145);
 const headlineIn=.88+.12*ease(f,0,10);
 const methodIn=ease(f,13,27);
 const promiseIn=ease(f,39,55);
 const promiseOut=1-ease(f,123,149);
 const current=cues.find(([a,b])=>Number(a)<=f/FPS&&f/FPS<Number(b));
 return <PaperLook.Provider value={true}><AbsoluteFill style={{fontFamily:'"PingFang SC",sans-serif',color:notebook.ink}}>
  <Sequence from={0} durationInFrames={cut[1]}><Lasso/></Sequence>
  <Sequence from={cut[1]} durationInFrames={monitorMatchStart-cut[1]}><Desk showTitle={false}/></Sequence>
  {lasso?<div style={{...place(143,87,1210,263),opacity:headlineIn}}>
   <div style={{display:'flex',alignItems:'baseline',gap:30}}>
    <div style={{fontSize:101,fontWeight:770,letterSpacing:2,lineHeight:1.08}}>我是刘大胆</div>
    <div style={{fontSize:51,fontWeight:660,color:notebook.blue,letterSpacing:1}}>自己上手测 AI</div>
   </div>
   <div style={{width:126,height:5,background:'#a76343',borderRadius:'48%',marginTop:14}}/>
   <div style={{fontSize:55,fontWeight:650,marginTop:22,opacity:methodIn,
     transform:`translateY(${11*(1-methodIn)}px)`}}>
    挑不同的开源 AI，自己装、拿任务跑
   </div>
  </div>:<div style={{...place(120+32*(1-sideNoteIn),153,570,392),boxSizing:'border-box',padding:'36px 39px',
   opacity:sideNoteIn*noteOut,transform:`rotate(${-1.7*(1-sideNoteIn)}deg)`,
   borderRadius:13,background:pencilWash(notebook.body),boxShadow:'9px 13px 0 #57472a37'}}>
    <InkEdge width={570} height={392} seed={78} color={notebook.blue}/>
    <div style={{fontSize:34,color:notebook.blue,fontWeight:650,letterSpacing:1}}>刘大胆的实测手记</div>
    <div style={{fontSize:55,fontWeight:730,marginTop:24,lineHeight:1.15}}>拿不同任务来试</div>
    <div style={{...place(41,202,469,1.5),background:'#998776'}}/>
    <div style={{...place(40,231),fontSize:38,color:notebook.blue,fontWeight:650}}>Harness² · 查工单</div>
    <div style={{...place(40,309),fontSize:38,color:notebook.ink,fontWeight:650}}>OpenUI · 问业务</div>
  </div>}
  <div style={{...place(142,811),display:'inline-block',padding:'13px 27px 15px',
    fontSize:54,fontWeight:710,whiteSpace:'nowrap',letterSpacing:.5,color:'#fff5db',
    background:pencilWash(notebook.blue),borderRadius:11,
    transform:`translateY(${17*(1-promiseIn)}px)`,opacity:promiseIn*promiseOut}}>
    关注我，看不同工具能做什么、卡在哪
  </div>
  {current&&<Caption text={current[2]}/>}
 </AbsoluteFill></PaperLook.Provider>;
}

function HarnessBridge(){
 return <Backdrop source="调试入口" chapter="DeepSeek Harness">
   <div style={{...place(105,196,1710,642),background:'#fcfbf7',border:'1px solid #afc2b1',borderRadius:22,overflow:'hidden'}}>
    <div style={{background:'#eef3e9',padding:'14px 27px',fontSize:25,fontWeight:600}}>工作台 › 运行会话</div>
    <div style={{padding:'90px 78px',fontSize:82,fontWeight:720}}>回到调试现场</div>
   </div>
 </Backdrop>
}
function Archive(){return <PaperFootage name="archive.mp4"/>}
const scenes=[Lasso,Desk,Projects,Graph,Helix,HarnessBridge,Archive,ToolFlow,Handoff,CompareRuns,Outro];

function Film({sound,subtitles,paper=false,monitorMatch=false}:{sound:boolean,subtitles:boolean,paper?:boolean,monitorMatch?:boolean}){
 const frame=useCurrentFrame();
 const sec=frame/FPS;
 const current=subtitles?cues.find(([a,b])=>Number(a)<=sec&&sec<Number(b)):undefined;
 return <PaperLook.Provider value={paper}><AbsoluteFill style={{background:'#e7eee1',fontFamily:'"PingFang SC",sans-serif'}}>
   {scenes.map((Scene,i)=><Sequence name={['拉窗','工作台','往期实测','业务关系','Helix Foundry','调试入口','历史会话','工具管理','Agent 协作','两次运行','片尾'][i]}
      key={i} from={cut[i]} durationInFrames={cut[i+1]-cut[i]}>
     {monitorMatch&&Scene===Projects?<Projects harnessFrame={harnessFrameAt(frame)}/>:paper&&Scene===Outro?<PaperOutro/>:<Scene/>}
   </Sequence>)}
   {current&&<Caption text={current[2]}/>}
   {sound&&<Audio src={staticFile('master.wav')}/>}
 </AbsoluteFill></PaperLook.Provider>
}

function Root(){return <>
  <Composition id="LiuIntroClarity" component={IntroIdentity} width={1920} height={1080} fps={FPS} durationInFrames={monitorMatchStart}/>
  <Composition id="LiuDadanFilm" component={Film} defaultProps={{sound:true,subtitles:true}} width={1920} height={1080} fps={FPS} durationInFrames={cut[cut.length-1]}/>
  <Composition id="LiuPaperFilm" component={Film} defaultProps={{sound:false,subtitles:true,paper:true}} width={1920} height={1080} fps={FPS} durationInFrames={cut[cut.length-1]}/>
  <Composition id="LiuMonitorMatch" component={Film} defaultProps={{sound:false,subtitles:true,paper:true,monitorMatch:true}} width={1920} height={1080} fps={FPS} durationInFrames={cut[cut.length-1]}/>
  <Composition id="MonitorCaption" component={MonitorCaption} width={1920} height={1080} fps={FPS} durationInFrames={1}/>
  <Composition id="LiuDadanVisual" component={Film} defaultProps={{sound:false,subtitles:false}} width={1920} height={1080} fps={FPS} durationInFrames={cut[cut.length-1]}/>
</>}
registerRoot(Root);
