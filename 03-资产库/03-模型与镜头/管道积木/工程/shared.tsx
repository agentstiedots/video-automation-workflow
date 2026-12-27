import React from 'react';
import {AbsoluteFill, interpolate, Easing, useCurrentFrame, useVideoConfig} from 'remotion';
import sample from '../数据/工单动效数据.json';

export const order = sample.work_orders[0];
export const result = sample.output_rows[0];
export const missing = sample.output_rows[1];
export const peak = sample.trace.max_recorded_c[0];
export const data = sample;
export const colors = {blue:'#2457a4', violet:'#5d49a4', teal:'#186e62', hot:'#a6451f', ink:'#142740'};
export const blend = (a:number,b:number,t:number) => a+(b-a)*t;
export const celsius = (v:number|null) => v===null ? '—' : `${v}℃`;
export function progress(time:number,start:number,end:number) {
  return interpolate(time,[start,end],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,.82,.29,1)});
}
export function useSeconds() { return useCurrentFrame()/useVideoConfig().fps; }
export function reveal(amount:number,distance=16): React.CSSProperties {
  return {opacity:amount, transform:`translateY(${blend(distance,0,amount)}px)`};
}
export function Stage({source,title,children,accent=colors.blue,transparent=false}: React.PropsWithChildren<{source:string,title:string,accent?:string,transparent?:boolean}>) {
  return <AbsoluteFill className={transparent?'stage stage-clear':'stage'} style={{'--accent': accent} as React.CSSProperties}>
    <div className="heading"><div className="kicker"><i/>{source}</div><h1>{title}</h1></div>
    <div className="workarea">{children}</div>
    <div className="footer"><span>Foundry 全解 03</span><span>工单教学示例</span></div>
  </AbsoluteFill>;
}
export const Panel = ({className='',children,style}: React.PropsWithChildren<{className?:string;style?:React.CSSProperties}>) => <div className={`panel ${className}`} style={style}>{children}</div>;
export function PanelHead({label,detail}: {label:string;detail?:string}) {
  return <div className="panel-head"><b>{label}</b>{detail&&<span>{detail}</span>}</div>;
}
export function Badge({children,tone='blue'}:React.PropsWithChildren<{tone?:'blue'|'violet'|'teal'|'hot'|'grey'}>) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Pointer({x,y,opacity=1,click=0}:{x:number;y:number;opacity?:number;click?:number}) {
  return <svg className="pointer" style={{left:x,top:y,opacity}} width="65" height="65" viewBox="0 0 65 65" aria-hidden="true">
    {click>0&&<circle cx="14" cy="12" r={blend(5,28,click)} fill="none" stroke={colors.blue} strokeWidth="2" opacity={1-click}/>}
    <path d="M14 11L14 46L23 37L31 51L37 47L29 34L44 33Z" fill={colors.ink} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round"/>
  </svg>;
}
export function ResultRow({measured=true,rule=true,verdict=true}: {measured?:boolean;rule?:boolean;verdict?:boolean}) {
  return <div className="result-grid result-line"><strong>{result.work_order_id}</strong><span>{result.device_id}</span><span className={measured?'violet-text':''}>{measured?celsius(result.max_recorded_c):'—'}</span><span className={rule?'teal-text':''}>{rule?celsius(result.limit_c):'—'}</span><span>{verdict&&<Badge tone="hot">{result.status} +{celsius(result.difference_c)}</Badge>}</span></div>;
}
