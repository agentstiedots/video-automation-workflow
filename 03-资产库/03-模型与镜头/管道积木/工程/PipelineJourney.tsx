import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Flow, Port, pathPoint} from './PipelinePlan';
import {blend, celsius, colors, data, order, peak, progress, result} from './shared';
import trackedTurn from './turn-tracking.json';

type Point = readonly [number, number];
type Reading = typeof data.temperature_readings[number];

const turnAt = 108;
const frontAt = turnAt + trackedTurn.matrices.length;
const fps = 24;
export const journeyFrames = 20 * fps;
const readings = data.temperature_readings;
const matched = readings.filter(r => r.device_id === order.device_id);
const inside = new Set(data.included_readings.map(r => r.reading_time));
const rule = data.excel.rows.find(row => row.machine_id.toUpperCase() === order.device_id)!;
const fill = {ink:'#172d40', muted:'#4e667b', stroke:'#9eb1c0', deck:'#f3f7fa', dark:'#253d53'};

const docks = [
  {name:'ERP 工单', color:colors.blue, y:291, start:11, plug:[470,608], sink:[561,488]},
  {name:'IoT 历史温度', color:colors.violet, y:492, start:38, plug:[681,672], sink:[830,510]},
  {name:'Excel 工艺参数', color:colors.teal, y:693, start:65, plug:[908,749], sink:[1063,597]},
] satisfies {name:string; color:string; y:number; start:number; plug:Point; sink:Point}[];

function Text({at, size=26, color=fill.ink, weight=700, align='start', children}:React.PropsWithChildren<{
  at:Point; size?:number; color?:string; weight?:number; align?:'start'|'middle'|'end';
}>) {
  return <text x={at[0]} y={at[1]} fill={color} fontSize={size} fontWeight={weight} textAnchor={align}>{children}</text>;
}

function Packet({at, tint, label, opacity=1, width=133}:{
  at:Point; tint:string; label:string; opacity?:number; width?:number;
}) {
  return <g transform={`translate(${at[0]} ${at[1]})`} opacity={opacity}>
    <rect x={-width/2+2} y="-14" width={width} height="38" fill="#172d4051"/>
    <rect x={-width/2} y="-18" width={width} height="36" fill="#f8fcff" stroke={tint} strokeWidth="2"/>
    <rect x={-width/2} y="-18" width="5" height="36" fill={tint}/>
    <Text at={[0,8]} size={24} align="middle" color={tint}>{label}</Text>
  </g>;
}

function EndPoint({point, color, amount}: {point:Point; color:string; amount:number}) {
  return <g transform={`translate(${point[0]} ${point[1]})`}>
    <path d="M-25 -9L14 -7L26 0L-13 0Z" fill="#dce8ee" stroke="#5d7387"/>
    <path d="M-25 -9L-13 0V19L-25 8Z" fill="#94a8b6" stroke="#5d7387"/>
    <path d="M-13 0H26V19H-13Z" fill="#748b9d" stroke="#5d7387"/>
    <path d="M-6 4H19V14H-6Z" fill="#20394f"/>
    <path d="M-3 7H16V11H-3Z" fill={color} opacity={blend(.31,1,amount)}/>
  </g>;
}

