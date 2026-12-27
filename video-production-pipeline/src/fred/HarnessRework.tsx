import React, { type CSSProperties, type ReactNode } from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig } from 'remotion';
import { font, fred, openingInk as ink, paperBenchInk as bench, sp, type } from '../kit';
import { arrive, progress, travel } from './choreography';
import scoreData from './harness-rework-scores.json';

const full = 'episodes/harness2/fred-full/';
const assets = 'episodes/harness2/rework/';
const handoff = 'episodes/harness2/handoff/';
const place = (x: number, y: number, w: number): CSSProperties => ({
  position:'absolute', left:x+'%', top:y+'%', width:w+'%',
});
const fontBase: CSSProperties = { fontFamily: font.sans, fontWeight: 400, color: bench.recess };
const paperSurface = `linear-gradient(140deg,${ink.paper},${fred.canvas} 56%,${bench.paperEdge})`;
const edge = `1px solid ${bench.rule}80`;
const heading: CSSProperties = {fontSize:type.m, lineHeight:1.12};
const small: CSSProperties = {fontSize:type.small, color:ink.muted};
const rowText: CSSProperties = {fontSize:type.s, fontVariantNumeric:'tabular-nums'};
const cue = (t: number, at: number, span=.34) => arrive(progress(t, at, span));
const mix = (a:number,b:number,p:number) => a+(b-a)*p;

const Media: React.FC<{file:string; from?:number; style?:CSSProperties}> = ({file,from=0,style}) => {
  const {fps}=useVideoConfig();
  const shape:CSSProperties={width:'100%',display:'block',...style};
  return file.endsWith('.mp4')
    ? <OffthreadVideo muted src={staticFile(file)} trimBefore={Math.round(from*fps)} style={shape}/>
    : <Img src={staticFile(file)} style={shape}/>;
};

const Desk: React.FC<{tone?:'forest'|'blue'|'light';children:ReactNode}> = ({tone='forest',children}) => {
  const ground=tone==='blue'?ink.blueDeep:tone==='light'?bench.bluePaper:bench.archiveEdge;
  return <AbsoluteFill style={{...fontBase,overflow:'hidden', background:ground}}>
    <Media file={assets+'paper-grain.png'} style={{position:'absolute',inset:0,height:'100%',objectFit:'cover',
      opacity:tone==='light'?.22:.39,mixBlendMode:'multiply'}}/>
    <AbsoluteFill style={{background:`radial-gradient(ellipse at 26% 14%, ${fred.canvas}29, transparent 62%),linear-gradient(148deg,transparent 56%,${bench.ground}7a)`}}/>
    {children}
  </AbsoluteFill>;
};

const Paper: React.FC<{x:number;y:number;w:number;h:number;children:ReactNode;style?:CSSProperties}> =
({x,y,w,h,children,style}) => <section style={{
  ...place(x,y,w),height:h+'%',background:paperSurface,boxShadow:ink.shadow,border:`1px solid ${fred.canvas}`,
  borderRadius:sp(.55),padding:sp(4),boxSizing:'border-box',...style,
}}>{children}</section>;

const Strip: React.FC<{x:number;y:number;w:number;children:ReactNode;style?:CSSProperties}> =
({x,y,w,children,style}) => <div style={{
  ...place(x,y,w),background:ink.yellow,padding:`${sp(1.7)}px ${sp(2.3)}px`,fontSize:type.body,
  clipPath:'polygon(0 0, 95% 0, 100% 18%, 100% 100%, 0 100%)',borderBottom:`4px solid ${bench.paperEdge}`,
  boxSizing:'border-box',...style,
}}>{children}</div>;

const Evidence: React.FC<{file:string;from?:number;children?:ReactNode;style?:CSSProperties}> =
({file,from,children,style}) => <div style={{...style, background:fred.canvas,boxShadow:ink.shadow,overflow:'hidden'}}>
  <Media file={file} from={from}/>{children}
</div>;

