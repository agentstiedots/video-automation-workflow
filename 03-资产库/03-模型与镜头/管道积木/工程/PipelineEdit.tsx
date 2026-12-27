import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import narrationTiming from './narration-v7-timing.json';
import joinedTiming from './joined-opening-timing.json';
import {blend, celsius, colors, data, order, peak, progress, result} from './shared';
import {Flow, pathPoint} from './PipelinePlan';
import {PipelineCutaway,PipelineFollow,followRuleState,pipelineFollowFrames,excelLessonState,excelLessonStart} from './PipelineCutaway';

type Point = readonly [number, number];
type Source = 'erp'|'iot'|'excel';
const asset = (name:string) => staticFile(`pipeline-edit/${name}`);
const sources = ['erp','iot','excel'] as const;
const rule = data.excel.rows.find(row => row.machine_id.toUpperCase()===order.device_id)!;
const deviceReadings = data.temperature_readings.filter(r=>r.device_id===order.device_id);
const minuteOfDay = (time:string) => {
 const [hours,minutes]=time.split(':').map(Number);
 return hours*60+minutes;
};
const firstMinute=minuteOfDay(deviceReadings[0].reading_time);
const lastMinute=minuteOfDay(deviceReadings[deviceReadings.length-1].reading_time);
const timeX=(time:string)=>62+384*(minuteOfDay(time)-firstMinute)/(lastMinute-firstMinute);
const points=deviceReadings.map(r=>[timeX(r.reading_time),225-(r.temperature_c-75)*8] as const);
const sourceColors = {erp:colors.blue,iot:colors.violet,excel:colors.teal};
const sourceNames = {erp:'ERP · 工单',iot:'IoT · 历史读数',excel:'Excel · 工艺规则'};
const sourceFields = {erp:'哪台设备，什么时候加工',iot:'那段时间实际测到多少',excel:'这台设备允许的上限'};
const ink='#172f42', muted='#526d81';
const dimensions={width:1920,height:1080};
export const editDurations={sources:164, approved:373, result:112, graph:86, join:132, deploy:104, build:135};
export const editLength=Object.values(editDurations).reduce((a,b)=>a+b,0);
export const followEditLength=editLength-editDurations.approved-editDurations.result+pipelineFollowFrames;

function Txt({x,y,size=29,color=ink,weight=700,align='start',children}:React.PropsWithChildren<{
 x:number;y:number;size?:number;color?:string;weight?:number;align?:'start'|'middle'|'end';
}>) {
 return <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={align}>{children}</text>;
}

function Title({kind,title,detail}:{kind:string;title:string;detail?:string}) {
 return <div style={{position:'absolute',left:86,top:57,color:ink}}>
  <div style={{fontSize:23,fontWeight:700,color:colors.blue,letterSpacing:.5}}>{kind}</div>
  <div style={{fontWeight:800,fontSize:62,letterSpacing:-1.4,lineHeight:1.22,marginTop:8}}>{title}</div>
  {detail&&<div style={{fontSize:25,fontWeight:600,color:muted,marginTop:12}}>{detail}</div>}
 </div>;
}

function Paper({children}:React.PropsWithChildren) {
 return <AbsoluteFill style={{background:'#edf2f5',fontFamily:'PingFang SC, STHeiti, sans-serif',color:ink,overflow:'hidden'}}>{children}</AbsoluteFill>;
}

function Svg({children}:React.PropsWithChildren) {
 return <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position:'absolute',inset:0}}>{children}</svg>;
}