function Sources({frame}: {frame:number}) {
  const turning = Math.min(Math.max(frame-turnAt,0),trackedTurn.matrices.length-1);
  const moving = frame >= turnAt;
  const h = trackedTurn.matrices[turning];
  const map = ([x,y]:Point):Point => {
    const z=h[6]*x+h[7]*y+h[8];
    return [(h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z];
  };
  return <>
    <g opacity={1-progress(frame,turnAt-3,turnAt+13)}>
      {docks.map(({name,color,y,start},i)=>{
        const active=progress(frame,start,start+9);
        const arrived=progress(frame,start+25,start+27);
        return <g key={name} transform={`translate(73 ${y})`} opacity={blend(.73,1,active)}>
          {i===0&&<>
            <path d="M0 4H276L298 27V146H0Z" fill="#cad7df" stroke="#8197a8" strokeWidth="2"/>
            <path d="M12 -4H246L284 34V133H12Z" fill="#fcfaed" stroke="#aebdc2"/>
            <path d="M246 -4V34H284" fill="#e5ebe5" stroke="#aebdc2"/>
            <path d="M12 -4V133" stroke={color} strokeWidth="10"/>
            <path d="M1 30H28V55H1ZM1 86H28V111H1Z" fill="#a8b9c6" stroke="#687f91"/>
            <Text at={[41,31]} size={22} color={color}>{name}</Text>
            <Text at={[41,76]} size={42}>{order.work_order_id}</Text>
            <path d="M40 90H263" stroke="#aab9bd"/>
            <Text at={[41,119]} size={25} color={color}>{order.device_id}　{order.start_time}–{order.end_time}</Text>
          </>}
          {i===1&&<>
            <path d="M0 0H278L299 22V140H0Z" fill="#30435c" stroke="#172d40" strokeWidth="2"/>
            <rect x="9" y="9" width="267" height="121" fill="#15283d" stroke="#627694"/>
            <Text at={[22,37]} size={22} color="#e5dcfc">{name}</Text>
            <path d="M22 55H260M22 79H260M22 104H260M54 49V114M111 49V114M171 49V114M227 49V114" fill="none" stroke="#52657e" opacity=".58"/>
            <path d="M26 64L73 101L124 74L181 89L247 58" fill="none" stroke="#c9b2fc" strokeWidth="3"/>
            {([[26,64],[73,101],[124,74],[181,89],[247,58]] as Point[]).map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#ddcbff"/>)}
          </>}
          {i===2&&<>
            <rect width="296" height="150" fill="#f5faf7" stroke="#8ba79c" strokeWidth="2"/>
            <rect width="296" height="40" fill="#dcece4"/>
            <Text at={[16,28]} size={22} color={color}>{name}</Text>
            <path d="M0 61H296M0 94H296M0 128H296M28 40V128M166 40V128" fill="none" stroke="#9cb5ab"/>
            <Text at={[89,57]} size={15} color={fill.muted}>A</Text><Text at={[223,57]} size={15} color={fill.muted}>B</Text>
            <Text at={[10,86]} size={16} color={fill.muted}>1</Text><Text at={[10,117]} size={16} color={fill.muted}>2</Text>
            <Text at={[43,85]} size={20}>机台编号</Text><Text at={[177,85]} size={20}>温度上限</Text>
            <rect x="29" y="95" width="265" height="33" fill="#dff4e8" stroke={color} strokeWidth="2"/>
            <Text at={[43,120]} size={25} color={color}>{rule.machine_id}</Text><Text at={[177,120]} size={25} color={color}>{celsius(rule.limit_c)}</Text>
          </>}
          <circle cx="296" cy="97" r="8" fill={color} stroke="#fff" strokeWidth="2"/>
          {arrived>0&&<circle cx="296" cy="97" r="13" fill="none" stroke={color} strokeWidth="2" opacity={arrived*.58}/>}
        </g>;
      })}
    </g>
    {docks.map(({name,color,y,start,plug,sink},i)=>{
      const enter = progress(frame,start,start+24);
      const ack = progress(frame,start+19,start+24);
      const route:Point[] = [[369,y+97],[421+i*27,y+97],[plug[0]-62,plug[1]-12],[plug[0]+4,plug[1]+8]];
      const inner:Point[] = [[plug[0]+4,plug[1]+8],[plug[0]+26,plug[1]-24],[sink[0]-28,sink[1]+9],sink];
      const received=progress(frame,start+21,start+35);
      const packet=pathPoint(route,enter);
      const signal=pathPoint(inner.map(map),received);
      return <g key={name}>
        <g opacity={1-progress(frame,turnAt-3,turnAt+13)}>
          <Flow points={route} color={color} amount={enter}/>
          {frame>=start&&enter<.995&&<Packet at={packet} tint={color} label={[order.work_order_id,`${readings.length} 条读数`,rule.machine_id][i]} opacity={progress(frame,start,start+4)*(1-progress(frame,start+20,start+24))}/>}
        </g>
        <g opacity={1-progress(turning,27,55)}>
          <Flow points={inner.map(map)} color={color} amount={received}/>
          {received>0&&received<1&&<circle cx={signal[0]} cy={signal[1]} r="7" fill={color} stroke="#fff" strokeWidth="2"/>}
          <EndPoint point={map(plug)} color={color} amount={ack}/>
          <circle cx={map(sink)[0]} cy={map(sink)[1]} r={blend(4,8,received)} fill={color} stroke="#f8fcff" strokeWidth="2" opacity={received}/>
        </g>
      </g>;
    })}
    {moving&&<g opacity={progress(turning,16,45)*(1-progress(turning,49,60))}>
      <circle cx={map([855,502])[0]} cy={map([855,502])[1]} r="26" stroke={colors.violet} strokeWidth="3" fill="none"/>
    </g>}
  </>;
}

function Chamber({x,w,title,detail,lit,tint,children}:React.PropsWithChildren<{
  x:number; w:number; title:string; detail:string; lit:number; tint:string;
}>) {
  return <g opacity={blend(.68,1,lit)}>
    <rect x={x+4} y="292" width={w} height="389" fill="#233d533c"/>
    <rect x={x} y="280" width={w} height="386" fill="#e6eef4" stroke={fill.stroke} strokeWidth="2"/>
    <rect x={x+10} y="290" width={w-20} height="359" fill="#f8fbfe" stroke="#adc0ce"/>
    <path d={`M${x+12} 292H${x+w-12}`} stroke={tint} strokeWidth="5"/>
    <Text at={[x+29,345]} size={41}>{title}</Text>
    <Text at={[x+31,384]} size={25} color={fill.muted}>{detail}</Text>
    <rect x={x+22} y="403" width={w-44} height="191" fill={fill.dark} stroke="#7a94ac" strokeWidth="2"/>
    <path d={`M${x+25} 591H${x+w-25}V406`} stroke="#5d768a" strokeWidth="2" fill="none"/>
    {children}
  </g>;
}

const matchHome=(i:number):Point=>[222+(i%3)*247,453+Math.floor(i/3)*90];
const timeHome=(i:number):Point=>[1087+i*151,488];
const matchEntry:Point=[113,498], matchExit:Point=[860,498], timeEntry:Point=[997,498];
const chartBottom:Point=[1446,666], readPort:Point=[1189,795], rulePort:Point=[1434,795];
const measurePath:Point[]=[[timeHome(2)[0],timeHome(2)[1]-10],[timeHome(2)[0],580],[1446,580],chartBottom,[1446,733],[1189,733],readPort,[1189,900]];
const rulePath:Point[]=[[1628,726],[1628,750],[1434,750],rulePort,[1434,900]];
const orderDock:Point=[407,911], orderPort:Point=[558,911];
const orderPath:Point[]=[orderDock,[480,911],orderPort,[719,911]];

function ReadingTile({position, reading, caption, tint, opacity=1, width=196}:{
  position:Point; reading:Reading; caption:string; tint:string; opacity?:number; width?:number;
}) {
  return <g transform={`translate(${position[0]} ${position[1]})`} opacity={opacity}>
    <rect x={-width/2+3} y="-34" width={width} height="73" fill="#132638" opacity=".6"/>
    <rect x={-width/2} y="-38" width={width} height="73" fill="#f2f5fa" stroke={tint} strokeWidth="2"/>
    <rect x={-width/2} y="-38" width={width} height="5" fill={tint}/>
    <Text at={[0,-6]} size={23} align="middle" color={fill.muted}>{caption}</Text>
    <Text at={[0,25]} size={31} align="middle" color={tint}>{celsius(reading.temperature_c)}</Text>
  </g>;
}

function Workbench({frame}: {frame:number}) {
  const t=frame/fps;
  const reject=progress(t,9.55,10.29);
  const transfer=progress(t,10.34,11.74);
  const gate=progress(t,11.96,12.46);
  const spill=progress(t,12.73,13.48);
  const choose=progress(t,13.65,14.20);
  const normalize=progress(t,14.22,15.1);
  const row=progress(t,14.55,15.7);
  const measure=progress(t,15.8,17.1);
  const limit=progress(t,17.06,18.17);
  const final=progress(t,18.20,18.49);
  return <g opacity={progress(frame,frontAt-8,frontAt+8)}>
    <Chamber x={75} w={798} title="设备匹配仓" detail={`ERP 提供设备号　${order.device_id}`} lit={1-.59*transfer} tint={colors.blue}>
      {readings.map((reading,i)=>{
        const enter=progress(t,7.36+i*.115,8.20+i*.119);
        if(enter<=0) return null;
        const wrong=reading.device_id!==order.device_id;
        const leaving=progress(t,10.34+i*.12,11.02+i*.15);
        if(!wrong&&leaving>0) return null;
        const home=matchHome(i);
        const position=wrong&&reject>0 ? pathPoint([home,[home[0],598],[home[0]+25,626]],reject)
          : pathPoint([matchEntry,[155,498],home],enter);
        return <ReadingTile key={i} position={position} reading={reading} caption={reading.device_id}
          tint={wrong&&t>=9.4?colors.hot:colors.blue} opacity={progress(enter,0,.22)*(wrong?1-progress(reject,.64,1):1)}/>;
      })}
      {t>=8.96&&t<10.04&&<rect x={blend(99,811,progress(t,8.96,9.62))} y="407" width="9" height="183"
        fill="#b6e3ff" opacity={.63*(1-progress(t,9.62,10.04))}/>}
      <Port point={[matchHome(5)[0],594]} color={colors.hot} amount={progress(t,9.35,9.65)*(1-.53*transfer)}/>
      <Text at={[107,635]} size={28} color={colors.blue}>{reject>.7?'6 条输入 → 5 条通过':'按设备号取同一台设备的读数'}</Text>
      {reject>.28&&<Text at={[842,635]} size={23} color={colors.hot} align="end">M-18 从剔除口退出</Text>}
    </Chamber>
    <Chamber x={993} w={852} title="时间筛选仓" detail={`${order.start_time} 开工计入　/　${order.end_time} 完工时刻排除`} lit={.42+.58*transfer} tint={colors.violet}>
      {gate>0&&<g opacity={gate}>
        <rect x="1158" y="407" width="463" height="174" fill="#ad91ee" opacity=".27"/>
        <path d="M1158 420V569M1621 420V569" stroke="#dac5ff" strokeWidth="3"/>
        <path d="M1169 562H1609" stroke="#dac5ff" strokeWidth="2"/>
      </g>}
      {matched.map((reading,i)=>{
        const depart=progress(t,10.34+i*.12,11.02+i*.15);
        if(depart<=0) return null;
        const home=timeHome(i);
        const outside=!inside.has(reading.reading_time);
        const position:Point=depart<1?pathPoint([matchHome(i),[797,498],matchExit,timeEntry,[1020,498],home],depart)
          :[home[0],home[1]+(outside?spill*76:reading.reading_time===peak.reading_time?-choose*10:0)];
        if(outside&&spill>=1) return null;
        const selected=reading.reading_time===peak.reading_time&&choose>.2;
        return <ReadingTile key={reading.reading_time} width={depart<.54?153:130} position={position} reading={reading}
          caption={depart<.3?reading.device_id:reading.reading_time} tint={outside&&gate>.4?colors.hot:selected?'#563a97':'#7456ac'}
          opacity={(outside?1-progress(spill,.69,1):1)*(selected?1-.55*measure:1)}/>;
      })}
      {choose>0&&<Flow points={measurePath.slice(1,4)} color={colors.violet} amount={choose}/>}
      <Text at={[1025,635]} size={28} color={colors.violet}>{spill>.72?'5 条输入 → 3 条通过':'按工单起止时间筛选'}</Text>
      {choose>.08&&<Text at={[1817,635]} size={27} color={colors.violet} align="end">{peak.reading_time}　最高 {celsius(peak.temperature_c)}</Text>}
    </Chamber>
    <Flow points={[matchExit,[926,498],timeEntry]} color={colors.violet} amount={transfer}/>
    <Port point={matchEntry} color={colors.blue}/><Port point={matchExit} color={colors.violet}/><Port point={timeEntry} color={colors.violet}/>
    {t>=14.0&&<g opacity={progress(t,14,14.42)}>
      <rect x="75" y="829" width="333" height="142" fill="#f8f8ee" stroke="#9eacb3" strokeWidth="2"/>
      <rect x="75" y="829" width="7" height="142" fill={colors.blue}/>
      <Text at={[99,871]} size={24} color={colors.blue}>ERP 原工单</Text>
      <Text at={[99,926]} size={41}>{order.work_order_id}</Text>
      <rect x="1483" y="687" width="361" height="60" fill="#e6f3ec" stroke="#82ab9d" strokeWidth="2"/>
      <Text at={[1504,725]} size={24} color={colors.teal}>{normalize>.6?`${rule.machine_id} → ${order.device_id}　${celsius(rule.limit_c)}`:`Excel　${rule.machine_id}　${celsius(rule.limit_c)}`}</Text>
      <Flow points={orderPath.slice(0,-1)} color={colors.blue} amount={row}/>
      <Flow points={measurePath.slice(3,-1)} color={colors.violet} amount={measure}/>
      <Flow points={rulePath.slice(0,-1)} color={colors.teal} amount={limit}/>
      <rect x="556" y="795" width="1289" height="176" fill="#f9fcfe" stroke="#91a8bb" strokeWidth="2"/>
      <rect x="557" y="849" width="1287" height="120" fill={final>.16?'#eaf3ee':'#f1f6fa'}/>
      <rect x="1026" y="850" width="278" height="119" fill="#dacaf3" opacity={.44*progress(t,16.78,17.04)*(1-progress(t,17.3,18.1))}/>
      <rect x="1306" y="850" width="242" height="119" fill="#bfe4d4" opacity={.54*progress(t,17.92,18.11)*(1-progress(t,18.45,19.06))}/>
      <path d="M556 849H1845M847 849V970M1025 849V970M1305 849V970M1549 849V970" stroke="#adbecd"/>
      <Text at={[581,832]} size={25}>输出数据集  /  每张工单一行</Text>
      {([[709,'工单号'],[932,'设备'],[1189,'最高读数'],[1434,'温度上限'],[1694,'判定']] as [number,string][]).map(([x,label])=>
        <Text key={label} at={[x,884]} size={23} color={fill.muted} align="middle">{label}</Text>)}
      <Text at={[709,938]} size={41} align="middle">{row>.94?order.work_order_id:'—'}</Text>
      <Text at={[932,936]} size={34} align="middle">{row>.94?order.device_id:'—'}</Text>
      <Text at={[1189,938]} size={43} color={measure>.98?colors.violet:fill.muted} align="middle">{measure>.98?celsius(peak.temperature_c):'—'}</Text>
      <Text at={[1434,938]} size={43} color={limit>.98?colors.teal:fill.muted} align="middle">{limit>.98?celsius(rule.limit_c):'—'}</Text>
      <Text at={[1694,938]} size={34} color={final>.55?colors.hot:fill.muted} align="middle">{final>.55?`+${celsius(result.difference_c)}　${result.status}`:'—'}</Text>
      <Port point={orderPort} color={colors.blue}/><Port point={chartBottom} color={colors.violet}/>
      <Port point={readPort} color={colors.violet}/><Port point={rulePort} color={colors.teal}/>
      {row>0&&row<.94&&<Packet at={pathPoint(orderPath,row)} tint={colors.blue} label={order.work_order_id}/>}
      {measure>0&&measure<.98&&<Packet at={pathPoint(measurePath,measure)} tint={colors.violet} label={celsius(peak.temperature_c)} width={88}/>}
      {limit>0&&limit<.98&&<Packet at={pathPoint(rulePath,limit)} tint={colors.teal} label={celsius(rule.limit_c)} width={88}/>}
    </g>}
  </g>;
}

export function PipelineJourney() {
  const frame=useCurrentFrame();
  const stage=frame<turnAt?'三路数据从各自的端口进入':frame<frontAt-5?'沿加工层转到正视':frame<10.43*fps?'按 ERP 设备号匹配 IoT 读数':frame<14.13*fps?'只保留工单加工时段内的读数':'最高温度和规则上限写进同一行';
  const style={width:'100%',height:'100%',objectFit:'cover' as const};
  const front=progress(frame,frontAt-15,frontAt+7);
  return <AbsoluteFill style={{background:'#eaf0f4',overflow:'hidden'}}>
    {frame<turnAt?<Img src={staticFile('pipeline-workbench/locked-frame.png')} style={style}/>
      :frame<frontAt?<Sequence from={turnAt} durationInFrames={frontAt-turnAt} layout="none">
        <OffthreadVideo src={staticFile('pipeline-workbench/turn-front.mp4')} style={style} muted/>
      </Sequence>:<Img src={staticFile('pipeline-workbench/front-frame.png')} style={style}/>}
    <svg viewBox="0 0 1920 1080" width="1920" height="1080" style={{position:'absolute',inset:0}} fontFamily="PingFang SC, STHeiti, sans-serif">
      <defs>
        <linearGradient id="journey-veil"><stop stopColor="#ecf2f5" stopOpacity=".97"/><stop offset=".23" stopColor="#ecf2f5" stopOpacity=".81"/><stop offset=".49" stopColor="#eaf0f4" stopOpacity="0"/></linearGradient>
        <linearGradient id="journey-header" x2="0" y2="1"><stop stopColor="#eff5f8"/><stop offset=".67" stopColor="#eff5f8" stopOpacity=".88"/><stop offset="1" stopColor="#eff5f8" stopOpacity="0"/></linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="#e7eef2" opacity={front*.75}/>
      <rect width="1920" height="1080" fill="url(#journey-veil)" opacity={1-front}/>
      <rect width="1920" height="266" fill="url(#journey-header)" opacity={blend(.54,.98,front)}/>
      {frame<frontAt&&<Sources frame={frame}/>}
      {frame>=frontAt-8&&<Workbench frame={frame}/>}
      <Text at={[74,78]} size={24} color={colors.blue}>Foundry · 数据管道</Text>
      <Text at={[71,148]} size={62}>三路数据汇到同一张工单</Text>
      <Text at={[75,211]} size={32} color={fill.ink}>{stage}</Text>
      <Text at={[1846,1031]} size={21} color={fill.muted} align="end">工单教学示例 · 历史读数批处理</Text>
    </svg>
  </AbsoluteFill>;
}