const Adoption: React.FC<{t:number}> = ({t}) => {
  const adopted=cue(t,.33,.41);
  return <AbsoluteFill style={{...fontBase,background:bench.archiveEdge}}>
    <Media file={assets+'ledger-adoption.png'} style={{position:'absolute',top:0,left:0}}/>
    <div style={{...place(66,67,22),textAlign:'center',background:ink.paper,color:ink.blueDeep,
      border:`2px solid ${ink.blueDeep}`,fontSize:type.s,padding:sp(1.25),
      transform:`rotate(4deg) scale(${mix(1.18,1,adopted)})`,opacity:adopted}}>✓ 采用试改版</div>
  </AbsoluteFill>;
};

const Handoff: React.FC<{t:number;shot:number}> = ({t,shot}) => {
  const sent=travel(progress(t,35.94,1.23));
  const archived=cue(t,30.36,.62);
  const next=cue(t,32.13,.5);
  return <Desk>
    <Paper x={8} y={13} w={84} h={65}>
      <div style={{...small,textAlign:'right'}}>官方账本示例 · 本机实录</div>
      <div style={{...place(5,9,77),...heading}}>{shot===12?'EXPERIENCE.md':'第二份账'}</div>
      <div style={{...place(5,20,89),borderTop:edge}}/>
      {shot===12 && <Evidence file={full+'native-experience.mp4'} from={.55}
        style={{...place(5,29,89),transform:'rotate(-.5deg)'}}/>}
      {shot===13 && <Evidence file={full+'ledger2-total.mp4'} from={1.21}
        style={{...place(5,27,52),opacity:next}}/>}
      {shot===13 && <div style={{...place(60,27,32),...rowText,borderLeft:edge,paddingLeft:sp(3)}}>
        原脚本先执行<div style={{...small,marginTop:sp(2)}}>经验留给下一步编辑</div>
      </div>}
      {shot===14 && <>
        <div style={{...place(5,28,88),...small}}>第一题 · 归档原句</div>
        <Evidence file={handoff+'archived.png'} style={place(5,35,89)}/>
        <div style={{...place(5,60,88),...small}}>第二题 · 编辑输入</div>
        <Evidence file={full+'native-copied-line.mp4'} from={.4} style={place(5,67,89)}/>
      </>}
    </Paper>
    <Strip x={shot===14?mix(55,57,sent):55} y={shot===14?mix(68,73,sent):68} w={35}
      style={{opacity:shot===12?archived:1}}>正数和负数都计入合计</Strip>
  </Desk>;
};

const CodeCheck: React.FC<{t:number;verify:boolean}> = ({t,verify}) =>
  <Desk tone="light"><Paper x={8} y={13} w={84} h={68}>
    <div style={small}>{verify?'本机实录 · cmp':'官方 Demo · harness2/demo.py'}</div>
    <div style={{...heading,marginTop:sp(2)}}>{verify?'归档原句与编辑输入':'程序预设的两步'}</div>
    <div style={{marginTop:sp(3),borderTop:edge}}/>
    {verify ? <Evidence file={full+'native-verify.mp4'} from={.43} style={place(5,41,90)}/> :
      [['放回负数','replace(" if amount > 0", "")'],['按原账取结果','if f"Total: {expected:.2f}" in path.read_text()']].map(([name,line],i)=>
        <div key={name} style={{...place(5,34+25*i,89),opacity:i?cue(t,40.42):.99}}>
          <div style={{...rowText,color:ink.blue}}>{name}</div>
          <div style={{...small,marginTop:sp(1),borderBottom:edge,paddingBottom:sp(1.2)}}>{line}</div>
        </div>)}
    {verify && <div style={{...place(5,79,88),...rowText,color:ink.blue,opacity:cue(t,43.3)}}>✓ 两处文字一致</div>}
  </Paper></Desk>;