function SourceObject({type,x,y,amount,scale=1,headerMapped=false,keyMapped=false,hideOrderId=false}:{
 type:Source;x:number;y:number;amount:number;scale?:number;headerMapped?:boolean;keyMapped?:boolean;hideOrderId?:boolean;
}) {
 const color=sourceColors[type];
 return <g transform={`translate(${x} ${y}) scale(${scale})`}>
  {type==='erp'&&<g>
   <path d="M2 3H472L501 28V302H2Z" fill="#2b435b32" transform="translate(10 16)"/>
   <path d="M2 3H472L501 28V302H2Z" fill="#9fb0be" stroke="#647e92" strokeWidth="2"/>
   <path d={`M20 ${-6-amount*30}H414L485 ${54-amount*30}V276H20Z`} fill="#fcf9ec" stroke="#acb8b7" strokeWidth="2"/>
   <path d={`M414 ${-6-amount*30}V${54-amount*30}H485`} fill="#e4e9e2" stroke="#b9c6c7"/>
   <path d="M22 1V276" stroke={color} strokeWidth="12"/>
   <path d="M0 34H41V68H0ZM0 205H41V239H0Z" stroke="#6b8394" fill="#b0c0ca" strokeWidth="2"/>
   <circle cx="17" cy="51" r="5" fill="#748999"/><circle cx="17" cy="222" r="5" fill="#748999"/>
   <Txt x={60} y={45-amount*26} size={27} color={color}>生产工单</Txt>
   {!hideOrderId&&<Txt x={58} y={117-amount*26} size={65}>{order.work_order_id}</Txt>}
   <path d="M60 128H449M60 236H449M173 148V219M316 148V219" stroke="#bec8c4" strokeWidth="2"/>
   <g opacity={progress(amount,.18,.52)}>
    <Txt x={60} y={178} size={19} color={muted}>设备</Txt>
    <Txt x={60} y={215} size={30} color={color}>{order.device_id}</Txt>
    <Txt x={193} y={178} size={19} color={muted}>实际开工</Txt>
    <Txt x={193} y={215} size={30} color={color}>{order.start_time}</Txt>
    <Txt x={334} y={178} size={19} color={muted}>实际完工</Txt>
    <Txt x={334} y={215} size={30} color={color}>{order.end_time}</Txt>
   </g>
  </g>}
  {type==='iot'&&<g>
   <path d="M0 4H484L515 32V296H0Z" fill="#26395333" transform="translate(11 16)"/>
   <path d="M0 4H484L515 32V296H0Z" fill="#34465c" stroke="#1b3046" strokeWidth="2"/>
   <rect x="14" y="19" width="469" height="260" fill="#14283d" stroke="#6e8095" strokeWidth="2"/>
   <Txt x={32} y={61} size={27} color="#e5e5f2">采样记录　{order.device_id}</Txt>
   <Txt x={458} y={59} size={19} color="#aabbd6" align="end">°C</Txt>
   {[84,122,160,198,236].map((yy)=><path key={yy} d={`M57 ${yy}H461`} stroke="#4d6078" strokeWidth="1"/>)}
   {[0,1,2,3,4,5,6,7].map(i=><path key={i} d={`M${57+i*57} 84V235`} stroke="#4d6078" strokeWidth="1"/>)}
   <path d={points.map(([x,y],i)=>`${i===0?'M':'L'}${x} ${y}`).join(' ')}
    fill="none" stroke="#cbb7fe" strokeWidth="4" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-amount}/>
   {points.map(([x,y],i)=><circle key={x} cx={x} cy={y} r="6" fill="#d3c2ff" opacity={progress(amount,i*.2,Math.min(1,i*.2+.14))}/>)}
   <Txt x={59} y={262} size={18} color="#b7c8df">09:18</Txt><Txt x={timeX(peak.reading_time)} y={262} size={18} color="#b7c8df" align="middle">{peak.reading_time}</Txt><Txt x={461} y={262} size={18} color="#b7c8df" align="end">09:34</Txt>
   {[62,92,122,152,182,212,242].map(yy=><rect key={yy} x="494" y={yy} width="7" height="16" fill="#8295a8"/>)}
  </g>}
  {type==='excel'&&<g>
   <rect x="10" y="15" width="506" height="299" fill="#2d4a4230"/>
   <rect width="506" height="299" fill="#fbfefc" stroke="#7e9f93" strokeWidth="2"/>
   <rect width="506" height="59" fill="#e0eee7"/>
   <Txt x={19} y={40} size={25} color={color}>工艺参数.xlsx</Txt>
   <rect x="0" y="59" width="506" height="33" fill="#eff5f2"/>
   <path d="M43 59V262M225 59V262M445 59V262M0 92H506M0 145H506M0 201H506M0 262H506" stroke="#aebfb5" strokeWidth="1.4"/>
   <Txt x={126} y={83} size={20}>A</Txt><Txt x={321} y={83} size={20}>B</Txt><Txt x={470} y={83} size={20}>C</Txt>
   <Txt x={15} y={128} size={20} color={muted}>1</Txt><Txt x={15} y={184} size={20} color={muted}>2</Txt><Txt x={15} y={240} size={20} color={muted}>3</Txt>
   <Txt x={61} y={128} size={23}>{headerMapped?'设备号':'机台编号'}</Txt><Txt x={241} y={128} size={23}>温度上限（℃）</Txt>
   <rect x="43" y="146" width={402*amount} height="54" fill="#dff3e8" stroke={color} strokeWidth="2.5" opacity={progress(amount,0,.14)}/>
   {data.excel.rows.map((r,i)=><g key={r.machine_id}>
    <Txt x={61} y={183+i*56} size={28} color={i===0?color:muted}>{keyMapped?r.machine_id.toUpperCase():r.machine_id}</Txt>
    <Txt x={404} y={183+i*56} size={28} color={i===0?color:muted} align="end">{r.limit_c}</Txt>
   </g>)}
   <rect x="22" y="265" width="140" height="31" fill="#e1f2e9"/>
   <Txt x={92} y={287} size={19} color={color} align="middle">{data.excel.worksheet}</Txt>
  </g>}
 </g>;
}

