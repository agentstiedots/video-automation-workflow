import React from 'react';
import {AbsoluteFill,Img,OffthreadVideo,Sequence,staticFile,useCurrentFrame} from 'remotion';
import {order,result,peak,data,colors,blend,progress,reveal,useSeconds,celsius} from './shared';
import trackedTurn from './turn-tracking.json';
import recordTrack from './record-plate-tracking.json';
import './pipeline-depth.css';

type Point=readonly [number,number];
type XYZ=readonly [number,number,number];
type Reading=typeof data.temperature_readings[number];
const approach=45;
const turnStart=288;
const turnLength=trackedTurn.matrices.length;
export const pipelineFrontFrames=turnStart+turnLength+24;
const turnEnd=turnStart+turnLength;
export const pipelineFollowFrames=turnEnd+108;
export const excelLessonStart=turnStart;
export const excelLessonFrames=681;

function projectFrame(h:number[],[x,y]:Point):Point {
 const z=h[6]*x+h[7]*y+h[8];
 return [(h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z];
}
function cssProject(h:number[]) {
 return `matrix3d(${[h[0],h[3],0,h[6],h[1],h[4],0,h[7],0,0,1,0,h[2],h[5],0,h[8]].join(',')})`;
}
const matchBay:Point=[568,353], timeBay:Point=[995,433], workbench:Point=[1463,564];
const inlet:Point=[510,753];
const matchGate:Point=[563,518];
const filterGate:Point=[966,625];
const exitPin:Point=[1329,682];
const liveIoT=data.temperature_readings.filter(r=>r.device_id===order.device_id);
const inWindow=new Set(data.included_readings.map(r=>r.reading_time));
const key=(reading:Reading)=>`${reading.device_id}/${reading.reading_time}`;
const viewportBasis=[1,.33,-.78,.72] as const;
const project=(origin:Point,[u,v,z]:XYZ):Point=>[
 origin[0]+viewportBasis[0]*u+viewportBasis[2]*v,
 origin[1]+viewportBasis[1]*u+viewportBasis[3]*v-z,
];
const pairs=(points:Point[])=>points.map(point=>point.join(',')).join(' ');
const shift=(a:Point,b:Point,n:number):Point=>[blend(a[0],b[0],n),blend(a[1],b[1],n)];
const at=(p:Point,u=0,v=0,z=0)=>project(p,[u,v,z]);
const plane=(p:Point)=>`matrix(${[...viewportBasis,...p].join(' ')})`;
const face=(p:Point)=>`matrix(1 .33 0 1 ${p[0]} ${p[1]})`;
function follow(points:Point[],amount:number):Point {
 const lengths=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1]));
 let dist=lengths.reduce((a,b)=>a+b,0)*amount;
 for(let i=0;i<lengths.length;i++){
  if(dist<=lengths[i]) return shift(points[i],points[i+1],dist/lengths[i]);
  dist-=lengths[i];
 }
 return points[points.length-1];
}
function Plate({origin,w,d,h=10,top='#e3edf5',frontFill='#718397',rightFill='#a5b4c3',edge='#61768d'}:{origin:Point;w:number;d:number;h?:number;top?:string;frontFill?:string;rightFill?:string;edge?:string}) {
 const pts=(...coords:XYZ[])=>pairs(coords.map(c=>project(origin,c)));
 return <g stroke={edge} strokeWidth="1.05" strokeLinejoin="round">
  <polygon points={pts([0,d,0],[w,d,0],[w,d,h],[0,d,h])} fill={frontFill}/>
  <polygon points={pts([w,0,0],[w,d,0],[w,d,h],[w,0,h])} fill={rightFill}/>
  <polygon points={pts([0,0,h],[w,0,h],[w,d,h],[0,d,h])} fill={top}/>
 </g>;
}
function Bay({origin,w,d,lift,amount,shade,accent,label,status,children}:{origin:Point;w:number;d:number;lift:number;amount:number;shade:number;accent:string;label:string;status:string;children:React.ReactNode}) {
 const roof=at(origin,0,0,44+lift*110);
 return <g opacity={amount} style={{filter:`grayscale(${shade*.74}) brightness(${blend(1,.76,shade)})`}}>
   <Plate origin={at(origin,9,9,-6)} w={w+8} d={d+3} h={6} top="#48637b35" frontFill="#49627922" rightFill="#49627922" edge="#536e8633"/>
   <Plate origin={origin} w={w} d={d} h={22} top="#dce8f0" frontFill="#70869a" rightFill="#a8bbca"/>
   <g transform={plane(at(origin,9,8,22))}>
     <rect width={w-18} height={d-16} rx="2" fill="#263d52" stroke="#617c95" strokeWidth="2"/>
     {[.25,.5,.75].map((m,i)=><path key={i} d={`M8 ${(d-16)*m}H${w-27}`} fill="none" stroke="#426179" strokeDasharray="4 5" opacity=".58"/>)}
   </g>
   <Plate origin={at(origin,0,0,22)} w={w} d={8} h={13} top="#b7cbd9" frontFill="#6b8297" rightFill="#889eae"/>
   <Plate origin={at(origin,w-8,0,22)} w={8} d={d} h={14} top="#a4b9ce" frontFill="#6b8297" rightFill="#829caf"/>
   {children}
   <Plate origin={at(origin,0,d-7,18)} w={w} d={11} h={16} top="#bbcfde" frontFill="#7992a6" rightFill="#9eb7c8"/>
   <g transform={face(at(origin,9,d+4,19))}>
     <rect x="0" y="-11" width={w-22} height="20" rx="2" fill="#233a4e"/>
     <circle cx="10" cy="-1" r="3.5" fill={accent}/><text x="20" y="4" fill="#f1f8ff" fontSize="15" fontWeight="700">{status}</text>
   </g>
   <g opacity={lift*.64} stroke="#91a5ba" strokeDasharray="5 6" strokeWidth="1.55">
    {([[5,4],[w-5,4],[w-5,d-4]] as Point[]).map(([u,v])=>{const a=at(origin,u,v,35),b=at(origin,u,v,42+lift*109);return <line key={u+','+v} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}/>;})}
   </g>
   <g opacity={1-.06*lift}>
     <Plate origin={roof} w={w} d={d} h={12} top="#ebf3f8" frontFill="#91a8b9" rightFill="#c7d6e0"/>
     <g transform={plane(at(roof,12,11,12.3))}>
      <rect width={w-24} height="28" rx="2" fill="#d4e3ee"/><rect width="5" height="28" fill={accent}/>
      <text x="14" y="21" fontSize="24" fontWeight="700" fill="#1d3d55">{label}</text>
      <path d={`M10 43h${w-40}m-${w-40} 8h${w-40}m-${w-40} 8h${w-40}`} stroke="#afc4d5" fill="none" strokeWidth="2"/>
     </g>
   </g>
 </g>;
}
function Chip({origin,w=108,d=38,label,value,tone='blue',opacity=1,inline=false}:{origin:Point;w?:number;d?:number;label:string;value:string;tone?:'blue'|'purple'|'warning'|'green';opacity?:number;inline?:boolean}) {
 const paints={blue:['#e0edfd','#5277a1','#193958'],purple:['#e8defb','#7b67a7','#3e296e'],warning:['#ffe7d7','#bb794c','#843814'],green:['#dcf6e8','#4a9679','#135744']}[tone];
 return <g opacity={opacity}>
  <Plate origin={origin} w={w} d={d} h={8} top={paints[0]} frontFill={paints[1]} rightFill={paints[1]} edge={paints[1]}/>
  <g transform={plane(at(origin,6,4,8.2))} fill={paints[2]}>
   <text x="0" y={inline?23:18} fontSize={inline?16:21} fontWeight="800">{label}</text>
   <text x={inline?w-13:1} y={inline?23:44} fontSize={inline?21:26} textAnchor={inline?'end':'start'} fontWeight="800">{value}</text>
  </g>
 </g>;
}
function Wire({points,amount,tint}:{points:Point[];amount:number;tint:string}) {
 return <g opacity={amount>.001?1:0} strokeLinejoin="round" strokeLinecap="round" fill="none">
  <polyline points={pairs(points)} stroke="#eff6ff" strokeWidth="9" opacity=".79"/>
  <polyline points={pairs(points)} stroke={tint} strokeWidth="3.5" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-amount}/>
  <circle cx={points[0][0]} cy={points[0][1]} r="6" fill={tint} stroke="#f4faff" strokeWidth="2"/>
 </g>;
}
function Gate({origin,u,closed,accent}:{origin:Point;u:number;closed:number;accent:string}) {
 const bottom=at(origin,u,19,22); const back=at(origin,u,140,22);const height=blend(91,47,closed);
 const a=at(origin,u,19,height), b=at(origin,u,140,height);
 return <g opacity={closed} stroke={accent} strokeWidth="2.3" strokeLinejoin="round">
   <polygon points={pairs([a,b,back,bottom])} fill={accent} fillOpacity=".24"/>
   <path d={`M${a.join(' ')}L${b.join(' ')}`} fill="none" strokeWidth="5"/>
   <circle cx={back[0]} cy={back[1]} r="4" fill={accent}/>
 </g>;
}
function ModuleRecord({amount,written,depth=1}:{amount:number;written:number;depth?:number}) {
 const root=workbench,w=361,d=158;
 return <g opacity={amount}>
  <Plate origin={at(root,0,0,24-24*depth)} w={w} d={d} h={24*depth} top="#d5e8e1" frontFill="#547f77" rightFill="#9dbeb3" edge="#759d90"/>
  <g transform={plane(at(root,11,10,24.2))}>
   <rect width="340" height="133" fill={written>.6?'#e2f4e9':'#f1f7f7'} stroke="#abcfc0" strokeWidth="2"/>
   <text x="16" y="32" fontSize="23" fill="#45665e" fontWeight="700">工单记录</text>
   <path d="M15 44H324M177 62V118" stroke="#99b6ac" fill="none" strokeWidth="1.6"/>
   <text x="15" y="98" fontSize="34" fontWeight="800" fill="#173843">{order.work_order_id}</text>
   <text x="192" y="69" fontSize="21" fill="#3e6f62">最高读数</text>
   <text x="194" y="112" fontSize="51" fontWeight="800" fill={written>.45?colors.teal:'#7a8e88'}>{written>.45?celsius(result.max_recorded_c):'—'}</text>
  </g>
  {written>.45&&<g transform={face(at(root,13,d+1,17))} opacity={depth}><text x="0" y="2" fontSize="15" fontWeight="800" fill="#edfff5">●　最高读数已写入</text></g>}
 </g>;
}
function SeatedRecord({pose,amount,written,extension=0,incoming=0,verdict=0}:{
 pose:number[];amount:number;written:number;extension?:number;incoming?:number;verdict?:number;
}) {
 const width=430+262*extension;
 const badge=result.difference_c===null?'':`+${celsius(result.difference_c)}`;
 return <svg className="cutaway-scene" width={width} height="146" aria-hidden="true" fontFamily="PingFang SC, STHeiti, sans-serif"
   style={{transformOrigin:'0 0',transform:cssProject(pose),opacity:amount}}>
  <rect x="1" y="1" width={width-2} height="144" fill={written>.45?'#e7f4ed':'#edf2f3'} stroke="#799c90" strokeWidth="2"/>
  <path d="M3 2V143" stroke="#377b68" strokeWidth="5"/>
  <text x="19" y="32" fill="#285b4c" fontSize="24" fontWeight="750">工单记录</text>
  <path d={`M18 44H${width-19}M208 61V127`} stroke="#9bbcaf" strokeWidth="1.5"/>
  <text x="19" y="107" fontSize="43" fontWeight="850" fill="#173843">{order.work_order_id}</text>
  <text x="225" y="74" fontSize="22" fontWeight="700" fill="#3e6f62">最高读数</text>
  <text x="226" y="122" fontSize="48" fontWeight="850" fill={written>.45?colors.teal:'#7a8e88'}>{written>.45?celsius(result.max_recorded_c):'—'}</text>
  {extension>.56&&<g opacity={progress(extension,.56,.99)}>
   <path d="M429 60V129M564 60V129" stroke="#9bbcaf" strokeWidth="1.5"/>
   <text x="446" y="74" fontSize="21" fontWeight="700" fill="#3e6f62">温度上限</text>
   <text x="446" y="122" fontSize="42" fontWeight="820" fill={incoming>.984?colors.teal:'#789389'}>{incoming>.984?celsius(result.limit_c):'—'}</text>
   <text x="578" y="74" fontSize="20" fontWeight="700" fill="#3e6f62">判定</text>
   <text x="578" y="111" fontSize="31" fontWeight="800" fill={verdict>.35?colors.hot:'#789389'}>{verdict>.35?badge:'—'}</text>
   {verdict>.35&&<text x="578" y="133" fontSize="16" fontWeight="750" fill={colors.hot}>{result.status}</text>}
  </g>}
 </svg>;
}
const seat=recordTrack.plate[0];
const seatIn=projectFrame(seat,[143,2]);
const seatWrite=projectFrame(seat,[284,102]);
const corners:Point[]=[[0,0],[430,0],[430,146],[0,146]];
const frontQuad:Point[]=[[800,442],[1445,442],[1445,661],[800,661]];
const neutral=[1,0,0] as const;
const lastPlateFrame=10;
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const smooth=(n:number)=>n*n*(3-2*n);
const ramp=(frame:number,start:number,end:number)=>smooth(clamp((frame-start)/(end-start),0,1));

