import React from 'react';
import {AbsoluteFill,Easing,Freeze,Img,interpolate,staticFile,useCurrentFrame} from 'remotion';
import {pathPoint} from './PipelinePlan';
import {SourceOverviewV7} from './PipelineEdit';
import {blend,celsius,colors,data,order,peak,progress,result} from './shared';
import timing from './pipeline-ending-timing.json';
import narrationTiming from './narration-v7-timing.json';
import readingTiming from './reading-pause-timing.json';

export const pipelineEndingFrames=timing.frames;
export const pipelineOpeningFrames=120;
export const pipelineSourcesOpeningFrames=98;
type Point=readonly [number,number];
type Palette=readonly [string,string];
const ink='#152c40',quiet='#536b80';
const blue=[colors.blue,'#e8f1fa'] as const;
const violet=[colors.violet,'#eee9f8'] as const;
const green=[colors.teal,'#e4f2ec'] as const;
const rule=data.trace.limit_c.find(item=>item.device_id===order.device_id)!;
const reading=celsius(peak.temperature_c);
const ceiling=celsius(rule.limit_c);
const excess=`+${celsius(result.difference_c)}`;

function Text({x,y,size=28,color=ink,weight=700,children}:React.PropsWithChildren<{
 x:number;y:number;size?:number;color?:string;weight?:number;
}>) {
 return <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight}>{children}</text>;
}
const path=(points:Point[])=>points.map(p=>p.join(',')).join(' ');

function Wire({points,pct=0,tint='#a5b3bf'}:{points:Point[];pct?:number;tint?:string}) {
 const dot=pathPoint(points,pct);
 return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
   <polyline points={path(points)} stroke="#f1f6f8" strokeWidth="9"/>
   <polyline points={path(points)} stroke="#a5b3bf" strokeWidth="3"/>
   {pct>0&&<polyline points={path(points)} stroke={tint} strokeWidth="3.8" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-pct}/>}
   {pct>0&&pct<.998&&<circle cx={dot[0]} cy={dot[1]} r="6.5" fill={tint} stroke="#fff" strokeWidth="2"/>}
 </g>;
}

function Node({x,y,w=226,title,detail,theme,active,ports='both'}:{
 x:number;y:number;w?:number;title:string;detail:string;theme:Palette;active:number;ports?:'both'|'left'|'right'|'none';
}) {
 const [color,surface]=theme;
 return <g>
  <rect x={x+3} y={y+6} width={w} height="105" fill="#20395120"/>
  <rect x={x} y={y} width={w} height="105" rx="2" fill={active>.12?surface:'#f8fbfd'} stroke={active>.12?color:'#9aaebc'} strokeWidth={active>.12?2.4:1.5}/>
  <rect x={x+1} y={y+1} width="6" height="103" fill={color} opacity={blend(.58,1,active)}/>
  <Text x={x+20} y={y+42} size={27} color={active>.12?color:ink}>{title}</Text>
  <Text x={x+21} y={y+77} size={21} color={quiet}>{detail}</Text>
  {(ports==='both'||ports==='left')&&<circle cx={x} cy={y+53} r="6" fill="#f7fbfd" stroke={color} strokeWidth="2.4"/>}
  {(ports==='both'||ports==='right')&&<circle cx={x+w} cy={y+53} r="6" fill="#f7fbfd" stroke={color} strokeWidth="2.4"/>}
 </g>;
}

const sharedLink:Point[]=[[1460,490],[1380,490]];
const orderLink:Point[]=[[1238,282],[1238,425]];
const measure:Point[][]=[
 [[1163,470],[1127,470],[1127,346],[1101,346]],
 [[877,346],[843,346]],
 [[619,346],[585,346]],
 [[361,346],[301,346]],
];
const limits:Point[][]=[
 [[1163,532],[1104,532],[1104,630],[969,630]],
 [[705,630],[593,630]],
 [[369,630],[301,630]],
];
const nextLink:Point[]=[[1322,532],[1361,532],[1361,372],[1394,372]];
const deviceLink:Point[]=[[1607,372],[1640,372]];
const appLink:Point[]=[[1500,424],[1500,555],[1394,555]];

