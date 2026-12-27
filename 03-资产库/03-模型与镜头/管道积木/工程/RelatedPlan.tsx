import React from 'react';
import {AbsoluteFill,Img,staticFile} from 'remotion';
import {order,result,missing,peak,data,colors,blend,progress,useSeconds,celsius} from './shared';
import {Bay,Flow,Mask,Port,Recess,Tile,pathPoint} from './PipelinePlan';
import './pipeline-plan.css';

type Point=readonly [number,number];
const left={x:307,y:275,w:552,h:422};
const mid={x:893,y:275,w:455,h:422};
const right={x:1401,y:275,w:471,h:422};
const span={x:893,y:275,w:979,h:422};
const io=data.temperature_readings.filter(r=>r.device_id===order.device_id);
const allowed=new Set(data.included_readings.map(r=>r.reading_time));
const clock=`${order.start_time}–${order.end_time}`;
function Label({x,y,children,size=24,weight=700,color=colors.ink,opacity=1}:{x:number;y:number;children:React.ReactNode;size?:number;weight?:number;color?:string;opacity?:number}) {
 return <text x={x} y={y} fill={color} fontSize={size} fontWeight={weight} opacity={opacity}>{children}</text>;
}
function PlanShot({title,kicker,focus,children}:{title:string;kicker:string;focus:number;children:React.ReactNode}) {
 const t=useSeconds();return <AbsoluteFill className="pipeline-depth pipeline-plan">
  <Img src={staticFile('pipeline-workbench/front-frame.png')} style={{width:1920,height:1080,objectFit:'cover'}}/>
  <svg className="cutaway-scene" width="1920" height="1080" viewBox="0 0 1920 1080" aria-hidden="true" fontFamily="STHeiti, sans-serif">
    <Mask cx={focus} cy={515} amount={blend(.83,1,progress(t,0,.33))}/>{children}
  </svg>
  <div className="plan-heading"><div>{kicker}</div><h1>{title}</h1><span>{order.work_order_id}　/　{order.device_id}</span></div>
  <div className="depth-evidence">工单教学示例</div>
 </AbsoluteFill>;
}
function ValueCard({x,y,w=358,label,value,detail,tint=colors.teal,amount=1}:{x:number;y:number;w?:number;label:string;value:string;detail?:string;tint?:string;amount?:number}) {
 return <g transform={`translate(${x} ${y+blend(8,0,amount)})`} opacity={amount}>
  <rect width={w} height={detail?140:103} rx="3" fill="#f1f7fa" stroke="#9bb4c5" strokeWidth="1.8"/><path d={`M2 1H${w-2}`} stroke={tint} strokeWidth="3.5"/>
  <Label x={16} y={38} size={22} color="#4c6379">{label}</Label><Label x={15} y={96} size={44} weight={800} color={tint}>{value}</Label>
  {detail&&<Label x={16} y={124} size={19} color="#4a687f">{detail}</Label>}
 </g>;
}
function Shuttle({points,rail=points,t,start,end,label,value,color,tone='blue'}:{points:Point[];rail?:Point[];t:number;start:number;end:number;label:string;value:string;color:string;tone?:'blue'|'teal'|'violet'|'hot'}) {
 const p=progress(t,start,end);
 const fade=progress(t,start,start+.12)*(1-progress(t,end-.10,end+.08));
 return <>
  <Flow points={rail} amount={p} color={color}/>
  {fade>.001&&<Tile point={pathPoint(points,p)} label={label} value={value} tone={tone} alpha={fade}/>}
 </>;
}