const NativeRun: React.FC<{t:number}> = ({t}) =>
  <Desk tone="blue">
    <div style={{...place(9,12,83),...small,color:bench.caption}}>真实运行 · 官方账本示例</div>
    <Evidence file={full+'native-run.mp4'} from={.05} style={{
      ...place(mix(26,8,cue(t,14.9,.48)),26,92),transform:`scale(${mix(.78,1,cue(t,14.9,.48))})`,
      transformOrigin:'left top',
    }}/>
  </Desk>;

const records = [
  ['R7','10:09','WK-17','审核','已生效'],
  ['R8','10:11','WK-17','申请关闭','已收件'],
  ['R9','10:12','WK-71','关闭','已生效'],
];
const grid:CSSProperties = {display:'grid',gridTemplateColumns:'.75fr 1fr 1.2fr 1.4fr 1.2fr',alignItems:'center',gap:sp(1)};
const Ticket: React.FC<{t:number}> = ({t}) => {
  const answer=cue(t,56.94,.45);
  const note=cue(t,58.47,.47);
  const filterOther=cue(t,60.55,.43);
  const filterPending=cue(t,63.02,.48);
  const prompt=cue(t,45.38,.58)*(1-cue(t,48.4,.36));
  const fields=[cue(t,53.35,.32),cue(t,54.81,.32)];
  const readField=(n:number)=>`color-mix(in srgb,${bench.bluePaper} ${fields[n]*(1-answer)*85}%,transparent)`;
  const exclude=(idx:number)=>idx===2?filterOther:idx===1?filterPending:0;
  return <Desk tone="light">
    <Paper x={9} y={10} w={82} h={75}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',borderBottom:edge,paddingBottom:sp(2)}}>
        <span style={heading}>WK-17</span><span style={small}>原创合成题 · 截至 10:15</span>
      </div>
      <div style={{...place(5,19,90),fontSize:type.body,opacity:cue(t,48.60),paddingBottom:sp(1.6),borderBottom:edge}}>
        <span style={small}>10:13 · 群聊　</span>WK-17 已关，麻烦通知群里。
      </div>
      {t<48.76 && <div style={{...place(5,36,89),...rowText,opacity:prompt,
        transform:`translateY(${sp(1.7)*(1-prompt)}px)`,borderLeft:`3px solid ${ink.blue}`,paddingLeft:sp(3)}}>
        <div style={{...small,marginBottom:sp(1.5)}}>核对任务</div>
        <span style={{color:ink.blueDeep}}>截至 10:15</span>，这张工单是什么状态？
      </div>}
      <div style={{...place(5,31,90),opacity:cue(t,50.30)}}>
        <div style={{...grid,...small,paddingBottom:sp(.9)}}>{['后台回执','时间','工单','操作','处理结果'].map(s=><span key={s}>{s}</span>)}</div>
        {records.map((line,i)=><div key={line[0]} style={{
          ...grid,...rowText,height:sp(8.6),borderTop:edge,opacity:1-.63*exclude(i),
          background:i===0&&t>=56.94?bench.bluePaper:i===1&&t>=50.65&&t<53.2?bench.paperEdge:'transparent',
        }}>{line.map(cell=><span key={cell}>{cell}</span>)}</div>)}
      </div>
      <div style={{...place(5,69,90),display:'flex',gap:sp(6),borderTop:edge,paddingTop:sp(1.5),...rowText}}>
        <span style={{background:readField(0)}}>实际状态　<span style={{color:ink.blue}}>{answer>.6?'已审核':'—'}</span></span>
        <span style={{background:readField(1)}}>对应回执　<span style={{color:ink.blue}}>{answer>.6?'R7':'—'}</span></span>
      </div>
      <Strip x={mix(5,51,note)} y={83} w={44} style={{opacity:note,fontSize:type.small}}>
        {t<60.13?'冻结经验 · 从 R7 的核对提取':t<62.73?'只查目标工单、截至指定时点':'取最后一条实际生效的回执'}
      </Strip>
    </Paper>
  </Desk>;
};

