import React, {useContext} from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {Backdrop,ClickCue,Hint,Level,PaperLook,Pointer,Sprite,Win,card,clamp,ease,green,ink,line,mint,mono,move,muted,place,warm,white} from './stage';

import {InkEdge,notebook,pencilWash} from './paper-ink';

const tNow=()=>useCurrentFrame()/24;
const tools=['查订单','客户详情','补发邮件','订单筛选','打开会话','读文件','搜记录','统计成本','查合同','清理输出','写摘要','导出'];
const button={background:'#327153',color:'white',borderRadius:10,padding:'13px 22px',fontWeight:630,fontSize:27,display:'inline-block'};

function Sidebar({active,rows}:{active:number,rows:string[]}){
 const paper=useContext(PaperLook);
 return <div style={{...place(0,0,294,774),borderRight:'1px solid '+line,background:paper?pencilWash('#efe4cc'):'#edf1e8',padding:'28px 23px'}}>
  {rows.map((v,i)=><div key={v} style={{background:i===active?'#d9eadc':'transparent',padding:'13px 15px',marginBottom:9,borderRadius:9,fontSize:25,fontWeight:i===active?680:490,color:i===active?ink:muted,whiteSpace:'nowrap'}}>{v}</div>)}
 </div>
}

export function ToolFlow(){
 const t=tNow();
 const search=ease(t,5.65,6.17);
 const collapse=ease(t,6.44,7.8);
 const reply=ease(t,8.35,9.22);
 const trim=ease(t,13.92,14.43);
 const lines=Math.min(12,Math.floor(reply*12));
 const [x,y]=move(t,[[0,474,330],[2,799,405],[3.02,1419,464],[4.25,1094,403],[5.75,1674,240],[6.50,1674,240],
 [7.87,635,374],[8.22,590,395],[12.85,1431,725],[13.92,1530,694]]);
 return <Backdrop chapter="Agent 调试" source="工具选择与输出控制 · 情境演示">
   <Win title="工具面板" aside="当前任务　查订单 SO-217">
     <Sidebar active={1} rows={['运行会话','工具','输出与上下文','历史任务']}/>
     <div style={{...place(294,0,1405,771),padding:'30px 42px',overflow:'hidden'}}>
       <div style={{height:72,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div style={{fontWeight:690,fontSize:43}}>查一笔订单</div>
        <div style={{...button,background:search>.4?'#327153':'#e5ece1',color:search>.4?'white':ink}}>按任务披露</div>
       </div>
       <div style={{height:1,background:line,marginBottom:19}}/>
       <div style={{...place(41,129,1315,414),opacity:1-.18*reply,transform:`translateY(${-reply*25}px)`,overflow:'hidden'}}>
        <div style={{fontSize:24,color:muted,marginBottom:20}}>{collapse>.75?'披露与当前任务有关的工具':'工具列表'}</div>
        {tools.map((tool,i)=>{
          const row=Math.floor(i/4),col=i%4;
          const leave=i===0?0:ease(t,6.4+i*.037,7.04+i*.038);
          const hover=t>2&&t<5.5&&Math.floor(t*2.6)%12===i;
          return <div key={tool} style={{...place(col*321+28*leave,57+row*85,303,67),...card(i===0&&collapse>.3?'#daebdc':hover?'#efe4ca':'#f8f9f5'),
            opacity:1-leave,padding:'14px 20px',fontSize:30,fontWeight:640,boxShadow:undefined}}>
              <span style={{marginRight:10,color:green,fontSize:23}}>{i===0&&collapse>.6?'✓':'⌘'}</span>{tool}
            </div>
        })}
       </div>
       <div style={{...place(42,reply>.1?303+(1-reply)*94:481,1317,388),opacity:reply,...card(),padding:'18px 23px',overflow:'hidden'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:29,fontWeight:660}}>
         <span>工具返回</span><span style={{fontSize:22,color:trim>.7?green:muted}}>{trim>.7?'只保留任务相关字段':'原始输出'}</span></div>
        <div style={{marginTop:14,display:'grid',gridTemplateColumns:'1fr 342px',gap:22}}>
         <div style={{fontFamily:mono,fontSize:23,color:ink,background:'#f1f4eb',padding:'13px 18px',lineHeight:1.33,borderRadius:9,
          height:263,overflow:'hidden'}}>
          {(trim>.62?['order_id: SO-217','status: 待确认交付','next_action: 核对交付记录']:
            ['order_id: SO-217','status: 待确认交付','activity: [','  customer profile …','  history entries …','  event metadata …','  attachments …','  duplicate payload …','  debug logs …','  order notes …','  repeated fields …','  … ]'].slice(0,lines)).map(s=><div key={s}>{s}</div>)}
         </div>
         <div style={{background:'#f6f7f0',padding:19,borderRadius:9}}>
          <div style={{fontSize:26,fontWeight:670,marginBottom:12}}>上下文</div>
          <Level fill={.16+reply*.79-trim*.67} tone={trim>.5?green:'#bd8a4e'}/>
          <div style={{fontSize:23,color:muted,marginTop:9}}>{trim>.7?'保留必要信息':'原始回包占满空间'}</div>
          <div style={{marginTop:17,...button,background:trim>.6?'#dae6da':'#327153',color:trim>.6?ink:'white',fontSize:22}}>限制返回字段</div>
         </div>
        </div>
       </div>
     </div>
   </Win>
   <Pointer x={x} y={y}/>{[5.75,8.22,13.92].map((at,i)=><ClickCue key={at} t={t} at={at} x={[1674,590,1530][i]} y={[240,395,694][i]}/>)}
   <Sprite x={149} y={768} t={t} intent={t<1.0?'arrive':trim>.5?'check':'watch'}/>
 </Backdrop>
}

export function Handoff(){
 const t=tNow();
 const sent=ease(t,4.20,4.67);
 const notification=ease(t,5.23,5.65);
 const accepted=ease(t,6.08,6.67);
 const typed=Array.from('请接手并核对订单 027。').slice(0,Math.round(ease(t,.52,2.54)*16)).join('');
 const [x,y]=move(t,[[0,720,461],[2.5,320,516],[3.44,242,590],[3.7,242,590]]);
 const [mailX,mailY]=move(t,[[3.45,263,582],[3.69,552,495],[4.04,954,365],[4.26,992,352]]);
 return <Backdrop chapter="Agent 协作" source="本机事件回放 · 界面还原">
  <Win title="任务交接记录" aside="任务 T027">
   <div style={{...place(0,0,843,767),padding:'42px 46px',background:'#fafaf4',borderRight:'1px solid '+line}}>
    <div style={{fontSize:24,color:muted}}>执行者 A</div>
    <div style={{fontSize:42,fontWeight:680,margin:'7px 0 29px'}}>写一封交接邮件</div>
    <div style={{...card(),padding:'20px 24px',fontSize:27}}>
      <div style={{fontWeight:670}}>T027 · Check order 027</div>
      <div style={{margin:'16px 0',borderBottom:'1px solid '+line,paddingBottom:18,color:muted}}>收件人　分析 Agent</div>
      <div style={{minHeight:98}}>{typed}{t<2.72&&<span style={{fontWeight:500,color:green,opacity:Math.floor(t*6)%2?.65:.15}}>▏</span>}</div>
      <div style={{...button,background:t>=3.44?'#dceade':'#327153',color:t>=3.44?ink:'white'}}>{t>=3.44?'已发送':'发送邮件'}</div>
    </div>
   </div>
   <div style={{...place(843,0,862,770),padding:'42px 40px',background:'#f3f6ec'}}>
    <div style={{fontSize:24,color:muted}}>执行者 B</div><div style={{fontSize:42,fontWeight:680,marginTop:7}}>接住同一个任务</div>
    <div style={{...place(41,137,762,115),...card(sent>.5?'#fdfdf8':'#f4f5ed'),padding:'16px 20px',opacity:.55+sent*.45,transform:`translateX(${(1-sent)*25}px)`}}>
     <div style={{fontSize:23,color:muted}}>邮箱</div><div style={{fontSize:28,fontWeight:650,marginTop:9}}>{sent>.5?'T027 · 已接收｜250':'等待下一封交接'}</div>
    </div>
    <div style={{...place(41,272,762,108),...card(notification>.5?'#e2efe1':'#f4f5ec'),padding:'17px 21px',opacity:.68+notification*.32}}>
      <div style={{fontFamily:mono,fontSize:24,color:green}}>Webhook</div>
      <div style={{marginTop:8,fontSize:26,fontWeight:650}}>{notification>.5?'T027 · 通知送达｜200':'等待收到邮件事件'}</div>
    </div>
    <div style={{...place(41,409,762,164),...card(accepted>.5?'#dfeddf':white),padding:'24px',opacity:.55+.45*accepted}}>
       <div style={{fontSize:26,color:muted}}>任务状态</div>
       <div style={{fontSize:40,fontWeight:680,marginTop:10}}>{accepted>.5?'✓ T027 邮件已读回':'等待读回邮件'}</div>
    </div>
   </div>
  </Win>
  <Sprite x={158} y={767} t={t} intent={sent>.96?'check':'watch'}/>
  {t<3.9&&<Pointer x={x} y={y}/>}
  <ClickCue t={t} at={3.44} x={242} y={590}/>
  {t>=3.45&&t<4.28&&<div style={{...place(mailX,mailY,102,49),...card('#e0eedf'),textAlign:'center',fontSize:23,fontWeight:650,paddingTop:8,transform:`rotate(${-7*(1-ease(t,3.45,4.2))}deg)`}}>✉ T027</div>}
 </Backdrop>
}

const runSteps = ['读取任务', '查订单', '重读会话', '重复查订单', '整理回包'];
const stepWidth = 170;
const stepStride = 206;

export function CompareRuns(){
 const t=tNow();
 const pressAt=4.38;
 const press=ease(t,pressAt-.08,pressAt+.03)*(1-ease(t,pressAt+.13,pressAt+.34));
 const run=ease(t,pressAt+.22,pressAt+.42);
 const receipt=ease(t,8.57,9.26);
 const approach=ease(t,2.93,4.35);
 const actorX=171+294*approach;
 const atContact=t>=4.31&&t<4.72;
 const resultLabel='交付记录 · SO-217';

 return <Backdrop chapter="实验 04 ／ 同一任务复跑" source="过程示意 · 本片未展示性能测量">
  <Win title="实测手记" aside="DeepSeek Harness · 本地调试">
   <div style={{...place(41,24,1621,107),padding:'5px 0',borderBottom:'1px solid '+line}}>
    <div style={{fontSize:24,color:muted}}>这次要查什么？</div>
    <div style={{fontSize:45,fontWeight:700,marginTop:5}}>找到 SO-217 的交付记录</div>
   </div>
   <div style={{...place(41,161,1619,151),padding:'13px 20px',borderRadius:14,background:'#f4efe3'}}>
    <div style={{fontSize:27,fontWeight:650,color:'#64513d'}}>原运行记录</div>
    <div style={{...place(20,99,1047,3),background:'#ded4be'}}/>
    {runSteps.map((step,i)=>{
      const focus=ease(t,1.75+i*.13,2.20+i*.13);
      const repeated=i===2||i===3;
      return <div key={step} style={{...place(20+i*stepStride,69,stepWidth,61),
        ...card(repeated&&focus>.6?'#f2dfbf':'#faf8f0'),boxShadow:'none',fontSize:27,fontWeight:630,
        padding:'13px 11px',whiteSpace:'nowrap',opacity:repeated?.73+.27*focus:1}}>{step}</div>;
    })}
    <div style={{...place(1114,67,461,65),...card('#f9f7ed'),boxShadow:'none',padding:'13px 17px',
      fontSize:28,fontWeight:670,whiteSpace:'nowrap'}}>✓ {resultLabel}</div>
   </div>
   <div style={{...place(421,334,303,63),...button,background:run>.6?'#dceade':'#315f47',
      color:run>.6?green:'white',transform:`translateY(${6*press}px)`,textAlign:'center',
      boxShadow:`0 ${Math.round(4*(1-press))}px 0 #20372b55`}}>
    {run>.6?'已发起复跑':'↻ 重新跑同一任务'}
   </div>
   <div style={{...place(41,440,1619,217),borderTop:'1px solid '+line,padding:'16px 20px',
     borderRadius:run>.4?14:0,background:run>.4?'#edf3e7':'transparent'}}>
    <div style={{fontSize:27,fontWeight:650,color:green}}>{receipt>.6?'复跑结果':'验证中的改法'}</div>
    <div style={{...place(21,96,1060,3),background:'#d4e0d2',opacity:run}}/>
    {runSteps.map((step,i)=>{
      const launch=ease(t,pressAt+.26+i*.17,pressAt+.72+i*.17);
      const removed=i===2||i===3;
      const release=removed?ease(t,i===2?5.66:6.41,i===2?6.22:6.96):0;
      const shift=i===4?2*stepStride*ease(t,7.04,7.64):0;
      return <div key={step} style={{...place(20+i*stepStride-shift,65+(1-launch)*13+release*71,stepWidth,61),
       ...card(removed?'#f2dfbf':'#dfebdb'),boxShadow:'none',fontSize:27,fontWeight:630,
       padding:'13px 11px',whiteSpace:'nowrap',opacity:launch*(removed?(1-release):1),
       transform:`rotate(${(i===2?-3:4)*release}deg)`}}>{step}</div>;
    })}
    <div style={{...place(22,154,1060,37),color:'#64513d',fontSize:27,opacity:ease(t,7.21,7.85)}}>
      跳过已读会话，直接复用前一次查单结果
    </div>
    <div style={{...place(1114+(1-receipt)*64,66,461,66),...card('#deeddd'),boxShadow:'none',
      padding:'13px 17px',fontSize:28,fontWeight:690,whiteSpace:'nowrap',opacity:receipt}}>
     ✓ {resultLabel}
    </div>
    <div style={{...place(1129,151),fontSize:27,color:green,fontWeight:650,opacity:receipt}}>结果和原记录一致</div>
   </div>
   <div style={{...place(1088,310,1,110),background:green,opacity:receipt*.62,transformOrigin:'top',
      transform:`scaleY(${receipt})`}}/>
  </Win>
  <Sprite x={actorX} y={456} t={t} scale={2.65} intent={atContact?'tap':t>3&&t<4.31?'walk':receipt>.75?'check':'watch'}/>
 </Backdrop>
}

export function Outro(){
 const t=tNow();
 const pull=ease(t,7.76,9.17);
 const recordClose=ease(t,5.2,7.8);
 const settle=ease(t,10.25,13.1);
 const [x,y]=move(t,[[0,670,284],[1.5,721,391],[2.4,712,431],[3.2,706,513],[4.22,704,592],[5.39,685,667]]);
 const review=[
  ['会话归档','保留近期记录，重开核验'],
  ['工具与回包','任务相关工具与字段'],
  ['Agent 交接','任务编号和接收回执'],
  ['轮次与成本','同任务对照'],
 ];
 return <Backdrop chapter="实测手记" source={pull<.7?'下次带原始操作一起看':undefined}>
  <div style={{...place(108,117,1704,827),transform:`translate(${-410*pull}px,${155*pull}px) scale(${1-.53*pull}) rotate(${-8*pull}deg)`,transformOrigin:'38% 40%',opacity:1-.92*pull}}>
   <Win title="刘大胆的实验记录" aside="每次都跑一遍" style={{left:0,top:0}}>
    <Sidebar active={0} rows={['实测手记','项目记录','持续调试']}/>
    <div style={{...place(294,0,1410,773),padding:'38px 39px'}}>
     <div style={{fontSize:46,fontWeight:680,margin:'10px 0 32px'}}>这几件事，正在一个个试</div>
     {review.map(([title,desc],i)=>{
      const p=ease(t,1.1+i*.83,1.54+i*.84);
      return <div key={title} style={{minHeight:92,borderBottom:'1px solid '+line,display:'grid',gridTemplateColumns:'39% 47% auto',alignItems:'center',fontSize:29,fontWeight:640,background:p>0&&p<1?'#eaf2e7':'transparent',padding:'0 17px',
         transform:`translate(${recordClose*112}px,${-recordClose*i*64}px) scale(${1-recordClose*.20})`,opacity:1-recordClose*(.33+i*.12)}}>
       <span>{title}</span><span style={{fontSize:26,fontWeight:500,color:muted}}>{desc}</span>
       <span style={{fontSize:23,color:green,opacity:.27+p*.73}}> {p>.7?'已记下':'待整理'}</span>
      </div>
     })}
    </div>
   </Win>
  </div>
  {t<6.2&&<Pointer x={x} y={y}/>}
  <div style={{...place(170,254,1540,484),display:'flex',flexDirection:'column',justifyContent:'center',alignItems:'center',opacity:pull,transform:`translateY(${35*(1-pull)}px)`}}>
   <div style={{fontSize:46,fontWeight:650,letterSpacing:5,color:green,marginTop:92}}>刘大胆 AI 实测</div>
   <div style={{fontSize:90,lineHeight:1.18,fontWeight:760,marginTop:16,letterSpacing:-3}}>把有意思的 AI 跑一遍</div>
   <div style={{fontSize:31,color:muted,marginTop:30,opacity:1-settle*.15}}>部署 · 实测 · 把踩过的坑讲清楚</div>
   <div style={{height:35,marginTop:26,fontSize:24,color:green,opacity:settle,transform:`translateY(${(1-settle)*15}px)`}}>关注刘大胆的实测手记</div>
  </div>
  <Sprite x={153+732*pull} y={773-466*pull} t={t} scale={3} intent={t<.8?'arrive':pull>.8?'check':'watch'}/>
 </Backdrop>
}

const notes=[
 ['会话归档','旧记录进归档，常用会话留在手边'],
 ['工具与回包','按任务给工具，按需留字段'],
 ['Agent 交接','邮件送达，再查接收回执'],
 ['轮次与成本','重复动作删掉，结果回读核对'],
];

export function PaperOutro(){
 const t=tNow();
 const open=ease(t,5.97,9.19);
 const stackIn=ease(t,5.7,7.29);
 const endTitle=ease(t,8.19,9.51);
 const pull=ease(t,7.07,8.59);
 const prep=ease(t,12.72,13.31);
 const stamp=ease(t,13.33,13.56)*(1-ease(t,13.69,14.47));
 const write=ease(t,13.54,15.41);
 const inkWipe=ease(t,13.57,15.43);
 const glance=ease(t,15.00,15.62);
 const mark=ease(t,14.68,15.48);
 const cueActive=t>=13.32&&t<14.52;
 const reach=ease(t,13.12,13.43)*(1-ease(t,14.46,15.16));
 const x=Math.round(126+139*pull+64*ease(t,10.39,11.38)+27*reach);
 const y=Math.round(718-56*pull+4*stamp-4*glance);
 return <Backdrop>
  <div style={{...place(110,64,1690,50),opacity:1-open,color:notebook.blue,fontSize:28,fontWeight:690}}>
   刘大胆 · 实测手记
  </div>
  {notes.map(([title,detail],i)=>{
   const at=.52+i*.9;
   const entry=ease(t,at,at+.61);
   const collected=ease(t,at+.54,at+1.06);
   return <div key={title} style={{...place(387+Math.round((1-entry)*200-174*stackIn),172+142*i-Math.round(stackIn*126*i),1120,104),
      opacity:entry*(1-open),background:pencilWash(notebook.body),
      boxShadow:'4px 6px 0 #735c3c25',borderRadius:10,
      transformOrigin:'0 50%',transform:`rotate(${(i%2===0?-1:1)*stackIn*3}deg)`,display:'flex',alignItems:'center',padding:'0 25px',gap:26}}>
      <InkEdge width={1120} height={104} seed={61+i} color={notebook.blue}/>
      <span style={{color:notebook.blue,fontWeight:670,fontSize:36}}>{title}</span>
      <span style={{color:notebook.muted,fontSize:29}}>{detail}</span>
      <span style={{marginLeft:'auto',opacity:collected,transform:`scale(${.78+.22*collected})`,color:'#3a695d',fontWeight:700,fontSize:32}}>✓</span>
   </div>;
  })}
  <div style={{...place(338+920*(1-pull),186+44*(1-open),1324,643),opacity:ease(t,6.94,7.33),
    transformOrigin:'82% 78%',transform:`rotate(${(1-open)*8}deg)`,background:pencilWash(notebook.body),
    boxShadow:'11px 16px 0 #866d4730,0 36px 68px -28px #534f426b',borderRadius:10}}>
   <InkEdge width={1324} height={643} seed={70} color={notebook.blue}/>
   <div style={{...place(86,73,1110,57),fontWeight:680,fontSize:38,color:notebook.blue,opacity:endTitle}}>
    刘大胆的实测手记
   </div>
   <div style={{...place(81,178,1152,116),fontWeight:750,fontSize:82,color:notebook.ink,letterSpacing:-3,
    opacity:endTitle,transform:`translateY(${17*(1-endTitle)}px)`}}>把有意思的 AI 跑一遍</div>
   <div style={{...place(88,328,1076,83),fontSize:36,color:notebook.muted,fontWeight:550,
    opacity:ease(t,9.78,10.68)}}>自己部署，动手实测，把卡住的地方讲清楚。</div>
   <div style={{...place(112+32*write,482,410,105),background:pencilWash('#f3ead8'),borderRadius:4,
    opacity:ease(t,11.14,11.88),transform:`translateY(${13*stamp-11*mark}px) rotate(${-1.4+1.4*stamp-1.8*mark}deg)`}}>
    <InkEdge width={410} height={105} seed={71} color={notebook.blue}/>
    <div style={{...place(20,12,378,83),fontSize:38,color:notebook.blue,fontWeight:680,
     padding:'12px 12px'}}>关注刘大胆</div>
    <div style={{...place(9,9,392,86),borderRadius:3,background:pencilWash(notebook.blue),
      clipPath:`inset(0 ${100*(1-inkWipe)}% 0 0)`,color:notebook.light,fontSize:38,fontWeight:680,
      boxSizing:'border-box',padding:'15px 23px',whiteSpace:'nowrap'}}>关注刘大胆</div>
    <div style={{...place(28,78,255*write,7),borderRadius:'47% 46% 34% 37%',
     background:pencilWash('#f7e7c3'),transform:'rotate(-.6deg)',transformOrigin:'0 50%'}}/>
    <div style={{...place(340,18,53,51),color:notebook.light,fontSize:41,fontWeight:600,
     opacity:mark,transform:`translateX(${(1-mark)*-18}px)`}}>↗</div>
   </div>
  </div>
  <div style={{...place(x,y,144,120),transform:`rotate(${-3*prep+4*stamp+2*glance}deg)`,transformOrigin:'55% 94%',zIndex:24}}>
   <Sprite x={0} y={0} t={t} scale={3} intent={cueActive?'tap':t>7.04&&t<8.42?'walk':glance>.55?'check':'watch'}/>
  </div>
 </Backdrop>;
}
