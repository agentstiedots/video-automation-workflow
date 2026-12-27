import React from 'react';
import {AbsoluteFill, Freeze, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {Backdrop,ClickCue,Hint,Media,Pointer,Sprite,Win,card,clamp,ease,green,ink,line,mint,mono,move,muted,place,white} from './stage';

const tNow=()=>useCurrentFrame()/24;
const record=['海岬仪器','订单 SO-217','交付记录'];
const files=[
 {label:'Harness²',file:'harness.mp4',title:'查一笔工单',badge:'往期实测',first:0},
 {label:'OpenUI',file:'openui-ask.mp4',title:'问一次真实业务问题',badge:'本机对话实录 · 加速',first:5.00},
 {label:'Hallmark',file:'hallmark-detail.png',title:'检查生成界面的首屏',badge:'按 Hallmark 风格制作的样板',first:7.66},
 {label:'OpenMotion',file:'motion.mp4',title:'重放角色动作',badge:'往期制作片段',first:9.33},
 {label:'OpenUI',file:'openui-action.mp4',title:'确认审批后，读到回执',badge:'同一场对话实录 · 跳过等待',first:11.00},
];

export function Projects({harnessFrame}:{harnessFrame?:number}={}){
 const t=tNow();
 const selected=files.findLastIndex(x=>x.first<=t);
 const active=files[Math.max(0,selected)];
 const entry=ease(t,active.first,active.first+.32);
 const marker=move(t,[[0,318,304],[4.7,286,339],[5,314,367],[7.4,292,410],[7.67,314,430],[9.05,288,482],[9.33,314,493],[10.7,290,389],[11,314,367],[12.6,586,405]]);
 return <Backdrop chapter="把有意思的 AI 跑一遍" source="刘大胆的项目记录">
   <Win title="实测手记" aside="项目与原始记录">
     <div style={{...place(0,0,345,770),background:'#eff2e9',borderRight:'1px solid '+line,padding:'29px 21px'}}>
       <div style={{...place(39,40),fontSize:28,fontWeight:700}}>项目</div>
       {files.slice(0,4).map((x,i)=><div key={x.label} style={{...place(21,103+63*i,303,59),fontSize:29,fontWeight:620,borderRadius:10,padding:'11px 17px',background:active.label===x.label?'#dcebdc':'transparent',display:'flex',alignItems:'center',gap:14}}>
         <span style={{width:10,height:10,borderRadius:5,background:active.label===x.label?green:'#abbbaf'}}/>{x.label}</div>)}
       <div style={{position:'absolute',bottom:41,left:38,color:muted,fontSize:24}}>操作记录</div>
       <div style={{position:'absolute',bottom:70,left:38,right:36,height:1,background:line}}/>
     </div>
     <div style={{...place(372,18,1290,700),opacity:.91+.09*entry}}>
       <div style={{height:67,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 8px 0 4px'}}>
         <span style={{fontSize:36,fontWeight:680}}>{active.title}</span>
         <span style={{fontSize:23,color:muted}}>{active.badge}</span>
       </div>
       <div style={{position:'relative',width:1290,height:604,borderRadius:12,border:'1px solid '+line,overflow:'hidden',background:'#e6e8df'}}>
        {files.map(({first,file},i)=><Sequence key={i} from={Math.round(first*24)} durationInFrames={Math.round(((files[i+1]?.first??15.5)-first)*24)}>
          {i===2?<div style={{...place(0,0,1290,604),background:'#f4f2e7',overflow:'hidden'}}>
            <div style={{...place(57,93,384),fontSize:30,fontWeight:630,color:muted,opacity:ease(t,7.73,8.11)}}>客户详情首屏</div>
            <div style={{...place(54,156,400),fontSize:47,fontWeight:740,lineHeight:1.16,opacity:ease(t,7.84,8.24)}}>先看清客户<br/>再找到下一步</div>
            <div style={{...place(54,351,390),fontSize:25,color:muted,opacity:ease(t,8.30,8.78)}}>客户信息　→　关键操作</div>
            <div style={{...place(468+45*(1-entry),12,791,660),...card(),overflow:'hidden',opacity:entry}}>
              <Media name={file} video={false} style={{objectFit:'cover',objectPosition:'top',transform:`scale(${1+.16*ease(t,8.06,9.22)})`,transformOrigin:'0% 17%'}}/>
            </div>
          </div>:<Freeze frame={harnessFrame??0} active={i===0&&harnessFrame!==undefined}>
            <Media name={file} start={0} speed={i===1?2.52:i===4?1.35:1} video={file.endsWith('mp4')}
              style={i===0||i===3?{objectFit:'cover',height:645,width:'100%',objectPosition:'50% 40%',clipPath:'inset(0 0 39px 0)'}:
                {objectPosition:'center top',objectFit:'cover',transform:i===4?`scale(${1+.13*ease(t,12.6,14.04)})`:undefined,transformOrigin:'75% 56%'}}/>
          </Freeze>}
        </Sequence>)}
        <div style={{...place(0,600,1290,4),background:'#bed4c1'}}><div style={{height:4,width:`${ease(t,active.first,(files[selected+1]?.first??15.5))*100}%`,background:green}}/></div>
       </div>
     </div>
   </Win>
   <Sprite x={153} y={765} t={t} intent={t<1.1?'arrive':t>4.9&&t<5.2?'tap':'watch'}/>
   {t<11.7&&<Pointer x={marker[0]} y={marker[1]}/>}
   {[5,7.66,9.33,11].map((at,i)=><ClickCue key={i} x={314} y={[367,430,493,367][i]} t={t} at={at}/>)}
 </Backdrop>
}

export function Graph(){
 const t=tNow();
 const hit=ease(t,5.8,6.15);
 const linked=ease(t,8.0,9.5);
 const query=ease(t,10.10,10.7);
 const [x,y]=move(t,[[.8,260,378],[2.8,392,407],[4.2,382,446],[5.77,365,475],[8,647,497],[9.8,778,698],[10.56,850,762],[12.2,850,762]]);
 return <Backdrop chapter="组织本体" source="业务关系示意 · 示例数据">
   <Win title="业务对象" aside="客户 · 订单 · 交付记录">
     <div style={{...place(0,0,467,770),padding:'45px 37px',borderRight:'1px solid '+line,background:'#f2f5ec'}}>
       <div style={{fontSize:25,color:muted}}>原始记录</div>
       <div style={{fontSize:46,fontWeight:700,margin:'11px 0 42px'}}>海岬仪器</div>
       {record.map((x,i)=><div key={x} style={{position:'relative',height:86,marginBottom:12,borderRadius:12,background:i===1&&hit>.3?'#deeadc':'#fcfcf8',border:'1px solid '+line,padding:'21px 20px',fontSize:29,fontWeight:620,
         transform:`translateX(${(1-ease(t,.17+i*.13,.65+i*.13))*-42}px)`}}>{x}<span style={{float:'right',fontSize:22,color:muted}}>↗</span></div>)}
       <div style={{borderTop:'1px solid '+line,paddingTop:19,marginTop:37,color:muted,fontSize:24}}>记录来自不同表</div>
     </div>
     <div style={{...place(467,0,1236,770),padding:'39px 41px'}}>
       <div style={{fontSize:34,fontWeight:680}}>{query>.36?'沿关系查记录':'对象关系'}</div>
       <div style={{fontSize:25,color:muted,marginTop:8}}>从客户找到订单，再找到对应的交付记录</div>
       <svg width="1140" height="440" viewBox="0 0 1140 440" style={{...place(41,105)}}>
        <defs><marker id="graph-arrow" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7" fill={green}/></marker></defs>
        {[0,1,2].map(i=>{
          const step=ease(t,6.0+i*.65,6.9+i*.65);
          const cx=177+i*375,cy=210+(i%2)*48;
          const shown=ease(t,1.05+i*1.21,1.82+i*1.21);
          return <g key={i}>
            {i>0&&<path d={`M${cx-256} ${210+((i-1)%2)*48} C${cx-190} ${210+((i-1)%2)*48} ${cx-183} ${cy} ${cx-125} ${cy}`} fill="none" stroke={query>.65?'#409168':'#80a58e'} strokeWidth={query>.65?5:3} pathLength={1} strokeDasharray={1} strokeDashoffset={1-step} markerEnd={step>.98?'url(#graph-arrow)':undefined}/>}
            <g opacity={shown} transform={`translate(${-26*(1-shown)} 0)`}>
            <rect x={cx-119} y={cy-51} width="238" height="103" rx="17" fill={i===2&&query>.55?'#d4ead9':'#f2f5ec'} stroke="#9ab4a5" strokeWidth="2"/>
            <circle cx={cx-91} cy={cy-18} r="6" fill={step>.8?green:'#aab6a5'}/>
            <text x={cx-75} y={cy-10} fontSize="21" fill={muted}>{['客户','订单','交付'][i]}</text>
            <text x={cx-93} y={cy+28} fontSize="30" fontWeight="650" fill={ink}>{record[i]}</text>
            </g>
          </g>
        })}
       </svg>
       <div style={{...place(42,534,1147,136),...card(query>.8?'#e2f0e2':'#f7f8f1'),padding:'21px 26px',fontSize:29,fontWeight:650}}>
        <div style={{color:muted,fontSize:23,marginBottom:6}}>{query>.8?'已定位到原记录':linked>.8?'关系已连通':'查询路径'}</div>
        {query>.8?'海岬仪器 → SO-217 → 对应交付记录':<span>客户　→　订单　→　交付 <span style={{fontSize:25,color:green,marginLeft:22}}>查看记录 ↗</span></span>}
       </div>
     </div>
   </Win>
   {record.map((a,i)=>{
    const start=[1.35,3.45,5.68][i], end=[2.22,4.48,6.72][i];
    if(t<start||t>=end)return null;
    const p=ease(t,start,end);
    const target=[758,1129,1504][i];
    return <div key={a} style={{...place(272+(target-272)*p,376+i*101-39*Math.sin(p*Math.PI)+p*(i===1?72:i===2?-62:70),186,51),
     ...card('#daebdc'),fontSize:27,fontWeight:660,textAlign:'center',paddingTop:8,opacity:Math.min(1,p*18,(1-p)*10),zIndex:16}}>{a}</div>
   })}
   <Pointer x={x} y={y}/><ClickCue x={850} y={762} t={t} at={10.56}/>
   <Sprite x={151} y={776} t={t} intent={t<.9?'arrive':query>.6?'check':'watch'}/>
 </Backdrop>
}

export function Helix(){
 const t=tNow();
 const stage=t<2.3?0:t<4.9?1:t<7.2?2:3;
 const analyst=ease(t,7.17,7.70);
 return <Backdrop chapter="Helix Foundry" source="官方示例裁片">
   <Win title="Helix Foundry" aside={stage<3?'Explorer':'Analyst'}>
    <div style={{...place(0,0,1699,62),display:'flex',alignItems:'center',gap:16,padding:'0 28px',background:'#eff3e9',borderBottom:'1px solid '+line}}>
      {['接入数据','提取对象和关系','同步图数据库','查询分析'].map((v,i)=><React.Fragment key={v}>
      {i>0&&<div style={{color:'#7e9486',fontSize:26}}>→</div>}
      <div style={{borderRadius:8,padding:'6px 14px',fontSize:24,fontWeight:i===stage?680:520,color:i===stage?'#214e36':muted,background:i===stage?'#d3e8d8':'transparent'}}>{v}</div></React.Fragment>)}
    </div>
    <div style={{...place(0,62,1699,710),overflow:'hidden',background:'#f8f8f2'}}>
     <div style={{...place(0,0,1699,710),transform:`scale(${1+.49*ease(t,2.6,4.9)+.11*ease(t,4.9,6.4)})`,transformOrigin:'53% 52%',opacity:1-analyst}}>
      <Media name="explorer.png" video={false} style={{objectFit:'contain'}}/>
     </div>
     <div style={{...place(0,(1-analyst)*50,1699,710),opacity:analyst,transform:`scale(${1+.36*ease(t,8.3,10.25)})`,transformOrigin:'68% 50%'}}>
      <Media name="analyst.png" video={false} style={{objectFit:'contain'}}/>
     </div>
    </div>
   </Win>
   {stage===3&&<Hint x={1335} y={743} title="沿关系继续查" detail="从图库打开分析结果" w={345}/>}
 </Backdrop>
}