const sourcePins:Record<Source,Point>={erp:[440,770],iot:[579,823],excel:[735,908]};
function SourceScene({single,timing,hideOrderId}: {single?:Source;timing?:typeof narrationTiming.intro;hideOrderId?:boolean}) {
 const f=useCurrentFrame();
 const tuck=single?0:timing?progress(f,timing.tuck,timing.frames-1):progress(f,139,164);
 const sourceFrames=timing?[0,timing.iot,timing.excel]:[10,46,82];
 const settle=timing?progress(f,0,25):1;
 const heading=timing?progress(f,12,25):1;
 const cards=single?[single]:sources;
 return <Paper>
  <Img src={asset('approved-start.png')} style={dimensions}/>
  <AbsoluteFill style={{background:'#edf2f5',opacity:blend(single?.54:blend(.54,.78,settle),0,tuck)}}/>
  {timing&&<div style={{opacity:1-progress(f,0,10)}}>
    <Title kind="Foundry · 数据管道" title={sourceNames.erp} detail={sourceFields.erp}/>
  </div>}
  <div style={{opacity:heading*(1-tuck)}}>
    <Title kind="Foundry · 数据管道" title={single?sourceNames[single]:'同一张工单，数据分在三个地方'}
      detail={single?sourceFields[single]:`${order.work_order_id}　/　${order.device_id}`}/>
  </div>
  <Svg>
   {cards.map((source,i)=>{
    const begin=single?3:sourceFrames[i];
    const followOrder=timing&&source==='erp';
    const show=followOrder?1:progress(f,begin,begin+13);
    const open=followOrder?1:progress(f,begin+9,begin+(single?58:34));
    const x=single?139:followOrder?blend(139,82,settle):82+i*595;
    const y=single?380:followOrder?blend(380,393,settle):393;
    const pin=sourcePins[source];
    const tuckScale=single?1.42:blend(followOrder?blend(1.42,1,settle):1,.08,tuck);
    return <g key={source} opacity={show*(1-progress(tuck,.57,1))}>
      {!single&&<g opacity={(1-tuck)*(followOrder?heading:1)}>
        <Txt x={x} y={y-95} size={33} color={sourceColors[source]}>{sourceNames[source]}</Txt>
        <Txt x={x} y={y-52} size={26} color={muted}>{sourceFields[source]}</Txt>
      </g>}
      <SourceObject type={source} x={blend(x,pin[0],tuck)} y={blend(y+24*(1-show),pin[1],tuck)} amount={open} scale={tuckScale} hideOrderId={hideOrderId}/>
    </g>;
   })}
   {timing&&<g opacity={1-progress(f,timing.iot,timing.iot+10)}>
    <FieldCue x={134} y={546} w={113} h={72} amount={progress(f,timing.device,timing.device+9)} tint={colors.blue}/>
    <FieldCue x={267} y={546} w={131} h={72} amount={progress(f,timing.workTime,timing.workTime+9)} tint={colors.blue}/>
    <FieldCue x={407} y={546} w={128} h={72} amount={progress(f,timing.workTime+16,timing.workTime+25)} tint={colors.blue}/>
   </g>}
  </Svg>
 </Paper>;
}
export const SourceOverviewV7=({hideOrderId=false}:{hideOrderId?:boolean}={})=>
 <SourceScene timing={narrationTiming.intro} hideOrderId={hideOrderId}/>;
export const SourceOverviewJoined=({intro=joinedTiming.intro}:{intro?:typeof joinedTiming.intro}={})=>
 <SourceScene timing={intro}/>;
export const SourceERP=()=> <SourceScene single="erp"/>;
export const SourceIoT=()=> <SourceScene single="iot"/>;
export const SourceExcel=()=> <SourceScene single="excel"/>;

