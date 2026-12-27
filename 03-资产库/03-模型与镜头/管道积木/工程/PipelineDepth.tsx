import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {order,result,peak,data,colors,blend,progress,reveal,useSeconds,celsius} from './shared';
import './pipeline-depth.css';

type Point = readonly [number,number];
const approachFrames = 45;
const board = {
  input:[512,785],
  match:[656,474],
  window:[1046,577],
  maximum:[1374,638],
  output:[1663,726],
} satisfies Record<string,Point>;
const rails = [
  {points:[board.input,[537,748],[531,692],[598,624],[615,532],board.match] as Point[],start:1.96,end:2.86,color:colors.blue,label:`${data.temperature_readings.length} 条读数`},
  {points:[board.match,[708,500],[824,546],[935,596],[1003,614],board.window] as Point[],start:3.42,end:4.52,color:colors.violet,label:`${data.temperature_readings.filter(r=>r.device_id===order.device_id).length} 条`},
  {points:[board.window,[1093,612],[1185,644],[1274,677],[1336,680],board.maximum] as Point[],start:5.38,end:6.57,color:colors.violet,label:`${data.included_readings.length} 条`},
  {points:[board.maximum,[1441,675],[1504,706],[1584,740],board.output] as Point[],start:7.28,end:8.84,color:colors.teal,label:celsius(result.max_recorded_c)},
];
function along(points:Point[],amount:number):Point {
  const distances=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let remaining=amount*distances.reduce((a,b)=>a+b,0);
  for(let i=0;i<distances.length;i++){
    if(remaining<=distances[i]) return [blend(points[i][0],points[i+1][0],remaining/distances[i]),blend(points[i][1],points[i+1][1],remaining/distances[i])];
    remaining-=distances[i];
  }
  return points[points.length-1];
}
function Route({points,start,end,color,label,time}: (typeof rails)[number] & {time:number}) {
  const p=progress(time,start,end);
  const pairs=points.map(pt=>pt.join(',')).join(' ');
  const [x,y]=along(points,p);
  const packet=progress(time,start,start+.14)*(1-progress(time,end-.11,end+.09));
  return <g>
    <polyline points={pairs} fill="none" stroke="#f6fbff" strokeWidth="8" strokeLinejoin="round" opacity={p*.86}/>
    <polyline points={pairs} fill="none" stroke={color} strokeWidth="3.5" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-p} opacity={p>.001?.98:0}/>
    {packet>0&&<g transform={`translate(${x} ${y})`} opacity={packet}>
       <ellipse cy="1" rx="14" ry="7" fill={color} stroke="white" strokeWidth="3.5"/>
       <path d="M0 -5V-23" stroke={color} strokeWidth="2"/>
       <rect x="-56" y="-57" width="112" height="33" rx="3" fill="#ffffff" stroke={color} strokeWidth="1.6"/>
       <text y="-33" fontFamily="STHeiti, sans-serif" fontWeight="700" textAnchor="middle" fontSize="22" fill={color}>{label}</text>
    </g>}
  </g>;
}
function Socket({point,label,amount,accent,dx=0,dy=-60}:{point:Point,label:string,amount:number,accent:string,dx?:number,dy?:number}) {
 const [x,y]=point;const w=label.length*24+29;
 return <g opacity={amount} transform={`translate(${x} ${y})`}>
   <ellipse rx={blend(7,16,amount)} ry={blend(5,8,amount)} fill="white" fillOpacity=".9" stroke={accent} strokeWidth="2.6"/>
   <ellipse rx="6" ry="4.5" fill={accent}/>
   <path d={`M0 -6V${dy+18}H${dx}`} fill="none" stroke={accent} strokeWidth="2"/>
   <rect x={dx-w/2} y={dy-19} width={w} height="37" rx="3" fill="#f9fbff" stroke={accent} strokeWidth="1.35"/>
   <text x={dx} y={dy+9} fontFamily="STHeiti, sans-serif" fontSize="23" fontWeight="700" textAnchor="middle" fill={accent}>{label}</text>
 </g>;
}