function quadPose([a,b,c,d]:Point[]):number[] {
 const dx=b[0]-c[0], ex=d[0]-c[0], rx=a[0]-b[0]+c[0]-d[0];
 const dy=b[1]-c[1], ey=d[1]-c[1], ry=a[1]-b[1]+c[1]-d[1];
 const det=dx*ey-ex*dy;
 const g=(rx*ey-ex*ry)/det,h=(dx*ry-rx*dy)/det;
 return [(b[0]-a[0]+g*b[0])/430,(d[0]-a[0]+h*d[0])/146,a[0],
         (b[1]-a[1]+g*b[1])/430,(d[1]-a[1]+h*d[1])/146,a[1],g/430,h/146,1];
}

function heldFrame(k:number) {
 const raw=corners.map(p=>projectFrame(recordTrack.plate[k],p));
 const x=raw.reduce((sum,p)=>sum+p[0],0)/4,y=raw.reduce((sum,p)=>sum+p[1],0)/4;
 const u=ramp(k,0,lastPlateFrame),zoom=1+.17*u;
 const cx=blend(1423,1240,u),cy=blend(783,755,u);
 const dx=clamp(cx-zoom*x,1920*(1-zoom),0),dy=clamp(cy-zoom*y,1080*(1-zoom),0);
 return {quad:raw.map(([x,y]):Point=>[dx+zoom*x,dy+zoom*y]),camera:[zoom,dx,dy] as const};
}