export function ERPPlan(){
 const t=useSeconds(),choose=progress(t,.43,1.04),arrive=progress(t,1.47,2.63),window=progress(t,2.65,3.62);
 const track:Point[]=[[701,526],[839,526],[878,519],[914,519],[977,486]];
 return <PlanShot kicker="ERP 工单表" title="从工单取设备和实际时间" focus={blend(602,1020,arrive)}>
  <Bay box={left} title="生产工单" detail="实际加工记录" color={colors.blue} lit={1-.35*arrive}>
   <rect x="332" y="383" width="499" height="217" fill="#eef3f8" stroke="#a1b5c8" strokeWidth="2"/>
   {['工单','设备','实际开工','实际完工'].map((s,i)=><Label key={s} x={344+i*122} y={416} size={20} color="#536b82">{s}</Label>)}
   {data.work_orders.map((row,i)=><g key={row.work_order_id}>
    <rect x="334" y={429+i*73} width="495" height="69" rx="2" fill={i===0&&choose>.28?'#dbeafb':'#fafcfd'} stroke={i===0&&choose>.28?'#77a2d4':'#d0dce7'} strokeWidth={i===0&&choose>.28?2:1}/>
    {[row.work_order_id,row.device_id,row.start_time,row.end_time].map((v,j)=><Label key={j} x={344+j*122} y={472+i*73} size={25} weight={i===0?800:650} color={i===0&&choose>.28?colors.blue:colors.ink}>{v}</Label>)}
   </g>)}
   <Label x={335} y={660} color={colors.blue}>{choose>.6?'已选工单 WO-017':'工单列表'}</Label>
  </Bay>
  <Bay box={mid} title="本次加工范围" detail="后续传感器的筛选条件" color={colors.blue} lit={arrive}>
   <Recess box={mid}/>
   <ValueCard x={928} y={392} w={377} label="设备号" value={order.device_id} tint={colors.blue} amount={arrive}/>
   <ValueCard x={928} y={508} w={377} label="实际加工时段" value={clock} tint={colors.blue} amount={window}/>
  </Bay>
  <Shuttle points={track} rail={[[858,526],[878,526],[878,519],[900,519]]} t={t} start={1.2} end={2.62} label="设备" value={order.device_id} color={colors.blue}/>
  <Port point={[861,526]} color={colors.blue} amount={choose}/><Port point={[894,519]} color={colors.blue} amount={arrive}/>
 </PlanShot>;
}
const min=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3));
const xAt=(clock:string)=>970+(min(clock)-min('09:17'))/18*825;
const yAt=(v:number)=>606-(v-75)/25*215;
const readingsLine=io.map(r=>`${xAt(r.reading_time)},${yAt(r.temperature_c)}`).join(' ');
const includedLine=io.filter(r=>allowed.has(r.reading_time)).map(r=>`${xAt(r.reading_time)},${yAt(r.temperature_c)}`).join(' ');
export function IoTPlan(){
 const t=useSeconds(),device=progress(t,.56,1.42),window=progress(t,1.72,3.21),winner=progress(t,4.56,5.54);
 const end=blend(xAt(order.start_time),xAt(order.end_time),window);
 const x=xAt(peak.reading_time),y=yAt(peak.temperature_c);
 return <PlanShot kicker="IoT 历史读数" title="按设备和加工时段筛选" focus={blend(1108,1422,window)}>
  <Bay box={left} title="工单筛选条件" detail={`${order.work_order_id}  ·  读 ERP 实际加工时段`} color={colors.blue} lit={1-.49*window}>
   <ValueCard x={341} y={388} w={482} label="设备号" value={order.device_id} tint={colors.blue} amount={device}/>
   <ValueCard x={341} y={505} w={482} label="开工计入，完工时刻不计入" value={clock} tint={colors.blue} amount={window}/>
  </Bay>
  <Bay box={span} title="传感器温度记录" detail="先匹配设备号，再筛读数时刻" color={colors.violet} lit={1}>
   <rect x="936" y="374" width="884" height="261" fill="#f7f5fb" stroke="#c1b5d7" strokeWidth="2"/>
   {[75,80,85,90,95,100].map(v=><g key={v}><path d={`M970 ${yAt(v)}H1817`} stroke="#dbd0ed"/><Label x={943} y={yAt(v)+5} size={16} weight={600} color="#6b6381">{v}</Label></g>)}
   <rect x={xAt(order.start_time)} y="377" width={end-xAt(order.start_time)} height="229" fill="#e3d6f8" opacity={window*.68}/>
   <polyline points={readingsLine} stroke="#9c8dba" strokeWidth="3" fill="none"/>
   <polyline points={includedLine} stroke={colors.violet} strokeWidth="4" fill="none" opacity={window}/>
   {data.temperature_readings.map(r=>{
    const same=r.device_id===order.device_id;const inTime=allowed.has(r.reading_time);
    const p=xAt(r.reading_time),q=yAt(r.temperature_c);
    const faded=same?(inTime?0:window):device;
    return <g key={`${r.device_id}-${r.reading_time}`} opacity={blend(1,.27,faded)}>
      <circle cx={p} cy={q} r="7" fill={same?colors.violet:colors.hot} stroke="#fff" strokeWidth="2"/>
      {!(same&&r.reading_time===peak.reading_time&&winner>.2)&&<text x={p} y={q-14} textAnchor="middle" fontWeight="800" fontSize="23" fill={same?colors.ink:colors.hot}>{same?`${r.temperature_c}°`:`M-18 · ${r.temperature_c}°`}</text>}
    </g>;
   })}
   {io.map(r=><text x={xAt(r.reading_time)} y="628" key={r.reading_time} textAnchor="middle" fontSize="20" fill="#516a81">{r.reading_time}</text>)}
   <g opacity={window}><path d={`M${xAt(order.start_time)} 377V609M${end} 377V609`} fill="none" stroke={colors.violet} strokeWidth="2" strokeDasharray="5 4"/><circle cx={end} cy="606" r="5" fill="white" stroke={colors.violet} strokeWidth="2"/></g>
   <g opacity={winner}><circle cx={x} cy={y} r="14" fill="none" stroke={colors.violet} strokeWidth="3"/><path d={`M${x} ${y-15}v-33h24`} stroke={colors.violet} strokeWidth="2" fill="none"/><rect x={x+23} y={y-68} width="112" height="41" rx="3" fill="#f1eafa" stroke="#bdacd9"/><Label x={x+38} y={y-39} size={32} color={colors.violet}>{celsius(peak.temperature_c)}</Label></g>
   <Label x={927} y={668} size={23} color={colors.violet}>{winner>.5?`${peak.reading_time} · ${celsius(peak.temperature_c)}，工单时段内最高读数`:window>.55?'3 条有效读数':device>.65?'已匹配 M-17':'两台设备的原始读数'}</Label>
  </Bay>
  <Flow points={[[861,526],[879,526],[879,488],[892,488]]} amount={device} color={colors.blue}/>
  <Port point={[892,488]} color={colors.violet} amount={device}/>
 </PlanShot>;
}

