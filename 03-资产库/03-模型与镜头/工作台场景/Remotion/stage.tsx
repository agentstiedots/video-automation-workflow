import React, {createContext, CSSProperties, ReactNode, useContext} from 'react';
import {AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {InkEdge, notebook, pencilWash} from './paper-ink';

export const PaperLook = createContext(false);

export const ink='#20342c', muted='#52685c', green='#347457', mint='#e4eee4', white='#fcfbf7', line='#d8ddd2', warm='#f0e3cb';
export const font='"PingFang SC","Helvetica Neue",sans-serif';
export const mono='"SF Mono","Menlo",monospace';
export const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export const ease=(t:number,a:number,b:number)=>Easing.bezier(.22,.74,.24,1)(clamp((t-a)/(b-a)));
export const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
export const shadow='0 3px 9px #21372b18, 0 24px 70px -26px #253c3552';
export const tab=(active:boolean):CSSProperties=>({padding:'13px 18px',whiteSpace:'nowrap',borderRadius:8,background:active?'#dcebe0':'transparent',fontWeight:active?650:480,color:active?ink:muted});
export const card=(bg=white):CSSProperties=>({background:bg,border:'1px solid '+line,borderRadius:15,boxShadow:'0 8px 22px -12px #2a443b50'});
export const place=(x:number,y:number,w?:number,h?:number):CSSProperties=>({position:'absolute',left:x,top:y,width:w,height:h});

export function Backdrop({children,chapter,source,accent='#dcecdf'}:{children:ReactNode,chapter?:string,source?:string,accent?:string}){
 const frame=useCurrentFrame();
 const paper=useContext(PaperLook);
 return <AbsoluteFill style={{fontFamily:font,color:ink,background:paper
    ? 'radial-gradient(ellipse at 64% 36%,#fff7e4,#e6d4b3 84%)'
    : `radial-gradient(ellipse at ${52+Math.sin(frame/132)*6}% 72%,${accent} 0%, transparent 68%), linear-gradient(125deg,#f5f0e5,#eceee3 66%,#e7ede0)`,overflow:'hidden'}}>
   <AbsoluteFill style={{pointerEvents:'none',backgroundImage:`url(${staticFile('paper.png')})`,opacity:paper?.76:.22,mixBlendMode:'multiply'}}/>
   {paper&&<AbsoluteFill style={{pointerEvents:'none',maskImage:'linear-gradient(#0009,transparent 88%)',
    backgroundImage:'radial-gradient(#81674737 1.1px,transparent 1.4px)',backgroundSize:'25px 25px'}}/>}
   {chapter&&<div style={{...place(115,46),display:'flex',alignItems:'center',gap:14,fontSize:26,fontWeight:660}}>
    <span style={{height:12,width:12,display:'inline-block',borderRadius:3,background:green}}/>刘大胆<span style={{opacity:.4}}>／</span>{chapter}</div>}
   {source&&<div style={{position:'absolute',right:115,top:51,color:muted,fontSize:22,letterSpacing:.6}}>{source}</div>}
   {children}
 </AbsoluteFill>
}

export function Media({name,start=0,speed=1,style,video=true}:{name:string,start?:number,speed?:number,style?:CSSProperties,video?:boolean}){
 const s:CSSProperties={width:'100%',height:'100%',objectFit:'cover',display:'block',...style};
 return video?<OffthreadVideo muted src={staticFile(name)} trimBefore={Math.round(start*24)} playbackRate={speed} style={s}/>:<Img src={staticFile(name)} style={s}/>;
}

export function Win({title,aside,children,style}:{title:string,aside?:string,children:ReactNode,style?:CSSProperties}){
 const paper=useContext(PaperLook);
 return <div style={{...place(108,117,1704,827),border:'1px solid '+(paper?notebook.line:'#b9c9bd'),borderRadius:paper?16:22,
    boxShadow:paper?'7px 11px 0 #6f695724, 0 30px 70px -35px #534f4276':shadow,
    background:paper?pencilWash(notebook.body):white,overflow:'hidden',...style}}>
    <div style={{height:56,display:'flex',alignItems:'center',gap:18,padding:'0 23px',background:paper?pencilWash('#e5e4d0'):'#f5f6ee',borderBottom:'1px solid '+(paper?notebook.line:line),fontSize:23}}>
      <div style={{display:'flex',gap:7}}>{['#c3c9bf','#c3c9bf','#9ab9a5'].map((c,i)=><span key={i} style={{width:11,height:11,borderRadius:11,background:c}}/>)}</div>
      <span style={{fontWeight:630}}>{title}</span><span style={{marginLeft:'auto',color:muted,fontSize:20}}>{aside}</span>
    </div>
    <div style={{position:'absolute',inset:'57px 0 0',overflow:'hidden'}}>{children}</div>
    {paper&&<InkEdge width={1704} height={827} seed={10}/>}
 </div>
}

export function Pointer({x,y,press=0}:{x:number,y:number,press?:number}){
 return <div style={{...place(x,y,35,41),pointerEvents:'none',transform:`scale(${1-press*.11})`,transformOrigin:'0% 0%',filter:'drop-shadow(1px 3px 3px #161d275a)',zIndex:18}}>
 <svg viewBox="0 0 30 39" width="35" height="41"><path d="M 2 2 L 4 34 L 12 25 L 19 37 L 24 34 L 17 22 L 28 20 Z" stroke="white" strokeWidth="2" strokeLinejoin="round" fill="#17382b"/></svg>
 </div>
}

export function ClickCue({x,y,t,at}:{x:number,y:number,t:number,at:number}){
 const p=(t-at)/.36;
 if(p<0||p>1)return null;
 return <div style={{...place(x-11,y-11,22,22),border:'2px solid #369668',borderRadius:'50%',transform:`scale(${.75+p*2.1})`,opacity:1-p,zIndex:17,pointerEvents:'none'}}/>;
}

export function Sprite({x,y,t,intent='watch',scale=3,flip=false}:{x:number,y:number,t:number,intent?:'walk'|'tap'|'watch'|'check'|'arrive',scale?:number,flip?:boolean}){
 const stepped=Math.floor(t*13);
 const mayWalk=intent==='walk'||(intent==='arrive'&&t<.75);
 const dx=intent==='arrive'?-83*(1-ease(t,0,.8)):0;
 const poses=mayWalk?['walk-a','walk-b']:[intent==='arrive'?'inspect':intent==='watch'?'inspect':intent];
 const yLift=mayWalk?-2*(stepped%2):intent==='tap'?-1:0;
 return <div style={{...place(x+dx,y+yLift,48*scale,40*scale),zIndex:19}}>
   <div style={{position:'absolute',width:29*scale,height:4*scale,left:10*scale,bottom:1,background:'#334b3729',filter:'blur(3px)',borderRadius:'50%'}}/>
   <Img src={staticFile(poses[stepped%poses.length]+'.svg')} style={{position:'absolute',width:'100%',height:'100%',imageRendering:'pixelated',transform:flip?'scaleX(-1)':'none'}}/>
 </div>
}

export function Hint({x,y,title,detail,bg=white,w=380}:{x:number,y:number,title:string,detail?:string,bg?:string,w?:number}){
 return <div style={{...place(x,y,w),...card(bg),padding:'19px 24px',fontSize:29,fontWeight:650,lineHeight:1.25}}>
  {title}{detail&&<div style={{fontWeight:470,fontSize:23,marginTop:8,color:muted}}>{detail}</div>}
 </div>
}

export function Level({fill,tone=green}:{fill:number,tone?:string}){
 return <div style={{height:13,borderRadius:11,background:'#e8ece2',overflow:'hidden'}}>
  <div style={{height:'100%',width:`${clamp(fill)*100}%`,borderRadius:11,background:tone}}/>
 </div>
}
export function move(t:number,points:readonly (readonly [number,number,number])[]){
 const i=points.findIndex(p=>p[0]>t);
 if(i===0)return points[0].slice(1) as [number,number];
 if(i<0)return points.at(-1)!.slice(1) as [number,number];
 const [a,x,y]=points[i-1], [b,u,v]=points[i], k=ease(t,a,b);
 return [mix(x,u,k),mix(y,v,k)] as [number,number];
}