function ResultDataset({pulse,values=1,verdict=1,orderLabel=true}:{
 pulse:number;values?:number;verdict?:number;orderLabel?:boolean;
}) {
 return <g>
  <rect x="1466" y="422" width="383" height="180" fill="#27465a22"/>
  <rect x="1460" y="416" width="383" height="180" fill="#ecf7f2" stroke={colors.teal} strokeWidth={blend(1.8,3,pulse)}/>
  <rect x="1461" y="417" width="381" height="52" fill="#d8ece5"/>
  <Text x={1481} y={451} size={25} color={colors.teal}>输出数据集</Text>
  <path d="M1478 518H1826M1584 522V576M1673 522V576M1762 522V576" stroke="#aac2b8" strokeWidth="1.5"/>
  <Text x={1481} y={504} size={22} color={quiet}>每张工单一行</Text>
  {orderLabel&&<Text x={1481} y={555} size={24}>{order.work_order_id}</Text>}
  <g opacity={values}>
   <Text x={1596} y={555} size={25} color={colors.violet}>{reading}</Text>
   <Text x={1687} y={555} size={25} color={colors.teal}>{ceiling}</Text>
  </g>
  <g opacity={verdict}>
   <Text x={1776} y={555} size={23} color={colors.hot}>{excess}</Text>
   <Text x={1776} y={579} size={15} color={quiet}>{result.status}</Text>
  </g>
  <Text x={1596} y={579} size={15} color={quiet}>最高读数</Text>
  <Text x={1687} y={579} size={15} color={quiet}>温度上限</Text>
  <circle cx="1460" cy="490" r="6" fill="#f7fbfd" stroke={colors.teal} strokeWidth="2.5"/>
  <circle cx="1843" cy="490" r="6" fill="#f7fbfd" stroke={colors.teal} strokeWidth="2.5"/>
 </g>;
}

function SourceRow({x,y,w,title,value,theme,amount}:{
 x:number;y:number;w:number;title:string;value:string;theme:Palette;amount:number;
}) {
 const [color,surface]=theme;
 return <g transform={`translate(${x} ${y+18*(1-amount)})`} opacity={amount}>
  <rect width={w} height="118" fill={surface} stroke={color} strokeWidth="1.7"/>
  <rect width="6" height="118" fill={color}/>
  <Text x={24} y={40} size={23} color={color}>{title}</Text>
  <path d={`M25 55H${w-24}`} stroke={color} strokeOpacity=".3"/>
  <Text x={25} y={94} size={32}>{value}</Text>
 </g>;
}

function virtualFrame(frame:number, mapping:number[][]) {
 return interpolate(frame,mapping.map(([actual])=>actual),mapping.map(([,authored])=>authored),
   {extrapolateLeft:'clamp',extrapolateRight:'clamp'});
}

function Metric({x,label,value,theme,amount}:{x:number;label:string;value:string;theme:Palette;amount:number}) {
 const [color,surface]=theme;
 return <g opacity={amount} transform={`translate(${x} ${36+7*(1-amount)})`}>
  <rect width="304" height="119" fill={surface} stroke={color} strokeWidth="1.8"/>
  <rect width="6" height="119" fill={color}/>
  <Text x={23} y={35} color={color} size={24}>{label}</Text>
  <Text x={21} y={92} color={color} size={57} weight={805}>{value}</Text>
 </g>;
}