export function ExcelPlan(){
 const t=useSeconds(),select=progress(t,.37,1.11),extract=progress(t,1.35,2.47),normalize=progress(t,2.54,3.19),value=progress(t,3.45,4.72);
 const record=data.excel.rows[0];
 return <PlanShot kicker="Excel 工艺参数" title="提取工作表，再按设备取上限" focus={blend(573,1097,extract)}>
  <Bay box={left} title="工艺参数.xlsx" detail={`工作表  ${data.excel.worksheet}`} color={colors.teal} lit={1-.32*value}>
   <rect x="332" y="382" width="503" height="225" fill="#f9fbfa" stroke="#a5bdba" strokeWidth="2"/>
   <rect x="333" y="383" width="500" height="44" fill="#e4efed"/>
   <path d="M385 383V606M601 383V606M333 427H834M333 482H834M333 545H834" stroke="#c6d8d3" strokeWidth="2"/>
   <Label x={424} y={415} size={22} color={colors.teal}>A</Label><Label x={638} y={415} size={22} color={colors.teal}>B</Label>
   <Label x={402} y={465} size={24}>机台编号</Label><Label x={622} y={465} size={24}>温度上限（℃）</Label>
   {data.excel.rows.map((r,i)=><g key={r.machine_id}><Label x={347} y={522+i*62} size={22} color="#526b68">{i+2}</Label><Label x={404} y={522+i*62} size={29}>{r.machine_id}</Label><Label x={623} y={522+i*62} size={30}>{r.limit_c}</Label></g>)}
   <rect x="384" y="427" width="449" height="178" rx="1" fill="none" stroke={colors.teal} strokeWidth="4" opacity={select}/>
   <Label x={337} y={661} size={23} color={colors.teal}>选中设备编号与温度上限两列</Label>
  </Bay>
  <Bay box={mid} title="提取与匹配" detail="机台编号统一成设备号" color={colors.teal} lit={extract}>
   <Recess box={mid}/>
   <ValueCard x={925} y={389} w={392} label={normalize>.55?'设备号 · 已统一大写':'Excel 原始机台编号'} value={normalize>.55?order.device_id:record.machine_id} tint={colors.teal} amount={extract}/>
   <ValueCard x={925} y={505} w={392} label={`设备 ${order.device_id} 的温度上限`} value={celsius(result.limit_c)} tint={colors.teal} amount={value}/>
  </Bay>
  <Shuttle points={[[723,505],[844,484],[875,484],[907,484],[969,446]]} rail={[[855,484],[899,484]]} t={t} start={1.25} end={2.55} label="提取行" value="2 列" color={colors.teal} tone="teal"/>
  <Port point={[860,484]} color={colors.teal} amount={select}/><Port point={[896,484]} color={colors.teal} amount={extract}/>
 </PlanShot>;
}