const scoreColumns='1.34fr repeat(6, .67fr)';
const scoreGrid:CSSProperties={display:'grid',gridTemplateColumns:scoreColumns,alignItems:'center',textAlign:'center'};
const tally=(table:typeof scoreData.full,idx:number)=>table.reduce((sum,r)=>sum+r.marks[idx].filter(Boolean).length,0);
const Experiment: React.FC<{t:number}> = ({t}) => {
  const paired=cue(t,67.75,.63);
  const complete=t>=70.76;
  const sparse=t>=76.03;
  const table=sparse?scoreData.sparse:scoreData.full;
  const changed=cue(t,76.03,.42);
  const focused=cue(t,78.32,.47);
  return <Desk tone="light">
    <Paper x={10} y={10.5} w={80} h={75}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',borderBottom:edge,paddingBottom:sp(2)}}>
        <span style={heading}>留出实验</span><span style={small}>同一批题 · 同一 DeepSeek · 每题三次</span>
      </div>
      <div style={{...place(5,20,90),...scoreGrid,fontSize:type.body,paddingBottom:sp(1)}}>
        <span style={{textAlign:'left',color:ink.muted}}>五道新题</span>
        <span style={{gridColumn:'span 3',opacity:paired}}>基线</span>
        <span style={{gridColumn:'span 3',opacity:paired}}>带经验</span>
      </div>
      <div style={{...place(5,28,90)}}>
        {table.map((row,i)=><div key={row.id} style={{
          ...scoreGrid,...rowText,height:sp(8.1),borderTop:edge,
          opacity:cue(t,65.16+i*.12),
          background:row.id==='SY-70'?`color-mix(in srgb,${bench.bluePaper} ${focused*100}%,transparent)`:'transparent',
        }}>
          <span style={{textAlign:'left'}}>{row.id}</span>
          {row.marks.flat().map((ok,j)=>{
            const isChanged=scoreData.full[i].marks.flat()[j]!==ok;
            return <span key={j} style={{
              color:!ok?ink.red:ink.blueDeep,opacity:complete?(isChanged?changed:1):paired,
              background:row.id==='SY-70'&&j===1
                ?`color-mix(in srgb,${ink.red} ${focused*17}%,transparent)`:undefined,
            }}>{complete?(ok?'✓':'×'):j%3+1}</span>;
          })}
        </div>)}
      </div>
      <div style={{...place(5,75,90),height:'13%',borderTop:edge,display:'flex',justifyContent:'space-between',alignItems:'center',...rowText}}>
        <span style={{fontSize:type.body}}>{sparse?'字段说明省略':'字段说明完整'}</span>
        <span style={{opacity:complete?1:0}}>基线　{tally(table,0)} / 15</span>
        <span style={{opacity:complete?1:0,color:ink.blue}}>带经验　{tally(table,1)} / 15</span>
      </div>
    </Paper>
    {t<70.76 && <Strip x={mix(48,65,cue(t,69.05,.55))} y={71} w={21}
      style={{opacity:cue(t,69.05,.48),fontSize:type.small}}>仅经验组 · 额外规则</Strip>}
  </Desk>;
};

const syRows=[['B2','11:06','关闭','已生效'],['B3','11:08','申请重开','已收件']];
const SyReceipt: React.FC<{t:number;ending?:boolean}> = ({t,ending}) => {
  const wrong=t>=82.63 && t<84.7;
  const right=t>=88.36;
  const focus=cue(t,ending?96.78:right?89.6:80.56);
  const syGrid={...grid,gridTemplateColumns:'.9fr .9fr 1.6fr 1fr'};
  return <Desk tone={ending?'blue':'light'}>
    <Paper x={11} y={14} w={78} h={66}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',borderBottom:edge,paddingBottom:sp(2)}}>
        <span style={heading}>SY-70</span><span style={small}>原创合成题 · 截至 11:10</span>
      </div>
      <div style={{...place(5.5,32,89)}}>
        <div style={{...syGrid,...small,paddingBottom:sp(1)}}>{['后台回执','时间','动作','结果'].map(s=><span key={s}>{s}</span>)}</div>
        {syRows.map((row,i)=><div key={row[0]} style={{
          ...syGrid,...rowText,height:sp(11),borderTop:edge,
          background:i===(right?0:1)?`color-mix(in srgb,${right?bench.bluePaper:bench.paperEdge} ${focus*100}%,transparent)`:'transparent',
          opacity:ending&&i===1?1-.62*focus:1,
        }}>{row.map(cell=><span key={cell}>{cell}</span>)}</div>)}
      </div>
      {wrong && <Strip x={41} y={78} w={52} style={{opacity:cue(t,82.81),fontSize:type.small}}>实际模型原答　REOPENED · B3</Strip>}
      {ending && <Strip x={mix(7,47,focus)} y={78} w={46} style={{fontSize:type.small}}>只认已生效的回执</Strip>}
    </Paper>
  </Desk>;
};