export function PipelineEnding({speechTiming,opening,openingFrames}:{
 speechTiming?:typeof narrationTiming.ending;opening?:'question'|'numbers'|'sources';openingFrames?:number;
}={}) {
 const frame=useCurrentFrame();
 const f=openingFrames ? frame*(pipelineSourcesOpeningFrames-1)/(openingFrames-1) : frame;
 const offset=f-(speechTiming?.traceFrames??timing.traceFrames);
 const trace=speechTiming?virtualFrame(f,speechTiming.trace):f;
 const handoff=speechTiming&&offset>=0?virtualFrame(offset,speechTiming.handoff):offset;
 const t=trace/24, next=handoff/24;
 const numbers=opening==='numbers';
 const sources=opening==='sources';
 const route=sources?Math.max(0,(t-1.5)*1.45):t;
 const assess=progress(t,0,.8);
 const sum=opening?progress(route,1.49,2.64):progress(t,2.24,4.4);
 const time=opening?progress(route,1.05,1.66):progress(t,5.02,5.73);
 const match=opening?progress(route,.67,1.19):progress(t,5.86,6.35);
 const sensor=opening?progress(route,.1,.76):progress(t,6.48,7.18);
 const find=opening?progress(route,1.96,2.68):progress(t,9.31,10.65);
 const normalize=opening?progress(route,1.39,2.05):progress(t,10.67,11.65);
 const sheet=opening?progress(route,.82,1.49):progress(t,11.72,12.89);
 const output=opening?progress(route,2.57,3.17):Math.max(sum,find);
 const erp=opening?progress(route,.25,1.16):0;
 const lastFrame=(sources?pipelineSourcesOpeningFrames:pipelineOpeningFrames)-1;
 const transitionStart=lastFrame-23;
 const handover=opening&&f>=transitionStart;
 const card=handover?interpolate(f,[transitionStart,lastFrame],[0,1],
  {easing:Easing.bezier(.4,0,.26,1),extrapolateRight:'clamp'}):0;
 const wide=progress(next,3.88,5.02);
 const toObject=progress(next,4.35,6.16);
 const toDevice=progress(next,7.09,8.2);
 const toApp=progress(next,8.55,10.0);
 const outro=progress(next,11.82,13.12);
 const regionScale=blend(1,.705,wide);
 const offX=blend(0,22,wide),offY=blend(0,187,wide);
 const warmStart=[offX+1843*regionScale,offY+490*regionScale] as Point;
 const nextPoints:Point[]=[warmStart,...nextLink.slice(1)];
 return <AbsoluteFill style={{background:'#edf2f6',fontFamily:'PingFang SC, STHeiti, sans-serif',overflow:'hidden'}}>
  <Img src={staticFile('pipeline-workbench/front-frame.png')} style={{width:'100%',height:'100%',opacity:.14}}/>
  <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position:'absolute',inset:0,opacity:1-card}}>
   <defs><pattern id="pipe-grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#a1b4c4" strokeOpacity=".23" strokeWidth="1"/></pattern></defs>
   <rect x="54" y="190" width="1810" height="718" fill="#edf3f7" fillOpacity=".86" stroke="#aebfcb"/>
   <rect x="55" y="191" width="1808" height="716" fill="url(#pipe-grid)"/>
   <Text x={77} y={65} size={23} color={colors.blue}>Foundry · 工单数据管道</Text>
   <Text x={74} y={129} size={55} weight={830}>{sources?'三份数据，怎么对上？':numbers?'三张表，怎么对上？':opening?'这张工单，超温了吗？':next<0?'从 WO-017 沿两条支路回查':'把结果表交给下游应用'}</Text>
   <Text x={78} y={171} size={24} color={quiet}>{sources?'工单在 ERP，温度在传感器，上限在 Excel':opening?'工单教学示例　/　工单、设备读数和 Excel 上限':next<0?'工单教学示例　/　温度和规则各有来源':'结果数据集支持工单对象与设备关联'}</Text>
   {numbers&&<g>
    <Metric x={1197} label="实测峰值" value={reading} theme={violet} amount={1}/>
    <Metric x={1539} label="工艺上限" value={ceiling} theme={green} amount={progress(f,34,45)}/>
   </g>}
   <g transform={`translate(${offX} ${offY}) scale(${regionScale})`}>
    <Text x={75} y={251} size={23} color={colors.violet}>温度支路</Text>
    <Text x={75} y={535} size={23} color={colors.teal}>规则支路</Text>
    <Wire points={opening?[...sharedLink].reverse():sharedLink} pct={output} tint={find>0?colors.teal:colors.violet}/>
    <Wire points={orderLink} pct={erp} tint={colors.blue}/>
    {measure.map((pts,i)=><Wire key={i} points={opening?[...pts].reverse():pts} pct={[sum,time,match,sensor][i]} tint={colors.violet}/>)}
    {limits.map((pts,i)=><Wire key={i} points={opening?[...pts].reverse():pts} pct={[find,normalize,sheet][i]} tint={colors.teal}/>)}
    <Node x={75} y={293} title="IoT 历史读数" detail="设备号 · 时间 · 温度" theme={violet} ports="right" active={sources?progress(t,.31,.76):sensor}/>
    <Node x={361} y={293} w={224} title="设备匹配" detail={order.device_id} theme={violet} active={match}/>
    <Node x={619} y={293} w={224} title="时间筛选" detail={`${order.start_time}–${order.end_time}`} theme={violet} active={time}/>
    <Node x={877} y={293} w={224} title="按工单取最高值" detail={sources?"每张工单一个值":reading} theme={violet} active={sum}/>
    <Node x={75} y={577} title="Excel 工艺表" detail="机台编号 · 温度上限" theme={green} ports="right" active={sources?progress(t,.63,1.12):sheet}/>
    <Node x={369} y={577} w={224} title="统一设备号" detail={`${rule.excel_source_id} → ${order.device_id}`} theme={green} active={normalize}/>
    <Node x={705} y={577} w={264} title="按设备匹配上限" detail={sources?"对上设备的规则":ceiling} theme={green} active={find}/>
    <Node x={1125} y={177} w={226} title="ERP 工单" detail={order.work_order_id} theme={blue} ports="none" active={sources?progress(t,0,.38):erp}/>
    <circle cx="1238" cy="282" r="5" fill="#f7fbfd" stroke={colors.blue} strokeWidth="2"/>
    <g>
     <rect x="1163" y="424" width="217" height="154" fill="#f4f8fb" stroke="#8aa3b4" strokeWidth="1.8"/>
     <Text x={1186} y={467} size={27}>合并到工单</Text>
     <Text x={1186} y={507} size={24} color={quiet}>保留工单行</Text>
     <Text x={1186} y={544} size={20} color={quiet}>温度与上限同行</Text>
     <circle cx="1163" cy="470" r="6" fill="#fff" stroke={colors.violet} strokeWidth="2.5"/>
     <circle cx="1163" cy="532" r="6" fill="#fff" stroke={colors.teal} strokeWidth="2.5"/>
     <circle cx="1380" cy="490" r="6" fill="#fff" stroke={colors.blue} strokeWidth="2.5"/>
    </g>
    <ResultDataset pulse={opening?output:assess*(1-progress(t,2,3.2))}
      values={sources?0:opening?output:1} verdict={sources?0:opening?progress(t,3.12,3.45):1} orderLabel={!handover}/>
    <g opacity={opening?0:1-wide}>
     <SourceRow x={75} y={762} w={824} title="原始温度记录" value={`${order.device_id}　｜　${peak.reading_time}　｜　${reading}`} theme={violet} amount={progress(t,6.42,7.36)}/>
     <SourceRow x={932} y={762} w={911} title="原始工艺参数" value={`${rule.excel_source_id}　｜　温度上限 ${ceiling}`} theme={green} amount={progress(t,12.04,13.18)}/>
    </g>
   </g>
   {wide>0&&<g opacity={wide}>
    <Wire points={nextPoints} pct={toObject} tint={colors.teal}/>
    <g opacity={progress(next,4.37,5.15)}>
     <Node x={1394} y={319} w={213} title="工单对象" detail={order.work_order_id} theme={green} ports="both" active={toObject}/>
    </g>
    <g opacity={progress(next,7.05,7.75)}>
     <Wire points={deviceLink} pct={toDevice} tint={colors.blue}/>
     <Node x={1640} y={319} w={194} title="设备对象" detail={order.device_id} theme={blue} ports="left" active={toDevice}/>
     <Text x={1615} y={302} size={18} color={quiet}>关联</Text>
    </g>
    <g opacity={progress(next,8.56,9.41)}>
     <Wire points={appLink} pct={toApp} tint={colors.teal}/>
     <Node x={1394} y={502} w={439} title="应用 · 查超温工单" detail={`按工单或设备查　｜　${order.work_order_id} ${excess}`} theme={green} ports="none" active={toApp}/>
    </g>
    <g opacity={outro} transform={`translate(0 ${blend(12,0,outro)})`}>
     <path d="M1394 757H1833" stroke={colors.teal} strokeWidth="2"/>
     <Text x={1394} y={795} size={22} color={colors.teal}>下一期</Text>
     <Text x={1394} y={853} size={42}>Foundry 本体</Text>
    </g>
   </g>}
  </svg>
  {handover&&<AbsoluteFill style={{opacity:card}}>
   <Freeze frame={0}><SourceOverviewV7 hideOrderId={f<lastFrame}/></Freeze>
  </AbsoluteFill>}
  {handover&&f<lastFrame&&<svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position:'absolute',inset:0}}>
   <Text x={blend(1481,221.36,card)} y={blend(555,509.22,card)} size={blend(24,92.3,card)} color="#172f42" weight={700}>
    {order.work_order_id}
   </Text>
  </svg>}
 </AbsoluteFill>;
}

export const PipelineEndingV7=()=> <PipelineEnding speechTiming={narrationTiming.ending}/>;
export const PipelineEndingPaced=({ending=readingTiming.ending}:{ending?:typeof readingTiming.ending}={})=>
 <PipelineEnding speechTiming={ending}/>;

export const PipelineOpening=()=> <PipelineEnding opening="question"/>;
export const PipelineNumbersOpening=()=> <PipelineEnding opening="numbers"/>;

export const PipelineSourcesOpening=({openingFrames}:{openingFrames?:number}={})=>
 <PipelineEnding opening="sources" openingFrames={openingFrames}/>;
