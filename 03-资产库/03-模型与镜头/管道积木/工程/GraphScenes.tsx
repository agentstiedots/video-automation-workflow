import React from 'react';
import {order,result,peak,data,colors,progress,reveal,useSeconds,Stage,Panel,PanelHead,Badge,celsius} from './shared';

function Wire({path,color,amount,width=3}:{path:string,color:string,amount:number,width?:number}) {
 return <><path d={path} fill="none" stroke="#cbd7e5" strokeWidth="2" strokeLinejoin="round"/><path d={path} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-amount}/></>;
}
function GraphNode({x,y,w=220,title,detail,color=colors.blue,amount=1}: {x:number,y:number,w?:number,title:string,detail:string,color?:string,amount?:number}) {
 return <div className="graph-node" style={{left:x,top:y,width:w,borderLeftColor:color,opacity:.25+.75*amount}}>
   <strong>{title}</strong><span>{detail}</span>
 </div>;
}
export function Pipeline({transparent=false}:{transparent?:boolean}) {
 const t=useSeconds();const erp=progress(t,.18,1.1),match=progress(t,1.08,1.8),filter=progress(t,1.82,2.66),max=progress(t,2.69,3.55),extract=progress(t,3.52,4.14),norm=progress(t,4.18,4.78),lookup=progress(t,4.81,5.39),compare=progress(t,5.44,6.14),output=progress(t,6.19,6.76);
 const nodes=[
  {x:40,y:39,title:'ERP 工单表',detail:order.work_order_id,color:colors.blue,amount:1},
  {x:40,y:220,title:'IoT 历史读数',detail:'设备 · 时刻 · 温度',color:colors.violet,amount:1},
  {x:40,y:401,title:'Excel 工作簿',detail:data.excel.worksheet,color:colors.teal,amount:1},
  {x:295,y:39,w:247,title:'确定加工范围',detail:`${order.device_id}  ${order.start_time}–${order.end_time}`,color:colors.blue,amount:erp},
  {x:295,y:220,w:247,title:'按设备号匹配',detail:order.device_id,color:colors.violet,amount:match},
  {x:575,y:220,w:245,title:'保留加工时段',detail:`${data.included_readings.length} 条读数`,color:colors.violet,amount:filter},
  {x:855,y:220,w:234,title:'取最高读数',detail:celsius(result.max_recorded_c),color:colors.violet,amount:max},
  {x:295,y:401,w:247,title:'提取工作表行',detail:'机台编号 · 上限',color:colors.teal,amount:extract},
  {x:575,y:401,w:245,title:'统一设备号',detail:`${data.normalized_limits[0].excel_source_id} → ${order.device_id}`,color:colors.teal,amount:norm},
  {x:855,y:401,w:234,title:'查设备上限',detail:celsius(result.limit_c),color:colors.teal,amount:lookup},
  {x:1122,y:220,w:235,title:'补回工单并比较',detail:`${celsius(result.max_recorded_c)} − ${celsius(result.limit_c)}`,color:colors.hot,amount:compare},
  {x:1390,y:220,w:298,title:'工单输出表',detail:`${result.status}  +${celsius(result.difference_c)}`,color:colors.hot,amount:output},
 ];
 return <Stage source="数据管道 · 教学画布" title="三条输入，汇成一张工单表" transparent={transparent}>
  <Panel style={{width:'100%',height:642}}><PanelHead label="工单温度核对" detail="同一张工单在各节点保留编号"/>
   <div style={{position:'absolute',left:0,right:0,top:83,height:559,background:'radial-gradient(circle,#d5e1ee 1.15px,transparent 1.2px) 0 0/25px 25px,#f7faff'}}>
    <svg style={{position:'absolute',inset:0}} width="1736" height="558" viewBox="0 0 1736 558">
       <Wire path="M260 90H295" color={colors.blue} amount={erp}/>
       <Wire path="M419 141v56h-139v54h15" color={colors.blue} amount={match}/>
       <Wire path="M542 88H1237V220" color={colors.blue} amount={compare}/>
       <Wire path="M260 271H295" color={colors.violet} amount={match}/>
       <Wire path="M542 271H575" color={colors.violet} amount={filter}/>
       <Wire path="M820 271H855" color={colors.violet} amount={max}/>
       <Wire path="M1089 271H1122" color={colors.violet} amount={compare}/>
       <Wire path="M260 452H295" color={colors.teal} amount={extract}/>
       <Wire path="M542 452H575" color={colors.teal} amount={norm}/>
       <Wire path="M820 452H855" color={colors.teal} amount={lookup}/>
       <Wire path="M1089 452h151V322" color={colors.teal} amount={compare}/>
       <Wire path="M1357 271H1390" color={colors.hot} amount={output}/>
    </svg>
    {nodes.map(n=><GraphNode key={n.title} {...n}/>)}
    <div style={{position:'absolute',left:1175,top:393,...reveal(output)}}><Badge tone="hot">{order.work_order_id}　每张工单一行</Badge></div>
   </div>
  </Panel>
 </Stage>;
}
export function Trace({transparent=false}:{transparent?:boolean}) {
 const t=useSeconds();const raw=progress(t,.66,2.63),rawRow=progress(t,2.25,3.15),limit=progress(t,3.6,5.53),limitRow=progress(t,5.14,6.07);
 return <Stage source="输出预览 · 回查输入" title="从结果回到两条证据" accent={colors.violet} transparent={transparent}>
  <Panel style={{width:'100%',height:645}}><PanelHead label="工单温度核对" detail="从结果沿管道回查"/>
   <div style={{position:'absolute',top:83,height:562,left:0,right:0,background:'#f6f9fd'}}>
    <div className="trace-output" style={{left:40,top:61,width:469}}><div className="label">输出工单</div><strong className="mono">{order.work_order_id}</strong>
      <div style={{borderColor:raw>.05?'#d3c7ed':undefined,background:raw>.05?'#f1edfb':undefined}}><span>最高读数</span><b className="violet-text">{celsius(result.max_recorded_c)}</b></div>
      <div style={{borderColor:limit>.05?'#bedece':undefined,background:limit>.05?'#eaf7f2':undefined}}><span>设备上限</span><b className="teal-text">{celsius(result.limit_c)}</b></div>
      <Badge tone="hot">{result.status}　+{celsius(result.difference_c)}</Badge>
    </div>
    <svg style={{position:'absolute',inset:0,pointerEvents:'none'}} width="1736" height="562" viewBox="0 0 1736 562">
     <Wire path="M509 231H572V142H652" color={colors.violet} amount={raw}/>
     <Wire path="M898 142H968" color={colors.violet} amount={progress(t,1.48,2.63)}/>
     <Wire path="M509 318H571V408H652" color={colors.teal} amount={limit}/>
     <Wire path="M898 408H968" color={colors.teal} amount={progress(t,4.35,5.53)}/>
    </svg>
    <GraphNode x={652} y={90} w={246} title="时间筛选节点" detail="按工单找读数" color={colors.violet} amount={raw}/>
    <GraphNode x={652} y={356} w={246} title="设备号清洗节点" detail="按设备找规则" color={colors.teal} amount={limit}/>
    <div className="trace-evidence" style={{left:968,top:55,right:39,...reveal(rawRow)}}><div className="label violet-text">IoT　时间筛选后读数</div>
       <div className="trace-grid table-head"><b>工单号</b><b>设备</b><b>读数时刻</b><b>温度</b></div>
       <div className="trace-grid highlight-violet"><strong>{order.work_order_id}</strong><span>{peak.device_id}</span><span>{peak.reading_time}</span><b>{celsius(peak.temperature_c)}</b></div>
    </div>
    <div className="trace-evidence" style={{left:968,top:322,right:39,...reveal(limitRow)}}><div className="label teal-text">Excel　统一设备号后</div>
       <div className="trace-grid limit-grid table-head"><b>设备号</b><b>工作表</b><b>温度上限</b></div>
       <div className="trace-grid limit-grid highlight-teal"><strong>{order.device_id}</strong><span>{data.excel.worksheet}</span><b>{celsius(result.limit_c)}</b></div>
    </div>
   </div>
  </Panel>
 </Stage>;
}