const ruleRoute:Point[]=[[617,672],[731,672],[731,798],[1454,798],[1454,673]];
function FinishOrder({aligned=false}:{aligned?:boolean}) {
 const f=useCurrentFrame(), reveal=progress(f,5,31), attach=progress(f,45,82), yes=progress(f,82,92);
 const x=blend(aligned?1458:1408,752,reveal);
 const y=blend(aligned?488:498,498,reveal);
 const h=blend(aligned?160:248,245,reveal);
 const row=blend(aligned?609:660,660,reveal);
 const readLabel=blend(aligned?568:626,626,reveal);
 const readValue=blend(aligned?623:684,684,reveal);
 return <Paper>
  <Img src={asset(aligned?'aligned-result.png':'approved-result.png')} style={dimensions}/>
  <AbsoluteFill style={{background:'#edf2f5',opacity:.77*reveal}}/>
  <Svg>
    <g opacity={reveal}>
      <SourceObject type="excel" x={111} y={478} amount={1} scale={1}/>
      <Flow color={colors.teal} points={ruleRoute} amount={attach}/>
      <rect x={x} y={y} width={1842-x} height={h} fill="#e7f5ed" stroke="#8db9a9" strokeWidth="2"/>
      <rect x={x+12} y={y+11} width={1820-x} height={h-27} fill="#eff8f3" stroke="#a9c9bb"/>
      <Txt x={x+33} y={blend(aligned?525:563,563,reveal)} size={blend(aligned?26:36,36,reveal)} color="#295a51">工单记录</Txt>
      <path d={`M${x+34} ${blend(aligned?538:585,585,reveal)}H1809`} stroke="#90b4a5"/>
      <Txt x={x+32} y={row} size={blend(aligned?38:48,52,reveal)}>{order.work_order_id}</Txt>
      <Txt x={blend(1651,1128,reveal)} y={readLabel} size={25} color="#416f60">最高读数</Txt>
      <Txt x={blend(1651,1128,reveal)} y={readValue} size={blend(aligned?52:61,61,reveal)} color={colors.teal}>{celsius(peak.temperature_c)}</Txt>
      <g opacity={progress(reveal,.59,1)}>
        <path d="M1112 611V697M1377 611V697M1609 611V697" stroke="#9ebfb1"/>
        <Txt x={1400} y={626} size={25} color="#416f60">温度上限</Txt>
        <Txt x={1400} y={684} size={57} color={colors.teal}>{attach>.97?celsius(rule.limit_c):'—'}</Txt>
        <Txt x={1636} y={626} size={25} color="#416f60">判定</Txt>
        <Txt x={1636} y={664} size={40} color={colors.hot}>{yes>.5?`+${celsius(result.difference_c)}`:'—'}</Txt>
        <Txt x={1636} y={700} size={24} color={colors.hot}>{yes>.5?result.status:''}</Txt>
      </g>
      {f>45&&attach<.98&&(()=>{
        const p=pathPoint(ruleRoute,attach);
        return <g transform={`translate(${p[0]} ${p[1]})`}>
          <rect x="-48" y="-20" width="96" height="40" fill="#e2f3e9" stroke={colors.teal} strokeWidth="2"/>
          <Txt x={0} y={10} size={26} align="middle" color={colors.teal}>{celsius(rule.limit_c)}</Txt>
        </g>;
      })()}
    </g>
  </Svg>
  <div style={{opacity:reveal}}>
    <Title kind="Foundry · 工单教学示例" title="把实测温度和规则上限合到一行" detail={`${rule.machine_id}　→　${order.device_id}　/　按设备号匹配 Excel 规则`}/>
  </div>
 </Paper>;
}

const followRuleRoute:Point[]=[[572,586],[666,586],[666,729],[1492,729],[1492,651]];
function FollowShot() {
 const frame=useCurrentFrame();
 const {show,incoming,verdict}=followRuleState(frame);
 const token=pathPoint(followRuleRoute,incoming);
 return <AbsoluteFill style={{fontFamily:'PingFang SC, STHeiti, sans-serif'}}>
  <PipelineFollow/>
  {show>0&&<Svg>
   <g opacity={show}>
    <g transform={`translate(${blend(-52,0,show)} 0)`}>
      <SourceObject type="excel" x={111} y={430} amount={show} scale={.91}/>
      <Txt x={111} y={768} size={23} color={colors.teal}>{rule.machine_id} → {order.device_id}　/　匹配工单设备号</Txt>
    </g>
    {incoming>0&&<Flow color={colors.teal} points={followRuleRoute} amount={incoming}/>}
    {incoming>0&&incoming<.984&&<g transform={`translate(${token[0]} ${token[1]})`}>
      <rect x="-50" y="-20" width="100" height="40" fill="#e5f5eb" stroke={colors.teal} strokeWidth="2"/>
      <Txt x={0} y={10} size={26} align="middle" color={colors.teal}>{celsius(rule.limit_c)}</Txt>
    </g>}
    {verdict>0&&<circle cx={1492} cy={651} r={7+12*verdict} fill="none" stroke={colors.teal} strokeWidth="2.5" opacity={1-verdict}/>}
   </g>
  </Svg>}
 </AbsoluteFill>;
}