function ReadingsRegister({time}:{time:number}) {
 const intro=progress(time,.58,1.28);
 const match=progress(time,2.74,3.26),window=progress(time,4.22,5.08),picked=progress(time,6.49,7.12);
 const shown=match<.55?'输入读数':window<.5?'设备匹配':picked<.5?'时间筛选':'保留读数中的最大值';
 const count=match<.55?data.temperature_readings.length:window<.5?data.temperature_readings.filter(r=>r.device_id===order.device_id).length:data.included_readings.length;
 return <div className="depth-register" style={{opacity:intro,transform:`translateX(${blend(-18,0,intro)}px)`}}>
   <div className="depth-register-head"><strong>{shown}</strong><span>{count} / {data.temperature_readings.length} 条</span></div>
   <div className="depth-window">{order.device_id}<i/>{order.start_time}–{order.end_time}</div>
   <div className="depth-row depth-column-label"><span>设备</span><span>读数时刻</span><span>温度</span></div>
   {data.temperature_readings.map((r)=>{
     const rejected=data.excluded_readings.find(e=>e.device_id===r.device_id&&e.reading_time===r.reading_time);
     const fade=!rejected?0:rejected.device_id!==order.device_id?match:window;
     const isPeak=r.device_id===peak.device_id&&r.reading_time===peak.reading_time;
     return <div className="depth-row" key={`${r.device_id}-${r.reading_time}`} style={{background:isPeak&&picked>.35?'#e6f4ed':undefined,borderLeftColor:isPeak&&picked>.35?colors.teal:'transparent'}}>
       <span style={{opacity:blend(1,.44,fade),textDecoration:fade>.6?'line-through':undefined}}>{r.device_id}</span>
       <span style={{opacity:blend(1,.44,fade),textDecoration:fade>.6?'line-through':undefined}}>{r.reading_time}</span>
       <b style={{opacity:blend(1,.44,fade),textDecoration:fade>.6?'line-through':undefined,color:isPeak&&picked>.35?colors.teal:undefined}}>{celsius(r.temperature_c)}</b>
       {rejected&&fade>.3&&<span className="depth-rejection" style={{opacity:fade}}>{rejected.reason}</span>}
     </div>;
   })}
 </div>;
}
export function PipelineDepth() {
 const time=useSeconds();const frame=useCurrentFrame();
 const inSocket=progress(time,1.9,2.15),match=progress(time,2.63,3.07),window=progress(time,4.31,4.85),max=progress(time,6.42,6.87),out=progress(time,8.15,8.75);
 const box=progress(time,7.7,8.47),write=progress(time,8.88,9.36);
 const arrivalX=1632+progress(time,8.87,9.13)*65, arrivalY=801;
 return <AbsoluteFill className="pipeline-depth">
   {frame<approachFrames?<Sequence durationInFrames={approachFrames} layout="none"><OffthreadVideo src={staticFile('pipeline-workbench/approach.mp4')} muted style={{width:'100%',height:'100%',objectFit:'cover'}}/></Sequence>:<Img src={staticFile('pipeline-workbench/locked-frame.png')} style={{width:'100%',height:'100%',objectFit:'cover'}}/>}
   <div className="depth-light"/>
   <div className="depth-surface" style={{opacity:progress(time,1.875,2.07)}}>
     <b>读数加工层</b><span>{order.work_order_id}　·　{order.device_id}</span>
   </div>
   <div className="depth-heading" style={reveal(progress(time,.08,.62))}><div>Foundry · 数据加工</div><h1>读数怎样写进工单</h1><span>{order.work_order_id}　/　{order.device_id}</span></div>
   <svg className="depth-routing" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
     {frame>=approachFrames&&<>
       {rails.map(rail=><Route {...rail} time={time} key={rail.label+rail.start}/>)}
       <Socket point={board.input} label="IoT 输入" amount={inSocket} accent={colors.blue} dx={51} dy={-32}/>
       <Socket point={board.match} label="设备匹配" amount={match} accent={colors.blue} dx={8}/>
       <Socket point={board.window} label="时间筛选" amount={window} accent={colors.violet} dx={-11}/>
       <Socket point={board.maximum} label="取最高读数" amount={max} accent={colors.violet} dx={-8}/>
       <Socket point={board.output} label="写入工单" amount={out} accent={colors.teal} dx={-14}/>
       <path d={`M${board.output.join(' ')}V${arrivalY}H${arrivalX}`} stroke={colors.teal} strokeWidth="3" fill="none" opacity={out}/>
     </>}
   </svg>
   <ReadingsRegister time={time}/>
   <div className="depth-output" style={{opacity:box,transform:`translateY(${blend(13,0,box)}px)`}}>
     <div className="depth-output-caption">加工结果　<span>最高读数写入</span></div>
     <div className="depth-output-fields"><div><span>工单号</span><b>{result.work_order_id}</b></div><div><span>设备</span><b>{result.device_id}</b></div><div className="depth-written" style={{background:write>.1?'#e6f4ed':undefined}}><span>最高读数</span><b style={{color:colors.teal}}>{write>.32?celsius(result.max_recorded_c):'—'}</b></div></div>
   </div>
   <div className="depth-evidence">工单教学示例</div>
 </AbsoluteFill>;
}