const heldEnd=heldFrame(lastPlateFrame);
export function followRuleState(frame:number) {
 const post=frame-turnEnd;
 return {show:ramp(post,0,14),extension:ramp(post,0,27),incoming:ramp(post,21,71),verdict:ramp(post,70,86)};
}
export function excelLessonState(frame:number) {
 const t=frame/24;
 return {show:ramp(t,2.53,3.12),extension:ramp(t,10.76,12.23),
         incoming:ramp(t,12.15,14.18),verdict:ramp(t,21.94,22.63)};
}
function workOrderCamera(k:number) {
 if(k<=lastPlateFrame) return heldFrame(k);
 const u=ramp(k,lastPlateFrame,turnLength-1);
 return {quad:heldEnd.quad.map((p,i)=>shift(p,frontQuad[i],u)),
 camera:heldEnd.camera.map((v,i)=>blend(v,neutral[i],u))};
}
const matchCell=(i:number):Point=>at(matchBay,18+i%2*121,17+Math.floor(i/2)*44,23);
const timeCell=(i:number,lift=0):Point=>at(timeBay,17+i*68,51,23+lift);
const arrival=(i:number)=>[1.98+i*.12,3.10+i*.12] as const;
const transfer=(i:number)=>[4.67+i*.12,5.84+i*.12] as const;
const matchRoute=(i:number):Point[]=>[inlet,[536,719],[526,644],[551,571],matchGate,matchCell(i)];
const filterRoute=(i:number):Point[]=>[matchCell(i),[739,527],[798,572],[888,616],filterGate,timeCell(i)];
const peakIndex=liveIoT.findIndex(r=>r.reading_time===peak.reading_time);
const resultPath:Point[]=[timeCell(peakIndex,24),[1172,622],exitPin,[1438,707],[1536,737],at(workbench,235,84,25)];
const seatedPath:Point[]=[timeCell(peakIndex,24),[1172,622],[1243,655],[1312,677],seatIn,seatWrite];
function Step({stage,count,detail,shade}:{stage:string;count:string;detail:string;shade:string}) {
 return <div className="cutaway-step" style={{borderColor:shade}}>
   <span style={{color:shade}}>{stage}</span><strong>{count}</strong><p>{detail}</p>
 </div>;
}
export function PipelineCutaway({turn=false,aligned=false,followOrder=false,excelLesson=false}:{
 turn?:boolean;aligned?:boolean;followOrder?:boolean;excelLesson?:boolean;transparent?:boolean;
}={}) {
 const t=useSeconds(),frame=useCurrentFrame();
 const turns=turn&&frame>=turnStart;
 const turnFrame=turns?Math.min(frame-turnStart,turnLength-1):0;
 const turnPose=trackedTurn.matrices[turnFrame];
 const sourceTime=trackedTurn.source_frames[turnFrame];
 const retireBays=turns?progress(turnFrame,1,14):0;
 const planar=turns?progress(sourceTime,92,109):0;
 const show=progress(t,1.875,2.39),matchOpen=progress(t,1.94,2.82),scan=progress(t,3.49,4.26),reject=progress(t,4.04,4.64);
 const slideFocus=progress(t,4.71,5.71),filterOpen=progress(t,4.9,5.85),shutter=progress(t,6.25,7.03),outside=progress(t,7.10,7.93);
 const pick=progress(t,8.1,8.78),deliver=progress(t,8.98,10.77),wrote=progress(t,10.83,11.29),finishFocus=progress(t,9.22,10.83);
 const [spotX,spotY]=turns?projectFrame(turnPose,[1522,680]):[blend(blend(666,1120,slideFocus),1522,finishFocus),blend(blend(445,541,slideFocus),680,finishFocus)];
 const displayRecord=progress(t,9.23,10.26);
 const line=aligned?seatedPath:resultPath;
 const rearPose=recordTrack.plate[Math.min(turnFrame,recordTrack.plate.length-1)];
 const frontPose=recordTrack.front[Math.max(0,turnFrame-recordTrack.frontStart)];
 const frontAmount=progress(turnFrame,recordTrack.frontStart,recordTrack.frontStart+10);
 const camera=followOrder&&turns?workOrderCamera(turnFrame):null;
 const [zoom,panX,panY]=camera?.camera??neutral;
 const cameraFit=followOrder&&turns?{transformOrigin:'0 0',transform:`translate(${panX}px,${panY}px) scale(${zoom})`}:{};
 const ruleState=excelLesson?excelLessonState(frame-excelLessonStart):followRuleState(frame);
 const modelVeil=followOrder&&turns ? .76*ramp(turnFrame,lastPlateFrame,51) : 0;
 const currentSeat=camera?quadPose(camera.quad):seat;
 const retreat=at(matchBay,188,215,10);
 const callout=progress(t,4.02,4.18)*(1-progress(t,4.64,4.91));
 const rejected=shift(matchCell(5),retreat,reject);
 const indicator:Point=[rejected[0]+39,rejected[1]+19];
 const matchLift=matchOpen*(1-progress(t,5.25,6.02)),filterLift=filterOpen*(1-progress(t,9.63,10.5));
 const steps= followOrder&&frame>=turnEnd ? {stage:'校验工艺上限',count:ruleState.verdict>.35?`+${celsius(result.difference_c)}`:celsius(result.max_recorded_c),detail:ruleState.incoming>.984?'实测温度与 Excel 上限已在同一行':'同一张工单 · 等待工艺上限',shade:colors.teal}
   : turns&&sourceTime>=99 ? {stage:'正视工单',count:celsius(result.max_recorded_c),detail:`${order.work_order_id} · 最高读数`,shade:colors.teal}
   : t<4.65 ? {stage:'设备匹配',count:reject>.54?'6 → 5 条':'M-17',detail:reject>.43?'M-18 读数从侧口退回':'同一台设备的读数进入匹配仓',shade:colors.blue}
   : t<8.05 ? {stage:'时间筛选',count:outside>.53?'5 → 3 条':`${order.start_time}–${order.end_time}`,detail:outside>.19?'开工前与完工时刻的读数退出':'开工计入，完工时刻不计入',shade:colors.violet}
   : t<10.88 ? {stage:'取最高读数',count:celsius(peak.temperature_c),detail:`${peak.reading_time} · 保留下来的最高一条`,shade:colors.teal}
   : {stage:'写入工单',count:celsius(result.max_recorded_c),detail:`${order.work_order_id} 的最高读数已更新`,shade:colors.teal};
 const scanPlane=plane(at(matchBay,9,8,23.3));
 return <AbsoluteFill className="pipeline-depth cutaway">
  {frame<approach?
   <Sequence durationInFrames={approach} layout="none"><OffthreadVideo src={staticFile('pipeline-workbench/approach.mp4')} muted style={{width:'100%',height:'100%',objectFit:'cover'}}/></Sequence>
   :turns&&frame<turnStart+turnLength?
    <Sequence from={turnStart} durationInFrames={turnLength} layout="none"><OffthreadVideo src={staticFile('pipeline-workbench/turn-front.mp4')} muted style={{width:'100%',height:'100%',objectFit:'cover',...cameraFit}}/></Sequence>
    :<Img src={staticFile(turns?'pipeline-workbench/front-frame.png':'pipeline-workbench/locked-frame.png')} style={{width:'100%',height:'100%',objectFit:'cover'}}/>}
  <div className="depth-surface" style={{opacity:progress(t,1.875,2.03)*(1-retireBays)}}><b>读数加工层</b><span>{order.work_order_id}　·　{order.device_id}</span></div>
  <div className="cutaway-header-veil"/>
  <svg className="cutaway-scene" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true">
    <defs><radialGradient id="bay-focus"><stop offset="0" stopColor="black"/><stop offset=".48" stopColor="black"/><stop offset="1" stopColor="white"/></radialGradient>
     <mask id="bay-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><rect width="1920" height="1080" fill="white"/><ellipse cx={spotX} cy={spotY} rx={blend(710,590,finishFocus)} ry="490" fill="url(#bay-focus)"/></mask>
    </defs>
    <rect width="1920" height="1080" fill="#82909b" opacity={.57*show*show} mask="url(#bay-mask)"/>
    <g opacity={show*(1-retireBays)} fontFamily="STHeiti, sans-serif">
      <Wire points={[inlet,[536,719],[526,644],[551,571],matchGate]} amount={progress(t,1.98,3.1)} tint={colors.blue}/>
      <Wire points={[[739,527],[798,572],[888,616],filterGate]} amount={progress(t,4.67,5.84)} tint={colors.violet}/>
      <Wire points={line.slice(1,5)} amount={deliver} tint={colors.teal}/>
      <Bay origin={matchBay} w={274} d={161} lift={matchLift} amount={matchOpen} shade={slideFocus} accent="#66bdff" label="设备匹配仓" status={reject>.54?'M-17  ·  5 条通过':'M-17  ·  匹配设备号'}>
        {data.temperature_readings.map((reading,i)=>{
          const [,arrived]=arrival(i); const [startTransfer]=transfer(i);
          if(t<arrived||t>=startTransfer&&reading.device_id===order.device_id) return null;
          const wrong=reading.device_id!==order.device_id;
          const end=retreat;
          return <Chip key={key(reading)} origin={wrong?shift(matchCell(i),end,reject):matchCell(i)} label={reading.device_id} value={celsius(reading.temperature_c)} inline tone={wrong&&scan>.65?'warning':'blue'} opacity={wrong?1-progress(t,4.40,4.64):1}/>;
        })}
        {scan>0&&<g transform={scanPlane} opacity={1-reject}>
          <rect x={blend(2,245,scan)} y="0" width="9" height="143" fill="#9cdeff" opacity=".55"/>
          <path d={`M${blend(2,245,scan)+5} 0v143`} fill="none" stroke="#d9f5ff" strokeWidth="2"/>
        </g>}
      </Bay>
      <Bay origin={timeBay} w={372} d={161} lift={filterLift} amount={filterOpen} shade={finishFocus} accent="#c6a7ff" label="时间筛选仓" status={outside>.5?'09:20–09:34  ·  3 条通过':'09:20–09:34  ·  工单加工时段'}>
        {shutter>0&&<g transform={plane(at(timeBay,0,0,22.9))} opacity={shutter}>
           <rect x="82" y="12" width="205" height="136" fill="#ad86f7" fillOpacity=".15" stroke="#c6b0ec" strokeWidth="1.2"/>
        </g>}
        {liveIoT.map((reading,i)=>{
          const [,arrived]=transfer(i);
          if(t<arrived||i===peakIndex&&t>=8.98) return null;
          const denied=!inWindow.has(reading.reading_time),lift=i===peakIndex?pick*24:0;
          const eject=at(timeBay,17+i*68+(i===0?-39:47),180,8);
          return <Chip key={key(reading)} origin={denied?shift(timeCell(i),eject,outside):timeCell(i,lift)} w={62} d={62} label={reading.reading_time} value={`${reading.temperature_c}°`} tone={denied&&shutter>.45?'warning':i===peakIndex&&pick>.1?'green':'purple'} opacity={denied?1-progress(t,7.67,7.96):1}/>;
        })}
        <Gate origin={timeBay} u={81} closed={shutter*filterLift} accent="#bd9de7"/>
        <Gate origin={timeBay} u={285} closed={shutter*filterLift} accent="#bd9de7"/>
      </Bay>
      {data.temperature_readings.map((reading,i)=>{
        const [start,end]=arrival(i);
        if(t<start||t>=end) return null;
        const amount=progress(t,start,end);
        return <Chip key={key(reading)} origin={follow(matchRoute(i),amount)} w={108} d={38} label={reading.device_id} value={celsius(reading.temperature_c)} inline opacity={progress(t,start,start+.14)}/>;
      })}
      {liveIoT.map((reading,i)=>{
        const [start,end]=transfer(i);
        if(t<start||t>=end) return null;
        const amount=progress(t,start,end);
        const w=blend(108,62,amount),d=blend(38,62,amount);
        return <Chip key={key(reading)} origin={follow(filterRoute(i),amount)} w={w} d={d} label={amount<.48?reading.device_id:reading.reading_time} value={`${reading.temperature_c}°`} inline={amount<.48} tone="purple"/>;
      })}
      {!aligned&&!turns&&<ModuleRecord amount={displayRecord} written={wrote}/>}
      {!aligned&&t>=8.98&&t<11.07&&<Chip origin={follow(resultPath,deliver)} w={92} d={40} label="写入" value={celsius(peak.temperature_c)} tone="green" inline opacity={1-progress(t,10.7,11.07)}/>}
      {!aligned&&t>4.03&&t<4.68&&<text x="446" y="577" fontSize="24" fontWeight="800" fill="#a9512a" opacity={progress(t,4.03,4.18)*(1-progress(t,4.54,4.68))}>M-18 退回</text>}
    </g>
  </svg>
  {modelVeil>0&&<AbsoluteFill style={{background:'#edf2f5',opacity:modelVeil}}/>}
  {followOrder&&displayRecord>0&&<SeatedRecord pose={currentSeat} amount={displayRecord} written={wrote} {...ruleState}/>}
  {aligned&&!followOrder&&!turns&&displayRecord>0&&<SeatedRecord pose={seat} amount={displayRecord} written={wrote}/>}
  {aligned&&!followOrder&&turns&&turnFrame<recordTrack.plate.length&&<SeatedRecord pose={rearPose} amount={1-progress(turnFrame,15,24)} written={1}/>}
  {aligned&&!followOrder&&turns&&frontAmount>0&&<SeatedRecord pose={frontPose} amount={frontAmount} written={1}/>}
  {aligned&&((t>=8.98&&t<11.07)||callout>0)&&<svg className="cutaway-scene" width="1920" height="1080" aria-hidden="true" fontFamily="PingFang SC, STHeiti, sans-serif">
    {t>=8.98&&t<11.07&&<Chip origin={follow(seatedPath,deliver)} w={92} d={40} label="写入" value={celsius(peak.temperature_c)} tone="green" inline opacity={1-progress(t,10.7,11.07)}/>}
    {callout>0&&<g opacity={callout}>
      <path d={`M399 543H462L507 563H${indicator[0]-33}L${indicator.join(' ')}`} fill="none" stroke="#f7eee5" strokeWidth="7" strokeLinejoin="round"/>
      <path d={`M399 543H462L507 563H${indicator[0]-33}L${indicator.join(' ')}`} fill="none" stroke="#a9512a" strokeWidth="2.5" strokeLinejoin="round"/>
      <circle cx={indicator[0]} cy={indicator[1]} r="6" fill="#fff5eb" stroke="#a9512a" strokeWidth="2"/>
      <rect x="146" y="510" width="254" height="65" fill="#fff5ea" stroke="#bf8264" strokeWidth="1.6"/>
      <rect x="146" y="510" width="5" height="65" fill="#a9512a"/>
      <text x="167" y="556" fontSize="43" fontWeight="800" fill="#8e4220">M-18 退回</text>
    </g>}
  </svg>}
  {!aligned&&turns&&<svg className="cutaway-scene" style={{transformOrigin:'0 0',transform:cssProject(turnPose)}} width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true" fontFamily="STHeiti, sans-serif">
    <ModuleRecord amount={1} written={1} depth={1-planar}/>
  </svg>}
  <div className="depth-heading" style={reveal(progress(t,.1,.56))}><div>Foundry · 数据加工</div><h1>读数怎样写进工单</h1><span>{order.work_order_id}　/　{order.device_id}</span></div>
  <div className="cutaway-step-wrap" style={reveal(show)}><Step {...steps}/></div>
  <div className="depth-evidence">工单教学示例</div>
 </AbsoluteFill>;
}

export function PipelineFront(){return <PipelineCutaway turn/>;}

export function PipelineFrontAligned(){return <PipelineCutaway turn aligned/>;}

export function PipelineFollow(){return <PipelineCutaway turn aligned followOrder/>;}