export function ExcelLesson() {
 const frame=useCurrentFrame(),t=frame/24;
 const {show,incoming,verdict}=excelLessonState(frame);
 const columns=progress(t,3,4.6)*(1-progress(t,5.7,6.3));
 const header=progress(t,5.7,6.45);
 const renameCue=header*(1-progress(t,8.1,8.5));
 const key=progress(t,8.58,9.4);
 const match=progress(t,10.77,11.8);
 const token=pathPoint(followRuleRoute,incoming);
 const measured=progress(t,17.05,17.45)*(1-progress(t,19.7,20.0));
 const limit=progress(t,20,20.43)*(1-progress(t,21.78,22.03));
 const missing=progress(t,23.22,24.1);
 return <AbsoluteFill style={{fontFamily:'PingFang SC, STHeiti, sans-serif'}}>
  <Sequence trimBefore={excelLessonStart} layout="none"><PipelineCutaway turn aligned followOrder excelLesson/></Sequence>
  {show>0&&<Svg>
   <g opacity={show}>
    <g transform={`translate(${blend(-45,0,show)} 0)`}>
      <SourceObject type="excel" x={111} y={430} amount={match} scale={.91} headerMapped={header>.48} keyMapped={key>.5}/>
      <FieldCue x={151} y={513} w={354} h={156} amount={columns} tint={colors.teal}/>
      <FieldCue x={151} y={513} w={164} h={49} amount={renameCue} tint={colors.teal}/>
      <FieldCue x={151} y={561} w={164} h={51} amount={key*(1-progress(t,10.35,10.81))} tint={colors.teal}/>
      <Txt x={111} y={758} size={24} color={colors.teal}>{key>.5
        ? `${rule.machine_id} → ${order.device_id}　/　按设备号匹配`
        : header>.48 ? '机台编号 → 设备号' : '提取「机台编号」和「温度上限」'}</Txt>
    </g>
    {incoming>0&&<Flow color={colors.teal} points={followRuleRoute} amount={incoming}/>}
    {incoming>0&&incoming<.984&&<g transform={`translate(${token[0]} ${token[1]})`}>
      <rect x="-49" y="-20" width="98" height="40" fill="#e5f5eb" stroke={colors.teal} strokeWidth="2"/>
      <Txt x={0} y={10} size={26} align="middle" color={colors.teal}>{celsius(rule.limit_c)}</Txt>
    </g>}
    <FieldCue x={1128} y={526} w={186} h={110} amount={measured} tint={colors.violet}/>
    <FieldCue x={1460} y={526} w={169} h={110} amount={limit} tint={colors.teal}/>
    <FieldCue x={1657} y={524} w={155} h={125} amount={verdict} tint={colors.hot}/>
    <g opacity={missing} transform={`translate(0 ${blend(18,0,missing)})`}>
      <rect x="800" y="780" width="1038" height="104" fill="#f7fafb" stroke="#9bb0bb" strokeWidth="2"/>
      <path d="M800 781v102" stroke="#718495" strokeWidth="7"/>
      <Txt x={828} y={842} size={37}>{data.work_orders[1].work_order_id}</Txt>
      <Txt x={1122} y={842} size={27} color={muted}>该工单时段内缺读数</Txt>
      <Txt x={1634} y={842} size={31} color={muted}>待判断</Txt>
    </g>
   </g>
  </Svg>}
 </AbsoluteFill>;
}

export function ConceptRoute() {
 const frame=useCurrentFrame();
 return <Paper>
  <Img src={asset('process-handoff.png')} style={dimensions}/>
  <AbsoluteFill style={{background:'#eaf0f3',opacity:.26*progress(frame,0,24)}}/>
  <Svg>
   {[[599,548,'按设备号对上',colors.blue],[1040,636,'按加工时段筛选',colors.violet],[1508,812,'再按设备号补上限',colors.teal]].map(([x,y,label,tint],i)=>{
    const px=Number(x),py=Number(y),amount=progress(frame,7+i*22,18+i*22);
    return <g key={String(label)} opacity={amount}>
     {i>0&&<Flow points={i===1?[[599,548],[715,593],[948,603],[1040,636]]:[[1040,636],[1171,695],[1377,760],[1508,812]]}
       color={String(tint)} amount={amount}/>}
     <circle cx={px} cy={py} r="8" fill={String(tint)} stroke="#f6fbfd" strokeWidth="3"/>
     <path d={`M${px} ${py+8}v31`} stroke={String(tint)} strokeWidth="2.5"/>
     <rect x={px-25} y={py+38} width={i===2?238:212} height="50" fill="#f8fbfd" stroke={String(tint)} strokeWidth="1.7"/>
     <Txt x={px-7} y={py+72} size={25} color={String(tint)}>{label}</Txt>
    </g>;
   })}
  </Svg>
 </Paper>;
}

function Screen({children,tag,left=86,top=233,width=1748,height=696}:React.PropsWithChildren<{
 tag:string;left?:number;top?:number;width?:number;height?:number;
}>) {
 return <div style={{position:'absolute',left,top,width,height,background:'#fcfdfe',border:'1.5px solid #a2b4c2',borderRadius:12,overflow:'hidden',boxShadow:'0 20px 48px #334d6325'}}>
  <div style={{height:45,background:'#e6edf2',display:'flex',alignItems:'center',borderBottom:'1px solid #adbfcc',padding:'0 20px',gap:8,color:muted}}>
    {[0,1,2].map(i=><i key={i} style={{width:9,height:9,borderRadius:9,background:i===0?'#7b91a2':'#a3b5c1'}}/>)}
    <span style={{marginLeft:15,fontSize:19,fontWeight:700}}>{tag}</span>
  </div>
  <div style={{position:'relative',width:'100%',height:height-45,overflow:'hidden'}}>{children}</div>
 </div>;
}

