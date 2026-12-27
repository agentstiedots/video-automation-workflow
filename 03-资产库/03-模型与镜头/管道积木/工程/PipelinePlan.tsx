import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {order,result,peak,data,colors,blend,progress,reveal,celsius} from './shared';
import {pathPoint, Flow, Tile} from './Routing';
import trackedTurn from './turn-tracking.json';
import './pipeline-depth.css';
import './pipeline-plan.css';

type Point=readonly [number,number];
type Reading=typeof data.temperature_readings[number];
const approachFrames=14;
const turnFrames=trackedTurn.matrices.length;
export const planStart=approachFrames+turnFrames;
export const planFrames=planStart+216;
const match={x:307,y:275,w:552,h:422};
const time={x:893,y:275,w:455,h:422};
const output={x:1401,y:275,w:471,h:422};
const IoT=data.temperature_readings.filter(reading=>reading.device_id===order.device_id);
const included=new Set(data.included_readings.map(r=>r.reading_time));
const peakIdx=IoT.findIndex(r=>r.reading_time===peak.reading_time);
const readingId=(r:Reading)=>`${r.device_id}-${r.reading_time}`;
const matchCell=(i:number):Point=>[match.x+43+(i%2)*234,match.y+109+Math.floor(i/2)*78];
const timeCell=(i:number):Point=>[time.x+18+i*84,time.y+170];
const inlet:Point=[529,923];
const matchPort:Point=[585,704];
const matchExit:Point=[862,610];
const timePort:Point=[902,610];
const timeExit:Point=[1349,532];
const outputPort:Point=[1404,532];
const routeIn=(i:number):Point[]=>[inlet,[529,790],[585,790],matchPort,[matchCell(i)[0]+90,651],matchCell(i)];
const routeAcross=(i:number):Point[]=>[matchCell(i),[748,584],matchExit,timePort,[938,567],timeCell(i)];
const routeWrite:Point[]=[timeCell(peakIdx),[1241,535],timeExit,outputPort,[1691,539]];
const arrivals=(i:number)=>[.21+i*.098,1.0+i*.098] as const;
const transfers=(i:number)=>[2.37+i*.135,3.21+i*.135] as const;
const mix=(a:Point,b:Point,t:number):Point=>[blend(a[0],b[0],t),blend(a[1],b[1],t)];
export {pathPoint, Flow, Tile};
export function Bay({box,title,detail,color,lit,children}:React.PropsWithChildren<{box:typeof match;title:string;detail:string;color:string;lit:number}>) {
  const {x,y,w,h}=box;
  return <g style={{filter:`grayscale(${blend(.72,0,lit)}) brightness(${blend(.82,1,lit)})`}}>
    <rect x={x+4} y={y+8} width={w} height={h} rx="5" fill="#18334a" opacity=".20"/>
    <rect x={x} y={y} width={w} height={h} rx="4" fill="#e6edf2" stroke="#718497" strokeWidth="2"/>
    <rect x={x+9} y={y+8} width={w-18} height={h-17} rx="3" fill="#f6f9fb" stroke="#a7bac9" strokeWidth="1.6"/>
    <path d={`M${x+12} ${y+9}H${x+w-13}`} stroke={color} strokeWidth="5" opacity={blend(.35,.9,lit)}/>
    <circle cx={x+28} cy={y+37} r="4.5" fill={color}/><text x={x+44} y={y+47} fontSize="32" fontWeight="800" fill="#1a334b">{title}</text>
    <text x={x+25} y={y+79} fontSize="21" fill="#4e6b80">{detail}</text>
    {children}
  </g>;
}
export function Recess({box}:{box:typeof match}) {
  const x=box.x+19,y=box.y+97,w=box.w-38,h=box.h-158;
  return <g>
    <rect x={x} y={y} width={w} height={h} rx="3" fill="#253d53" stroke="#617b95" strokeWidth="2"/>
    <path d={`M${x+5} ${y+5}H${x+w-5}M${x+5} ${y+6}V${y+h-6}`} stroke="#102638" strokeWidth="4"/>
    <path d={`M${x+6} ${y+h-5}H${x+w-5}V${y+5}`} fill="none" stroke="#55738d" strokeWidth="2"/>
  </g>;
}
export function Port({point,xShift=0,color=colors.blue,amount=1}:{point:Point;xShift?:number;color?:string;amount?:number}) {
  return <g opacity={amount} transform={`translate(${point[0]+xShift} ${point[1]})`}><rect x="-17" y="-9" width="34" height="18" rx="2" fill="#29455d" stroke="#adbdcc" strokeWidth="2"/><rect x="-8" y="-3" width="16" height="6" rx="1" fill={color}/></g>;
}
function Label({x,y,children,color=colors.ink}:React.PropsWithChildren<{x:number;y:number;color?:string}>) {
  return <text x={x} y={y} fill={color} fontSize="25" fontWeight="700">{children}</text>;
}
export function Mask({cx,cy,amount}:{cx:number;cy:number;amount:number}) {
  return <>
    <defs><radialGradient id="plan-spotlight"><stop offset="0" stopColor="black"/><stop offset=".45" stopColor="black"/><stop offset="1" stopColor="white"/></radialGradient>
     <mask id="plan-shade" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><rect width="1920" height="1080" fill="white"/><ellipse cx={cx} cy={cy} rx="670" ry="510" fill="url(#plan-spotlight)"/></mask></defs>
    <rect width="1920" height="1080" fill="#77848e" opacity={amount*.65} mask="url(#plan-shade)"/>
  </>;
}
function PanelActions({t}:{t:number}) {
  const show=progress(t,0,.32);
  const scan=progress(t,1.17,1.76),reject=progress(t,1.71,2.24);
  const glowTime=progress(t,2.3,3.12),gate=progress(t,3.63,4.34),spill=progress(t,4.26,5.07);
  const pick=progress(t,5.13,5.71),run=progress(t,5.91,7.25),write=progress(t,7.31,7.8);
  const glowOutput=progress(t,5.91,7.35);
  const focusX=blend(blend(586,1124,glowTime),1644,glowOutput);
  const moveHot=t>1.62&&t<2.28, last=t>=7.62;
  const scanX=blend(342,823,scan);
  const caption=t<1.72?'六条历史读数进入设备匹配仓':t<2.3?'M-18 退回，留下 5 条':t<4.26?'09:20 开工计入，09:34 完工不计入':t<5.9?'窗外两条退出，三条有效读数取最高值':'写入 WO-017 的最高读数栏';
  return <svg className="cutaway-scene" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true" fontFamily="STHeiti, sans-serif">
    <Mask cx={focusX} cy={516} amount={show}/>
    <g opacity={show}>
      <Flow points={[inlet,[529,790],[585,790],matchPort]} color={colors.blue} amount={progress(t,.21,1.3)}/>
      <Flow points={[matchExit,[883,610],timePort]} color={colors.violet} amount={progress(t,2.35,3.35)}/>
      <Flow points={[timeExit,[1380,532],outputPort]} color={colors.teal} amount={progress(t,5.95,7.2)}/>
      <Bay box={match} title="设备匹配仓" detail={`匹配条件  设备号 = ${order.device_id}`} color={colors.blue} lit={1-.54*glowTime}>
        <Recess box={match}/>
        {data.temperature_readings.map((r,i)=>{
          const [,arrived]=arrivals(i);const [leaveAt]=transfers(i);
          if(t<arrived||r.device_id===order.device_id&&t>=leaveAt) return null;
          const wrong=r.device_id!==order.device_id;
          return <Tile key={readingId(r)} point={wrong?mix(matchCell(i),[110,553],reject):matchCell(i)} label={r.device_id} value={celsius(r.temperature_c)} tone={wrong&&moveHot?'hot':'blue'} alpha={wrong?1-progress(t,2.08,2.25):1}/>;
        })}
        <g opacity={scan*(1-reject)}><rect x={scanX-8} y={377} width="16" height="258" fill="#b7eaff" opacity=".58"/><path d={`M${scanX} 382V631`} stroke="#f1fbff" strokeWidth="3"/></g>
        <Port point={matchPort} color={colors.blue}/><Port point={matchExit} color={colors.violet}/><Port point={[match.x,589]} color={colors.hot} amount={reject}/>
        <Label x={match.x+27} y={match.y+395}>{reject>.52?'6 条输入 · 5 条通过':'6 条输入'}</Label>
      </Bay>
      <Bay box={time} title="时间筛选仓" detail={`${order.start_time}–${order.end_time}  ·  完工边界不计入`} color={colors.violet} lit={glowTime*(1-.55*glowOutput)}>
        <Recess box={time}/>
        <g opacity={gate}>
          <rect x={time.x+99} y={time.y+108} width="250" height="225" fill="#c8abff" opacity=".20"/>
          <path d={`M${time.x+99} ${time.y+128}v180m250-180v180`} stroke="#d5bfff" strokeWidth="4"/>
          <text x={time.x+107} y={time.y+144} fill="#e9ddfb" fontSize="21" fontWeight="700">{order.start_time}</text>
          <text x={time.x+339} y={time.y+144} textAnchor="end" fill="#e9ddfb" fontSize="21" fontWeight="700">{order.end_time}</text>
        </g>
        {IoT.map((r,i)=>{
          const [,arrived]=transfers(i);if(t<arrived||i===peakIdx&&t>=5.91)return null;
          const excluded=!included.has(r.reading_time);
          const home=timeCell(i),rejectPoint:Point=[home[0]+(i===0?-34:20),time.y+369];
          const position:Point=excluded?mix(home,rejectPoint,spill):[home[0],home[1]-(i===peakIdx?pick*20:0)];
          return <Tile key={readingId(r)} point={position} wide={false} label={r.reading_time} value={`${r.temperature_c}°`} tone={excluded&&gate>.52?'hot':i===peakIdx&&pick>.1?'teal':'violet'} alpha={excluded?1-progress(t,4.92,5.12):1}/>;
        })}
        <Port point={timePort} color={colors.violet}/><Port point={timeExit} color={colors.teal}/>
        <Label x={time.x+25} y={time.y+395}>{spill>.54?'5 条输入 · 3 条通过':'保留加工时段内的点'}</Label>
      </Bay>
      <Bay box={output} title="工单记录" detail="工单号 · 设备 · 最高读数" color={colors.teal} lit={glowOutput}>
        <rect x={output.x+22} y={output.y+122} width={output.w-44} height="176" rx="3" fill={write>.1?'#e3f3ea':'#eaf0f5'} stroke={write>.1?'#a0c8b6':'#b8c9d8'} strokeWidth="2"/>
        <Label x={output.x+43} y={output.y+164} color="#3f6174">{order.work_order_id}　/　{order.device_id}</Label>
        <text x={output.x+43} y={output.y+215} fill="#547084" fontSize="24" fontWeight="700">最高读数</text>
        <text x={output.x+42} y={output.y+276} fill={write>.42?colors.teal:'#697d8e'} fontSize="60" fontWeight="800">{write>.42?celsius(result.max_recorded_c):'—'}</text>
        <Label x={output.x+25} y={output.y+395}>{last?'最高读数已写入':'等待汇总结果'}</Label>
        <Port point={outputPort} color={colors.teal}/>
      </Bay>
      {data.temperature_readings.map((r,i)=>{
        const [start,end]=arrivals(i);return t<start||t>=end?null:<Tile key={readingId(r)} point={pathPoint(routeIn(i),progress(t,start,end))} label={r.device_id} value={celsius(r.temperature_c)} alpha={progress(t,start,start+.15)}/>;
      })}
      {IoT.map((r,i)=>{
        const [start,end]=transfers(i);if(t<start||t>=end)return null;
        const p=progress(t,start,end);return <Tile key={readingId(r)} point={pathPoint(routeAcross(i),p)} wide={p<.4} label={p<.4?r.device_id:r.reading_time} value={`${r.temperature_c}°`} tone="violet"/>;
      })}
      {t>=5.91&&t<7.52&&<Tile point={pathPoint(routeWrite,run)} label="最高读数" value={celsius(peak.temperature_c)} tone="teal" alpha={1-progress(t,7.26,7.52)}/>}
      <Port point={inlet}/><text x="429" y="973" fontSize="24" fontWeight="700" fill="#204b77">IoT 输入</text>
      <text x="916" y="821" fontSize="33" fontWeight="800" fill={last?colors.teal:colors.ink}>{caption}</text>
      {t>1.89&&t<2.34&&<text x="94" y="644" fontSize="23" fontWeight="800" fill={colors.hot} opacity={1-progress(t,2.19,2.34)}>设备号不符</text>}
    </g>
  </svg>;
}
export function PipelinePlan() {
  const frame=useCurrentFrame(), t=Math.max(0,(frame-planStart)/24);
  const size={width:'100%',height:'100%',objectFit:'cover' as const};
  return <AbsoluteFill className="pipeline-depth pipeline-plan">
    {frame<approachFrames?
      <Sequence durationInFrames={approachFrames} layout="none"><OffthreadVideo src={staticFile('pipeline-workbench/approach.mp4')} trimBefore={45-approachFrames} muted style={size}/></Sequence>
      :frame<planStart?
       <Sequence from={approachFrames} durationInFrames={turnFrames} layout="none"><OffthreadVideo src={staticFile('pipeline-workbench/turn-front.mp4')} muted style={size}/></Sequence>
       :<Img src={staticFile('pipeline-workbench/front-frame.png')} style={size}/>}
    {frame>=planStart&&<PanelActions t={t}/>}
    <div className="plan-heading" style={reveal(progress(frame,1,9))}><div>Foundry · 数据加工</div><h1>读数怎样写进工单</h1><span>{order.work_order_id}　/　{order.device_id}</span></div>
    <div className="depth-evidence">工单教学示例</div>
  </AbsoluteFill>;
}