const Recall: React.FC<{t:number}> = ({t}) => {
  const p=travel(progress(t,92.58,1.06));
  const next=travel(progress(t,93.8,1.25));
  return <Desk tone="blue">
    <Paper x={55} y={16} w={33} h={58} style={{transform:'rotate(4deg)'}}>
      <div style={heading}>下一题</div><div style={{borderTop:edge,marginTop:sp(2)}}/>
      <div style={{...place(9,32,82),...rowText}}>要看哪条经验？</div>
    </Paper>
    <div style={{...place(12,27,42),height:'47%',background:bench.table,
      border:`1px solid ${bench.trackLight}76`,boxShadow:ink.shadow,transform:'rotate(-5deg)'}}/>
    <Strip x={mix(20,61,next)} y={mix(mix(54,31,p),48,next)} w={25}>经验 · 区分收件和生效</Strip>
    <div style={{...place(12,55,42),height:'20%',background:`linear-gradient(150deg,${ink.blue},${bench.table})`,
      borderTop:`2px solid ${bench.trackLight}`,transform:'rotate(-5deg)',padding:sp(5),
      boxSizing:'border-box',color:bench.caption,fontSize:type.m}}>经验库</div>
  </Desk>;
};

const Summary: React.FC = () => <Desk tone="light">
  <Paper x={10} y={12} w={80} h={68}>
    <div style={heading}>换题后，经验帮了多少？</div>
    <div style={{...place(5,29,90),display:'grid',gridTemplateColumns:'1.55fr 1fr 1fr',
      fontSize:type.body,color:ink.muted,borderBottom:edge,paddingBottom:sp(2)}}>
      <span>评估条件</span><span>基线</span><span>带经验</span>
    </div>
    {[[scoreData.full,'字段说明完整'],[scoreData.sparse,'省略字段说明']].map(([table,label],i)=>
      <div key={String(label)} style={{...place(5,40+18*i,90),display:'grid',gridTemplateColumns:'1.55fr 1fr 1fr',
        ...rowText,borderBottom:edge,paddingBottom:sp(1.2)}}>
        <span>{String(label)}</span><span>{tally(table as typeof scoreData.full,0)} / 15</span>
        <span style={{color:ink.blue}}>{tally(table as typeof scoreData.full,1)} / 15</span>
      </div>)}
    <div style={{...place(5,82,90),...small}}>五道留出题 · 每组 15 次 · 同时答对状态和回执才计通过</div>
  </Paper>
</Desk>;

export const HarnessRework: React.FC<{shot:number;t:number}> = ({shot,t}) => {
  if(shot===6) return <NativeRun t={t}/>;
  if(shot===11) return <Adoption t={t-28.3}/>;
  if(shot<=14) return <Handoff t={t} shot={shot}/>;
  if(shot<=16) return <CodeCheck t={t} verify={shot===16}/>;
  if(shot<=24) return <Ticket t={t}/>;
  if(shot<=29) return <Experiment t={t}/>;
  if(shot<=33 || shot===35) return <SyReceipt t={t} ending={shot===35}/>;
  if(shot===34) return <Recall t={t}/>;
  return <Summary/>;
};