type FlowEdge={points:Point[];from:number;to:number;tint:string};
const graphEdges:FlowEdge[]=[
 {points:[[360,366],[495,366]],from:3,to:21,tint:colors.blue},
 {points:[[353,507],[494,508]],from:6,to:24,tint:colors.blue},
 {points:[[353,628],[493,630]],from:9,to:27,tint:colors.blue},
 {points:[[767,366],[886,447]],from:20,to:41,tint:colors.violet},
 {points:[[765,508],[886,481]],from:23,to:43,tint:colors.violet},
 {points:[[1150,629],[1229,559]],from:34,to:54,tint:colors.violet},
 {points:[[1157,447],[1229,525]],from:40,to:57,tint:colors.violet},
 {points:[[1500,525],[1555,524]],from:56,to:75,tint:colors.teal},
];
const recordedEdges:FlowEdge[]=[
 {points:[[302,579],[388,579]],from:1,to:12,tint:colors.blue},
 {points:[[302,661],[387,661]],from:2,to:14,tint:colors.blue},
 {points:[[302,739],[387,739]],from:3,to:16,tint:colors.blue},
 {points:[[559,579],[580,581],[600,602],[626,615],[645,619]],from:8,to:21,tint:colors.violet},
 {points:[[560,661],[591,659],[618,644],[645,641]],from:10,to:23,tint:colors.violet},
 {points:[[559,739],[661,728],[754,704],[837,698],[902,697]],from:14,to:32,tint:colors.violet},
 {points:[[815,605],[845,613],[857,659],[870,670],[902,675]],from:19,to:34,tint:colors.violet},
 {points:[[1074,662],[1143,659],[1210,656]],from:30,to:45,tint:colors.teal},
];
function Traces({edges,frame,opacity=1}:{edges:FlowEdge[];frame:number;opacity?:number}) {
 return <Svg><g opacity={opacity}>
   {edges.map(({points,from,to,tint},i)=>{
    const p=progress(frame,from,to);
    const [x,y]=pathPoint(points,p);
    const active=progress(frame,from,from+3)*(1-progress(frame,to,to+5));
    const ps=points.map(pt=>pt.join(',')).join(' ');
    return <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={ps} stroke={tint} strokeWidth="8" opacity={.13*active} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-p}/>
      <polyline points={ps} stroke={tint} strokeWidth="3" opacity={p>0?.51+.38*active:0} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-p}/>
      {active>0&&<circle cx={x} cy={y} r="5.5" fill={tint} stroke="#f8fbfd" strokeWidth="2" opacity={active}/>}
    </g>;
   })}
 </g></Svg>;
}
function GraphEvidence({motion=false}:{motion?:boolean}) {
 const f=useCurrentFrame();
 return <Paper>
  <Title kind="Palantir 官方文档 · 航班示例" title="真实画布怎么组织这条管道" detail="输入、清洗、关联和输出，都能在同一张图上找到。"/>
  <Screen tag="Pipeline Builder　/　官方管道原图">
    <Img src={asset('official-graph.png')} style={{position:'absolute',width:2245,left:-406,top:-133+(motion?0:blend(17,0,progress(f,0,31)))}}/>
  </Screen>
  {motion&&<Traces edges={graphEdges} frame={f}/>}
  <div style={{position:'absolute',left:114,top:847,right:114,fontSize:24,fontWeight:700,color:muted,background:'#f5f8fb',borderTop:'1px solid #becbd6',padding:'18px 24px'}}>
   {motion?'输入表　　　 →　　　 清洗　　　 →　　　 Join 合流　　　 →　　　 输出数据集':'三路输入　　　 →　　　 各自清洗　　　 →　　　 Join 合流　　　 →　　　 输出数据集'}
  </div>
 </Paper>;
}

export function ProcessHandoff({afterResult=false}:{afterResult?:boolean}={}) {
 const frame=useCurrentFrame();
 const intro=progress(frame,0,12);
 const expand=progress(frame,9,39);
 const windowAlpha=progress(frame,7,18);
 const hinge=1-expand;
 return <Paper>
  <Img src={asset(afterResult?'practice-handoff.png':'process-handoff.png')} style={dimensions}/>
  <AbsoluteFill style={{background:'#edf2f5',opacity:.37*expand}}/>
  <Svg>
   <g opacity={intro*(1-progress(frame,11,24))}>
    <path d="M1184 604l73 24 43-29h215" fill="none" stroke="#f2f8fb" strokeWidth="8" strokeLinejoin="round"/>
    <path d="M1184 604l73 24 43-29h215" fill="none" stroke={colors.violet} strokeWidth="3.5" strokeLinejoin="round" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-intro}/>
    <circle cx="1184" cy="604" r="7" fill={colors.violet} stroke="#fff" strokeWidth="2.5"/>
    <rect x="1300" y="548" width="345" height="51" fill="#f4f2fc" stroke="#a699cf" strokeWidth="1.5"/>
    <Txt x={1321} y={582} size={27} color={colors.violet}>{afterResult?'在 Foundry 中复现这些步骤':'在画布上查看加工节点'}</Txt>
   </g>
  </Svg>
  {frame>=7&&<div style={{position:'absolute',width:1920,height:1080,overflow:'hidden',transformOrigin:'0 0',
      transform:`translate(${740*hinge}px,${360*hinge}px) scale(${blend(.53,1,expand)})`,
      opacity:windowAlpha,boxShadow:hinge>0?`0 8px 35px rgba(31,55,82,${.21*hinge})`:undefined}}>
   <Sequence from={7} layout="none"><GraphEvidence motion/></Sequence>
  </div>}
 </Paper>;
}