export function VerdictPlan(){
 const t=useSeconds(),actual=progress(t,.46,1.42),limit=progress(t,1.58,2.57),compute=progress(t,2.88,3.67),nullResult=progress(t,4.15,5.08);
 return <PlanShot kicker="结果判定" title="最高读数减去设备上限" focus={blend(762,1425,compute)}>
  <Bay box={left} title="本次工单的两个输入" detail={order.work_order_id} color={colors.blue} lit={1-.42*compute}>
    <ValueCard x={344} y={389} w={482} label={`IoT · 加工时段最高读数 ${peak.reading_time}`} value={celsius(result.max_recorded_c)} tint={colors.violet} amount={actual}/>
    <ValueCard x={344} y={505} w={482} label={`Excel · ${order.device_id} 的适用上限`} value={celsius(result.limit_c)} tint={colors.teal} amount={limit}/>
  </Bay>
  <Bay box={span} title="输出工单记录" detail="每张工单保留一行" color={colors.hot} lit={compute*.72+.28}>
    <g opacity={compute}><rect x="920" y="382" width="930" height="111" rx="4" fill="#fff3e9" stroke="#e6b8a0" strokeWidth="2"/>
       <Label x={947} y={457} size={56} weight={800} color={colors.hot}>{`${celsius(result.max_recorded_c)}  −  ${celsius(result.limit_c)}  =  +${celsius(result.difference_c)}`}</Label><Label x={1669} y={457} size={33} color={colors.hot}>{result.status}</Label>
    </g>
    <rect x="920" y="510" width="930" height="129" fill="#f1f5fa" stroke="#c1d0df" strokeWidth="1.7"/>
    {['工单','设备','最高读数','上限','判定'].map((t,i)=><Label key={t} x={[933,1110,1283,1467,1647][i]} y={540} size={21} color="#50687d">{t}</Label>)}
    <g opacity={compute}>{[order.work_order_id,order.device_id,celsius(result.max_recorded_c),celsius(result.limit_c),result.status].map((v,i)=><Label key={i} x={[933,1110,1283,1467,1647][i]} y={583} size={29} color={i===4?colors.hot:colors.ink}>{v}</Label>)}</g>
    <g opacity={nullResult}>{[missing.work_order_id,missing.device_id,'无读数',celsius(missing.limit_c),missing.status].map((v,i)=><Label key={i} x={[933,1110,1283,1467,1647][i]} y={619} size={22} color="#596e80">{v}</Label>)}</g>
  </Bay>
  <Shuttle points={[[676,433],[846,433],[877,433],[915,434],[1099,419]]} rail={[[855,433],[901,433]]} t={t} start={.99} end={2.82} label="实测" value={celsius(result.max_recorded_c)} color={colors.violet} tone="violet"/>
  <Shuttle points={[[674,551],[841,551],[877,551],[905,551],[1133,446]]} rail={[[855,551],[901,551]]} t={t} start={1.89} end={3.01} label="上限" value={celsius(result.limit_c)} color={colors.teal} tone="teal"/>
 </PlanShot>;
}

export function TracePlan(){
 const t=useSeconds(),readings=progress(t,.54,2.69),rules=progress(t,3.72,5.89),tail=progress(t,6.03,6.8);
 const p1:Point[]=[[1443,459],[1380,459],[1329,459],[1329,499],[1269,499]];
 const p2:Point[]=[[1448,544],[1385,544],[1385,713],[573,713],[573,650],[573,553]];
 const focus=blend(blend(blend(1636,1111,readings),611,rules),995,tail);
 return <PlanShot kicker="节点预览 · 来源回查" title="沿两条支路查回原始记录" focus={focus}>
  <Bay box={right} title="工单记录" detail={`${order.work_order_id}  ·  ${order.device_id}`} color={colors.teal} lit={1-.35*readings}>
    <ValueCard x={1432} y={392} w={405} label="最高读数" value={celsius(result.max_recorded_c)} tint={colors.violet}/>
    <ValueCard x={1432} y={508} w={405} label="温度上限" value={celsius(result.limit_c)} tint={colors.teal}/>
  </Bay>
  <Bay box={mid} title="IoT 时间筛选后读数" detail="按工单号和时点定位" color={colors.violet} lit={readings}>
   <ValueCard x={922} y={410} w={391} label={`${peak.device_id}   /   ${peak.reading_time}`} value={celsius(peak.temperature_c)} detail="该加工时段中最高的一条" tint={colors.violet} amount={readings}/>
  </Bay>
  <Bay box={left} title="Excel 工艺参数" detail="设备号清洗后" color={colors.teal} lit={rules}>
   <ValueCard x={339} y={410} w={482} label={order.device_id} value={celsius(result.limit_c)} detail="对应设备的温度上限" tint={colors.teal} amount={rules}/>
  </Bay>
  <Shuttle points={p1} rail={[[1401,459],[1348,459]]} t={t} start={.67} end={2.45} label="回查" value={celsius(result.max_recorded_c)} color={colors.violet} tone="violet"/>
  <Shuttle points={p2} rail={[[1401,544],[1385,544],[1385,713],[573,713],[573,697]]} t={t} start={3.73} end={5.69} label="回查" value={celsius(result.limit_c)} color={colors.teal} tone="teal"/>
  <Port point={[1348,459]} color={colors.violet} amount={readings}/><Port point={[573,697]} color={colors.teal} amount={rules}/>
 </PlanShot>;
}
