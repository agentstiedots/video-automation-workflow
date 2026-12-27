import React from 'react';
import {order,result,missing,peak,data,colors,blend,progress,reveal,useSeconds,Stage,Panel,PanelHead,Badge,Pointer,celsius,ResultRow} from './shared';

function Scope({device=false,time=false}:{device?:boolean;time?:boolean}) {
 return <div style={{position:'absolute',right:34,top:115,width:519,padding:30,background:'#f5f8fd',border:'1px solid #cddbec',borderLeft:'4px solid #2457a4'}}>
    <div className="label">工单加工范围</div><div className="mono" style={{fontSize:54,margin:'20px 0 24px'}}>{order.work_order_id}</div>
    <div style={{display:'flex',gap:16,alignItems:'stretch'}}>
      <div style={{padding:'14px 17px',background:device?'#e4efff':'#fff',border:'1px solid #d1dceb',width:150}}><div className="label">设备</div><strong className="mono" style={{fontSize:34,lineHeight:1.7}}>{device?order.device_id:'—'}</strong></div>
      <div style={{padding:'14px 17px',background:time?'#e4efff':'#fff',border:'1px solid #d1dceb',flex:1}}><div className="label">实际加工时间</div><strong className="mono" style={{fontSize:34,lineHeight:1.7,whiteSpace:'nowrap'}}>{time?`${order.start_time}–${order.end_time}`:'—'}</strong></div>
    </div>
  </div>;
}
export function ERP({transparent=false}:{transparent?:boolean}) {
  const t=useSeconds();const selection=progress(t,.72,1.05);const detail=progress(t,1.04,1.83);const device=progress(t,2,2.75);const timing=progress(t,2.95,3.7);
  const columns='235px 205px 232px 230px';const row={display:'grid',gridTemplateColumns:columns,gap:16,alignItems:'center',padding:'0 25px'};
  return <Stage source="ERP 工单表" title="从工单取出设备和加工时间" transparent={transparent}>
    <Panel style={{width:'100%',height:612}}><PanelHead label="生产工单" detail="实际加工记录"/>
     <div style={{position:'absolute',top:115,left:34,width:1090,border:'1px solid #cfd9e7'}}>
      <div className="table-head" style={{...row,height:67,fontSize:25}}>{['工单号','设备号','实际开工','实际完工'].map(x=><span key={x}>{x}</span>)}</div>
      {data.work_orders.map((item,i)=><div key={item.work_order_id} style={{...row,height:107,fontSize:37,borderTop:'1px solid #d5dfea',background:i===0&&selection>.01?'#eaf2ff':'white',boxShadow:i===0?`inset ${selection*6}px 0 #2457a4`:'none',color:i===1&&selection>.5?'#65768a':colors.ink}}>
        <b className="mono">{item.work_order_id}</b><span className="mono" style={{color:i===0&&device>.45?colors.blue:undefined}}>{item.device_id}</span><span>{item.start_time}</span><span>{item.end_time}</span>
      </div>)}
     </div>
     <svg style={{position:'absolute',left:1124,top:215}} width="62" height="70" viewBox="0 0 62 70"><path d="M0 18H38V48H61" fill="none" stroke={colors.blue} strokeWidth="3" strokeDasharray="115" strokeDashoffset={115*(1-detail)}/></svg>
     <div style={reveal(detail,18)}><Scope device={device>.4} time={timing>.4}/></div>
     <div style={{position:'absolute',left:1184,right:39,bottom:24,...reveal(timing)}}><Badge>后续筛选使用实际加工时间</Badge></div>
     <Pointer x={blend(755,276,progress(t,.1,.78))} y={blend(395,207,progress(t,.1,.78))} opacity={1-progress(t,1.13,1.55)} click={selection<1?selection:0}/>
    </Panel>
  </Stage>;
}