export function PracticeHandoff(){return <ProcessHandoff afterResult/>;}

function FieldCue({x,y,w,h,amount,tint}: {x:number;y:number;w:number;h:number;amount:number;tint:string}) {
 return <g opacity={amount} stroke={tint}>
   <rect x={x} y={y} width={w} height={h} fill={tint} fillOpacity=".065" strokeWidth="1.6"/>
   <path d={`M${x} ${y+h}H${x+w}`} strokeWidth="3.4"/>
 </g>;
}

export function ERPReadScene() {
 const frame=useCurrentFrame();
 const device=progress(frame,27,45)*(1-progress(frame,101,119));
 const start=progress(frame,104,119), end=progress(frame,134,150);
 return <AbsoluteFill style={{fontFamily:'PingFang SC, STHeiti, sans-serif'}}>
  <SourceScene single="erp"/>
  <Svg>
   <FieldCue x={215} y={604} w={149} h={97} amount={device} tint={colors.blue}/>
   <FieldCue x={400} y={604} w={170} h={97} amount={start} tint={colors.blue}/>
   <FieldCue x={602} y={604} w={168} h={97} amount={end} tint={colors.blue}/>
  </Svg>
 </AbsoluteFill>;
}

export function IoTReadScene() {
 const frame=useCurrentFrame();
 const scan=progress(frame,50,127);
 const show=progress(frame,46,62);
 const x=139+1.42*blend(points[0][0],points.at(-1)![0],scan);
 const stamp=progress(frame,114,133);
 return <AbsoluteFill style={{fontFamily:'PingFang SC, STHeiti, sans-serif'}}>
  <SourceScene single="iot"/>
  <Svg>
    <g opacity={show*(1-.55*stamp)}>
     <path d={`M${x} 502V711`} stroke="#cebafa" strokeWidth="2" strokeDasharray="7 7" opacity=".74"/>
     <circle cx={x} cy={712} r="5.5" fill="#e2d5ff" stroke="#785eb1" strokeWidth="1.6"/>
    </g>
    <g opacity={stamp}>
     <path d="M174 819H737" stroke={colors.violet} strokeWidth="2"/>
     <Txt x={174} y={855} size={25} color={colors.violet}>设备号　·　采样时点　·　温度</Txt>
    </g>
  </Svg>
 </AbsoluteFill>;
}

function JoinEvidence() {
 return <Paper>
  <Title kind="Ontologize 课程实录 · 交易示例" title="在 Join 里选哪一列去对" detail="跟着原录鼠标看匹配条件和字段下拉。"/>
  <Screen tag="Pipeline Builder　/　Join 配置">
   <OffthreadVideo src={asset('join-course.mp4')} trimBefore={59} muted
    style={{position:'absolute',width:2350,height:1322,left:-66,top:-164}}/>
  </Screen>
 </Paper>;
}

function DeployEvidence({motion=false,tailMotion=false}:{motion?:boolean;tailMotion?:boolean}) {
 const f=useCurrentFrame();
 return <Paper>
  <Title kind="Ontologize 课程实录 · 交易示例" title="部署时选择哪些输出要构建" detail="跟着原录鼠标看 Deploy 打开，以及右侧可构建的输出。"/>
  <Screen tag="Pipeline Builder　/　Deploy">
   <OffthreadVideo src={asset('deploy-course.mp4')} trimBefore={143} muted
    style={{position:'absolute',width:1785,height:1004,top:-34,left:-34}}/>
  </Screen>
  {motion&&<Traces edges={recordedEdges} frame={f} opacity={1-progress(f,39,53)}/>}
  {tailMotion&&f>=91&&<Svg>
    <g opacity={progress(f,91,99)} fill="none" stroke={colors.teal}>
      <path d="M1570 678H1556V712H1570" strokeWidth="3"/>
      <circle cx="1557" cy={blend(680,712,progress(f,93,103))} r="4.5" fill={colors.teal} stroke="#f9fcfd" strokeWidth="2"/>
    </g>
  </Svg>}
 </Paper>;
}