const sensorRows=data.temperature_readings;
const minutes=(clock:string)=>Number(clock.slice(0,2))*60+Number(clock.slice(3));
const xTick=(clock:string)=>105+(minutes(clock)-minutes('09:17'))/18*1010;
const yTick=(temp:number)=>372-(temp-75)/25*304;
const deviceSeries=sensorRows.filter(r=>r.device_id===order.device_id);
const eligible=new Set(data.included_readings.map(r=>r.reading_time));
export function IoT({transparent=false}:{transparent?:boolean}) {
 const t=useSeconds();const device=progress(t,.55,1.55),window=progress(t,1.8,3.22),peakIn=progress(t,4.35,5.4);
 const from=xTick(order.start_time),end=xTick(order.end_time),endNow=blend(from,end,window);
 const xPeak=xTick(peak.reading_time),yPeak=yTick(peak.temperature_c);
 return <Stage source="IoT 历史读数" title="按设备和加工时段筛选" accent={colors.violet} transparent={transparent}>
   <Panel style={{width:1222,height:604}}><PanelHead label="温度读数" detail={device>.6?`已匹配设备 ${order.device_id}　 /　 摄氏度` : `两台设备　 /　 摄氏度`}/>
    <svg width="1170" height="455" viewBox="0 0 1170 455" style={{position:'absolute',left:22,top:92,fontFamily:'STHeiti, sans-serif',overflow:'visible'}}>
      {[75,80,85,90,95,100].map(value=><g key={value}><path d={`M78 ${yTick(value)}H1130`} stroke="#dbe4ef" strokeWidth="1"/><text x="67" y={yTick(value)+8} textAnchor="end" fontSize="22" fill="#5a6d82">{value}</text></g>)}
      <rect x={from} y="49" width={Math.max(0,endNow-from)} height="323" fill="#e8e0f7" opacity={window*.85}/>
      <path d={`M ${deviceSeries.map(r=>`${xTick(r.reading_time)} ${yTick(r.temperature_c)}`).join(' L ')}`} fill="none" stroke="#9b8bbf" strokeWidth="3" opacity={1-window*.48}/>
      <path d={`M ${deviceSeries.filter(r=>eligible.has(r.reading_time)).map(r=>`${xTick(r.reading_time)} ${yTick(r.temperature_c)}`).join(' L ')}`} fill="none" stroke={colors.violet} strokeWidth="4" opacity={window}/>
      {sensorRows.map(r=>{const same=r.device_id===order.device_id;const kept=same&&eligible.has(r.reading_time);const fade=same?(kept?0:window):device;return <g key={`${r.device_id}-${r.reading_time}`} opacity={blend(1,.38,fade)}><circle cx={xTick(r.reading_time)} cy={yTick(r.temperature_c)} r="8" fill={same?colors.violet:'#9d614b'} stroke="white" strokeWidth="2"/><text x={xTick(r.reading_time)} y={yTick(r.temperature_c)-16} textAnchor="middle" fontSize="27" fill={same?colors.ink:'#8c4c33'}>{!same?`${r.device_id} · ${r.temperature_c}°`:r.reading_time===peak.reading_time&&peakIn>.05?'':`${r.temperature_c}°`}</text></g>;})}
      {window>0&&<g opacity={window}><path d={`M${from} 48V379 M${endNow} 48V379`} stroke={colors.violet} strokeDasharray="5 5" strokeWidth="2"/><text x={from} y="32" textAnchor="middle" fontSize="24" fill={colors.violet}>{order.start_time} 开工</text><text x={endNow} y="32" textAnchor="middle" fontSize="24" fill={colors.violet}>{order.end_time} 完工</text><circle cx={from} cy="372" r="5" fill={colors.violet}/><circle cx={endNow} cy="372" r="5" fill="white" stroke={colors.violet} strokeWidth="2"/></g>}
      {peakIn>0&&<g opacity={peakIn}><circle cx={xPeak} cy={yPeak} r={blend(9,17,peakIn)} fill="none" stroke={colors.violet} strokeWidth="3"/><path d={`M${xPeak} ${yPeak-19}V${yPeak-63}h22`} fill="none" stroke={colors.violet} strokeWidth="2"/><rect x={xPeak+23} y={yPeak-91} width="133" height="49" fill="#f2eefb" stroke="#beaddf"/><text x={xPeak+41} y={yPeak-58} fontSize="32" fontWeight="bold" fill={colors.violet}>{celsius(peak.temperature_c)}</text></g>}
      {deviceSeries.map(r=><text key={r.reading_time} x={xTick(r.reading_time)} y="414" textAnchor="middle" fontSize="22" fill="#586b82">{r.reading_time}</text>)}
    </svg>
    <div className="details" style={{position:'absolute',bottom:0,left:0,right:0}}>每个点是一条实际读数　·　开工时刻计入，完工时刻不计入</div>
   </Panel>
   <Panel style={{position:'absolute',left:1252,right:0,top:0,height:604}}><PanelHead label={order.work_order_id}/>
    <div style={{padding:30,display:'grid',gap:22}}>
      <div style={reveal(device)}><Badge tone="violet">设备匹配　{order.device_id}</Badge></div>
      <div style={reveal(window)}><Badge tone="violet">{order.start_time}–{order.end_time}</Badge><div className="label" style={{marginTop:14}}>时段内 {data.included_readings.length} 条读数</div></div>
      <div className="metric" style={{marginTop:28,borderTop:'1px solid #ddd5ef',paddingTop:26,...reveal(peakIn)}}><div className="label">最高一条读数</div><strong className="violet-text">{celsius(result.max_recorded_c)}</strong><div className="label">测量时间 {peak.reading_time}</div></div>
    </div>
   </Panel>
 </Stage>;
}