function BuildCues({frame,next}:{frame:number;next:number}) {
 const status=progress(frame,0,12)*(1-progress(frame,24,40));
 const timeline=progress(frame,10,51);
 const job=progress(frame,39,58);
 const pointerX=blend(513,1779,timeline);
 return <Svg>
  <g opacity={1-next}>
    <g opacity={status}>
     <rect x="208" y="430" width="122" height="37" fill="#d9eff9" fillOpacity=".33" stroke={colors.blue} strokeWidth="2"/>
     <circle cx="230" cy="448" r={blend(13,20,progress(frame,2,23))} fill="none" stroke={colors.blue} strokeWidth="2"/>
    </g>
    <g opacity={progress(frame,10,18)*(1-progress(frame,53,66))}>
     <path d="M513 473H1779M513 470v8m1266-8v8" stroke={colors.blue} strokeWidth="1.4" strokeOpacity=".42" fill="none"/>
     <path d={`M513 473H${pointerX}`} stroke={colors.blue} strokeWidth="2.9" fill="none"/>
     <circle cx={pointerX} cy="473" r="5.5" fill={colors.blue} stroke="#fff" strokeWidth="1.8"/>
    </g>
    <g opacity={job}>
     <path d="M1223 682h-13v35h13" fill="none" stroke={colors.violet} strokeWidth="2.8"/>
     <path d="M1210 699h-36v70h102" fill="none" stroke={colors.violet} strokeWidth="2"/>
     <rect x="1276" y="750" width="128" height="38" rx="2" fill="#f1edf9" stroke="#b6a4d7"/>
     <Txt x={1340} y={776} size={19} align="middle" color={colors.violet}>任务状态</Txt>
    </g>
  </g>
 </Svg>;
}

function OutputCues({frame,next}:{frame:number;next:number}) {
 const field=progress(frame,75,94);
 const read=progress(frame,81,115);
 const note=progress(frame,109,130);
 const end=blend(560,1676,read);
 return <Svg>
  <g opacity={next}>
   <g opacity={progress(frame,68,81)*(1-progress(frame,93,109))}>
    <path d="M531 383H676" stroke={colors.blue} strokeWidth="2.5"/>
    <circle cx={blend(531,676,field)} cy="383" r="4.3" fill={colors.blue} stroke="#fff" strokeWidth="1.5"/>
   </g>
   <g opacity={progress(frame,80,91)}>
    <rect x="559" y="483" width={Math.max(1,end-559)} height="26" fill="#71c8b2" fillOpacity=".20"/>
    <path d={`M560 510H${end}`} stroke={colors.teal} strokeWidth="2.4"/>
    <circle cx={end} cy="510" r="4.8" fill={colors.teal} stroke="#fff" strokeWidth="1.5"/>
   </g>
   <g opacity={note}>
    <path d="M1687 504h42v243h-21" fill="none" stroke={colors.teal} strokeWidth="2"/>
    <rect x="1414" y="711" width="294" height="75" rx="3" fill="#f2faf6" stroke="#7eae9e"/>
    <Txt x={1430} y={737} size={17} color={colors.teal}>第 3 行　·　rule_name</Txt>
    <Txt x={1430} y={766} size={25} color={ink}>Extreme Delays</Txt>
   </g>
  </g>
 </Svg>;
}

function BuildEvidence({motion=false}:{motion?:boolean}) {
 const f=useCurrentFrame();
 const next=progress(f,64,74);
 return <Paper>
  <Title kind="Palantir 官方文档 · 航班示例" title={next>.5?'构建完成后，到数据集读结果':'从配置走到运行，要看构建状态'}/>
  <Screen tag={next>.5?'Flight Alerts Data　/　输出数据集':'Flight Alerts Data　/　构建进度'}>
    <Img src={asset('official-build.png')} style={{position:'absolute',width:1744,top:30,left:0,opacity:1-next}}/>
    <Img src={asset('official-output.png')} style={{position:'absolute',width:1744,top:-40,left:0,opacity:next}}/>
  </Screen>
  {motion&&<BuildCues frame={f} next={next}/>}
  {motion&&<OutputCues frame={f} next={next}/>}
 </Paper>;
}

export function PipelineEdit({aligned=false,followOrder=false,tailMotion=false}:{aligned?:boolean;followOrder?:boolean;tailMotion?:boolean}={}) {
 const d=editDurations;
 return <SeriesEdit shots={[
   [d.sources,<SourceScene/>],
   ...(followOrder?[[pipelineFollowFrames,<FollowShot/>]] as [number,React.ReactNode][]:[
     [d.approved,<OffthreadVideo src={asset(aligned?'aligned.mp4':'approved.mp4')} muted style={dimensions}/>],
     [d.result,<FinishOrder aligned={aligned}/>],
   ] as [number,React.ReactNode][]),
   [d.graph,<GraphEvidence motion={followOrder}/>],
   [d.join,<JoinEvidence/>],
   [d.deploy,<DeployEvidence motion={followOrder} tailMotion={tailMotion}/>],
   [d.build,<BuildEvidence motion={tailMotion}/>],
 ]}/>;
}

export function PipelineEditAligned(){return <PipelineEdit aligned/>;}
export function PipelineEditFollow(){return <PipelineEdit followOrder/>;}
export function PipelineEditTail(){return <PipelineEdit followOrder tailMotion/>;}

function SeriesEdit({shots}:{shots:[number,React.ReactNode][]}) {
 let from=0;
 return <AbsoluteFill>{shots.map(([duration,shot])=>{
   const start=from;
   from+=duration;
   return <Sequence key={start} from={start} durationInFrames={duration} layout="none">{shot}</Sequence>;
 })}</AbsoluteFill>;
}