export function Excel({transparent=false}:{transparent?:boolean}) {
 const t=useSeconds(),r=data.excel.rows[0];const choose=progress(t,.62,1.28),extract=progress(t,1.37,2.6),normalize=progress(t,2.82,3.66),limit=progress(t,3.85,4.92);
 const names=['', 'A', 'B', 'C'];
 const rows=[['1',...data.excel.headers,''],...data.excel.rows.map((v,i)=>[`${2+i}`,v.machine_id,v.limit_c,'']),['4','','',''],['5','','','']];
 return <Stage source="Excel 工艺参数" title="提取工作表，再按设备取上限" accent={colors.teal} transparent={transparent}>
  <Panel style={{width:940,height:598}}><PanelHead label="工艺参数.xlsx" detail="工作簿教学示例"/>
   <div className="sheet" style={{position:'absolute',top:114,left:31,right:31}}>
    <div className="sheet-row letters">{names.map((name,i)=><span key={i}>{name}</span>)}</div>
    {rows.map((values,row)=><div className={`sheet-row ${row===0?'sheet-labels':''}`} key={row}>{values.map((v,i)=><span key={i} style={{background:choose>.04&&row<3&&i>0&&i<3?'#eaf5f1':undefined}}>{v}</span>)}</div>)}
    <div style={{position:'absolute',left:66,top:49,width:670,height:196,border:'3px solid #198275',opacity:choose,pointerEvents:'none'}}/>
   </div>
   <div style={{position:'absolute',left:32,bottom:38}}><Badge tone="teal">{data.excel.worksheet}</Badge></div>
   <Pointer x={blend(824,355,progress(t,.08,.78))} y={blend(403,206,progress(t,.08,.78))} opacity={1-progress(t,1.02,1.43)} click={choose<1?choose:0}/>
  </Panel>
  <svg style={{position:'absolute',left:940,top:262}} width="76" height="60"><path d="M0 29H70l-11 -9m11 9l-11 9" fill="none" stroke={colors.teal} strokeWidth="3" strokeDasharray="105" strokeDashoffset={105*(1-extract)}/></svg>
  <Panel style={{position:'absolute',left:1015,right:0,top:0,height:598}}><PanelHead label="提取规则行" detail={normalize>.7?'设备号已统一':'来自工艺参数'}/>
   <div style={{padding:'32px',...reveal(extract,18)}}>
    <div className="label">匹配当前工单的设备</div><div className="mono" style={{fontSize:45,margin:'20px 0 33px'}}>{order.device_id}</div>
    <div className="excel-result"><div><div className="label">{normalize>.5?'设备号':'机台编号'}</div><b className="mono" style={{color:colors.teal}}>{normalize>.5?order.device_id:r.machine_id}</b></div><div><div className="label">温度上限</div><b style={{color:colors.teal,opacity:blend(.38,1,limit)}}>{celsius(r.limit_c)}</b></div></div>
    <div style={{marginTop:32,...reveal(limit)}}><Badge tone="teal">按 {order.device_id} 关联到 {order.work_order_id}</Badge></div>
   </div>
  </Panel>
 </Stage>;
}
export function Verdict({transparent=false}:{transparent?:boolean}) {
 const t=useSeconds(),observed=progress(t,.26,1.3),allowed=progress(t,1.4,2.42),verdict=progress(t,2.7,3.65),unknown=progress(t,4.08,4.9);
 return <Stage source="输出判定" title="最高读数与设备上限做比较" accent={colors.hot} transparent={transparent}>
  <div className="verdict-metrics">
   <Panel className="number-panel" style={{borderTop:`4px solid ${colors.violet}`}}><div className="label">IoT　时段内最高读数</div><strong className="violet-text" style={reveal(observed,21)}>{celsius(result.max_recorded_c)}</strong><div className="label" style={{opacity:observed}}>{order.device_id}　{peak.reading_time}</div></Panel>
   <div className="operator" style={{opacity:allowed}}>−</div>
   <Panel className="number-panel" style={{borderTop:`4px solid ${colors.teal}`}}><div className="label">Excel　适用温度上限</div><strong className="teal-text" style={reveal(allowed,21)}>{celsius(result.limit_c)}</strong><div className="label" style={{opacity:allowed}}>{order.device_id}　工艺参数</div></Panel>
   <div className="operator" style={{opacity:verdict}}>=</div>
   <Panel className="number-panel" style={{borderTop:`4px solid ${colors.hot}`,background:verdict>.1?'#fff9f4':'#fff'}}><div className="label">温差</div><strong className="hot-text" style={reveal(verdict,21)}>+{celsius(result.difference_c)}</strong><div style={{opacity:verdict}}><Badge tone="hot">{result.status}</Badge></div></Panel>
  </div>
  <Panel style={{position:'absolute',top:297,left:0,right:0,height:328}}><PanelHead label="工单结果预览" detail="每张工单一行"/>
   <div className="result-grid table-head"><b>工单号</b><b>设备</b><b>最高读数</b><b>温度上限</b><b>判定</b></div>
   <ResultRow measured={observed>.6} rule={allowed>.6} verdict={verdict>.6}/>
   <div className="result-grid" style={{minHeight:51,fontSize:23,...reveal(unknown,12)}}><strong>{missing.work_order_id}</strong><span>{missing.device_id}</span><span>无有效读数</span><span>{celsius(missing.limit_c)}</span><span>{missing.status}</span></div>
  </Panel>
 </Stage>;
}
