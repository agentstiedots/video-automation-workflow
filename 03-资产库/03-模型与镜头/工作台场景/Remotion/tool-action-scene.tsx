import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, interpolateColors, staticFile, useCurrentFrame} from 'remotion';
import {Backdrop, ease, font, ink, mix, mono, place} from './stage';
import {InkEdge, notebook, pencilWash, PencilCircle} from './paper-ink';

export const fps = 24;
export const length = 364;
export const previewStart = 184;
export const previewLength = 270;
export const paperStart = 278;
export const paperLength = 492-paperStart;
const sceneStart = 1459;
const paper = '#fbfcf8';
const green = '#245740';
const neutral = '#59695f';
const border = '#dbe4da';
const red = '#a83729';

const commands = [
  {name:'只给相关工具', x:344, width:270, at:132},
  {name:'运行查单', x:733, width:231, at:199},
  {name:'只保留必要字段', x:1320, width:309, at:334},
] as const;

const inventory = [
  ['查订单','01'],['搜网页','02'],['读文件','03'],['发邮件','04'],
  ['开工单','05'],['写文档','06'],['查库存','07'],['拉日志','08'],
  ['发消息','09'],['画图表','10'],['查退款','11'],['导报表','12'],
];

const fields = [
  {key:'订单号', value:'SO-217', detail:'order_id'},
  {key:'状态', value:'待发货', detail:'status'},
  {key:'下一步', value:'核实物流', detail:'next_action'},
];
const batches = [
  {start:211, after:31, title:'订单明细', detail:['41 项商品','24 条仓库记录']},
  {start:234, after:63, title:'客户历史', detail:['18 笔历史订单','72 条往来记录']},
  {start:257, after:100, title:'事件日志', detail:['96 条状态变更','61 行调试记录']},
] as const;
const transferStart = 7;
const arrival = 17;
const transferEnd = 21;
const fullAt = batches.at(-1)!.start + transferEnd;
const reactAt = fullAt + 18;
const batchY = (i:number) => 171+i*75;

function replyAt(frame:number) {
  let load = 8;
  for (const {start, after} of batches) {
    load = mix(load, after, ease(frame,start+arrival,start+transferEnd));
  }
  return load;
}

const subtitles = [
  [60.825,62.185,'工具多了也有麻烦。'],
  [62.185,64.680,'一下子把几十个工具摆在 Agent 面前，'],
  [64.905,66.325,'它光是挑用哪个就要花时间。'],
  [66.325,68.445,'我在试，能不能等任务用得上了，'],
  [68.445,69.580,'再把相关工具给它。'],
  [69.605,71.725,'工具跑完也得管住输出，'],
  [71.725,74.265,'有时候一次查询返回一大堆数据，'],
  [74.265,75.905,'上下文就快被塞满了。'],
] as const;

const [filter, run, trim] = commands;
const buttonY = 812;
const pressDepth = 28;
const pressEnd = trim.at + 17;
const removalAt = trim.at + 20;
const removals = [removalAt+30,removalAt+15,removalAt];
const ready = [18,50,75];
const resultAt = removals[0]+15;
const releaseAt = removalAt+8;
const paperRemovals = [404,385,366];
const paperTravel = 23;
const paperResultAt = paperRemovals[0]+paperTravel;
const bounded = {extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const paperEase = Easing.inOut(Easing.cubic);
const smooth = (frame:number, from:number, to:number) =>
  interpolate(frame,[from,to],[0,1],{...bounded,easing:paperEase});
const paperTravelAt = (frame:number, at:number) => smooth(frame,at,at+paperTravel);
const restX = 1207;
const restY = 746;
const contactX = 1356;
const pressAt = (f:number) => ease(f,trim.at+3,trim.at+14)*(1-ease(f,pressEnd,pressEnd+8));

function retainedAt(frame:number, sketch:boolean) {
  let load=100;
  const exitFrames=sketch?paperRemovals:removals;
  exitFrames.slice().reverse().forEach((at,i)=>{
    const freed=sketch
      ? interpolate(paperTravelAt(frame,at),[.40,.99],[0,1],bounded)
      : ease(frame,at+8,at+15);
    load=mix(load,ready[2-i],freed);
  });
  return load;
}
const scale = 4;
const tip = {reach:[35,24.5],tap:[35,21.5]} as const;
const alignTip = (index:number, pose:keyof typeof tip) => [
  commands[index].x + 16 - tip[pose][0]*scale,
  buttonY + 32 - tip[pose][1]*scale,
] as const;

function actorAt(frame:number, sketch:boolean) {
  if (frame>=trim.at-12) {
    const weight=ease(frame,trim.at-12,trim.at-7);
    const backoff=sketch?0:ease(frame,pressEnd+9,pressEnd+19);
    return {
      x:restX-9*(1-weight)-24*backoff,y:restY,
      pose:!sketch&&frame>=resultAt?'front':'side',
    };
  }
  const stop = commands.findIndex(({at})=>frame>=at-12 && frame<=at+9);
  if (stop>=0) {
    const offset = frame-commands[stop].at;
    const pose = offset<0||offset>6?'reach':'tap';
    const [x,y] = alignTip(stop,pose);
    const approach = offset<0?ease(offset,-12,-2):1-ease(offset,6,10);
    return {x:x-26*(1-approach), y:y+3*(1-approach),pose};
  }
  const [first] = alignTip(0,'reach');
  const [second] = alignTip(1,'reach');
  const paths = [
    {from:0,to:25,x1:45,x2:146},
    {from:42,to:64,x1:146,x2:185},
    {from:86,to:107,x1:185,x2:first-26},
    {from:146,to:182,x1:first-26,x2:second-26},
    {from:reactAt,to:trim.at-12,x1:second-26,x2:restX-9},
  ];
  const active = paths.find(({from,to})=>frame>=from&&frame<to);
  if (active) {
    const step = Math.floor((frame-active.from)/4)%2;
    return {
      x:mix(active.x1,active.x2,ease(frame,active.from,active.to)),
      y:746-step*3,
      pose:step?'walk-b':'walk-a',
      backwards:active.x2<active.x1,
    };
  }
  const last = [...paths].reverse().find(({to})=>frame>=to);
  const x = last?.x2 ?? 45;
  const pose = frame>=64&&frame<80||frame>=reactAt-7&&frame<reactAt?'crouch':'inspect';
  const weight = (frame>=25&&frame<42||frame>=64&&frame<86)?5*Math.sin((frame-25)*.16):0;
  return {x:x+weight,y:746,pose};
}

function CommandBar({frame, sketch}:{frame:number, sketch:boolean}) {
  const next = commands.find(({at})=>frame<=at)?.at;
  return <>
    <div style={{...place(137,790,1646,127),background:sketch?notebook.face:'#f1f4ec',borderTop:'1px solid '+(sketch?notebook.line:border),borderBottomLeftRadius:23,borderBottomRightRadius:23}}/>
    {commands.map(({name,x,width,at},index)=>{
      const active=at===next&&(index===0||index===1&&frame>=run.at-28||index===2&&frame>=reactAt);
      const target=index===2;
      const pressed=frame>=at&&frame<=(target?pressEnd:at+6);
      const used=frame>=(target?pressEnd+1:at+7);
      const depth=target?pressAt(frame)*pressDepth:pressed?3:0;
      const sunk=target&&pressed;
      return <React.Fragment key={name}>
        {target&&frame>=reactAt&&<div style={{
          ...place(x,buttonY+22,width,72),borderRadius:13,background:sketch?pencilWash('#203947'):'#153c2d',
          boxShadow:'0 7px 17px #1e493946, inset 0 -3px 0 #0e2b21',
          opacity:1-ease(frame,pressEnd+3,pressEnd+12),
        }}/>}
        <div style={{
        ...place(x,buttonY+depth,width,66),borderRadius:12,boxSizing:'border-box',
        border:'2px solid '+(active||sunk?green:used?'#b1c6b7':border),color:sunk?'#f7fff8':pressed?green:active?'#fbfff8':used?green:'#657369',
        background:sketch
          ? pencilWash(sunk?'#23445c':active?notebook.blue:used?'#e1e8da':notebook.light)
          : sunk?'#123c2a':pressed?'#bacfbd':active?green:used?'#e4eee3':'#fbfcf8',
        boxShadow:sunk?'inset 0 5px 10px #08241791':active&&!pressed?target?'inset 0 1px 0 #a2d2ae8f, 0 10px 23px #289c6240':'0 5px 0 #183d2c, 0 10px 16px #224c3528':undefined,
        display:'flex',alignItems:'center',justifyContent:'center',fontSize:31,fontWeight:660,
        gap:7,
      }}>{sketch&&<InkEdge width={width} height={62} seed={8+index} color={active||sunk?'#f7efda':notebook.ink}/>}{used&&<span style={{fontSize:25}}>✓</span>}{target&&frame>=resultAt?'已精简回包':name}</div></React.Fragment>;
    })}
  </>;
}

function PressArm({frame,x,y,sketch}:{frame:number,x:number,y:number,sketch:boolean}) {
  const reach=ease(frame,trim.at-11,trim.at);
  const returnEnd=pressEnd+(sketch?15:8);
  const relax=sketch?smooth(frame,pressEnd,returnEnd):ease(frame,pressEnd,returnEnd);
  if(frame<=trim.at-11||frame>=returnEnd) return null;
  const palmX=mix(x+107,contactX,reach*(1-relax));
  const surface=buttonY+pressDepth*pressAt(frame);
  const palmY=frame<trim.at?mix(y+94,surface,reach)-18*Math.sin(Math.PI*reach):mix(surface,y+96,relax);
  const shoulderX=x+90, shoulderY=y+79;
  const elbowX=mix(shoulderX,palmX,.48), elbowY=mix(shoulderY,palmY,.5)+8;
  return <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{...place(0,0),zIndex:9,pointerEvents:'none',opacity:sketch?1-smooth(frame,returnEnd-6,returnEnd):1}}>
    <path d={`M ${shoulderX} ${shoulderY} L ${elbowX} ${elbowY} L ${palmX-9} ${palmY-6}`} fill="none" stroke="#211e24" strokeWidth="17" strokeLinejoin="bevel"/>
    <path d={`M ${shoulderX} ${shoulderY} L ${elbowX} ${elbowY}`} fill="none" stroke="#D487A1" strokeWidth="9"/>
    <path d={`M ${elbowX} ${elbowY} L ${palmX-9} ${palmY-6}`} fill="none" stroke="#F0C8A6" strokeWidth="9"/>
    <g shapeRendering="crispEdges">
      <path d={`M ${palmX-15} ${palmY-14} h 23 v 4 h 6 v 14 h -29 z`} fill="#211e24"/>
      <path d={`M ${palmX-11} ${palmY-11} h 16 v 4 h 5 v 9 h -21 z`} fill="#F0C8A6"/>
    </g>
  </svg>;
}

function Character({frame,sketch}:{frame:number,sketch:boolean}) {
  const {x,y,pose,backwards} = actorAt(frame,sketch);
  return <><div style={{...place(Math.round(x),Math.round(y),48*scale,40*scale),zIndex:8}}>
    <div style={{...place(31,151,87,10),borderRadius:'50%',background:'#283e373c',filter:'blur(3px)'}}/>
    <Img src={staticFile(pose+'.svg')} style={{width:'100%',height:'100%',imageRendering:'pixelated',position:'absolute',transform:backwards?'scaleX(-1)':undefined}}/>
  </div><PressArm frame={frame} x={x} y={y} sketch={sketch}/></>;
}

export function ToolAction({sound,offset=0,sketch=false,queryHold=0}:{
  sound:boolean,offset?:number,sketch?:boolean,queryHold?:number,
}) {
  const frame=useCurrentFrame();
  const wait=Math.min(queryHold,Math.max(0,frame-(run.at+7)));
  const f=frame+offset-wait;
  const filterProgress=ease(f,filter.at+1,filter.at+24);
  const finish=sketch?paperResultAt:resultAt;
  const clearFrom=sketch?paperRemovals[2]:removalAt;
  const compact=sketch?smooth(f,paperResultAt,paperResultAt+19):ease(f,resultAt-9,resultAt+2);
  const release=sketch?smooth(f,paperRemovals[2]+10,finish):ease(f,releaseAt,resultAt);
  const rawLoad=replyAt(f);
  const load=f<fullAt?Math.min(99,Math.round(rawLoad)):Math.round(retainedAt(f,sketch));
  const busy=f<filter.at-15;
  const inspect=Math.min(inventory.length-1,Math.floor(Math.max(0,f-13)/8));
  const showResult=f>run.at+6;
  const overflow=f>=fullAt&&f<=(sketch?paperRemovals[2]+9:releaseAt);
  const meterColor=sketch
    ? interpolateColors(load,[18,50,75,100],[notebook.blue,'#3f625e',notebook.rust,notebook.red])
    : (overflow?red:load>=60?'#a46829':green);
  const cue=subtitles.find(([a,b])=>(sceneStart+f)/fps>=a&&(sceneStart+f)/fps<b);

  const camera = ease(f,0,65)*.025+ease(f,run.at-8,run.at+38)*.012-ease(f,trim.at-10,trim.at+36)*.015;
  const close=sketch
    ? interpolate(f,[reactAt+10,trim.at-4,348,374],[0,1,1,0],{...bounded,easing:paperEase})
    : ease(f,reactAt+10,trim.at-4)*(1-ease(f,trim.at+13,removalAt+4));
  const resultFocus=sketch?smooth(f,finish-5,finish+10):ease(f,resultAt-4,resultAt+6);
  const shade=sketch?close:ease(f,reactAt+10,trim.at-6)*(1-ease(f,trim.at+13,removalAt+3));
  return <Backdrop accent={sketch?'#eee0c6':'#dce8dc'}>
    {sketch&&<AbsoluteFill style={{background:`url(${staticFile('paper.png')}), radial-gradient(ellipse at 64% 36%,#fff7e4,#e6d4b3 84%)`,backgroundBlendMode:'multiply'}}/>}
    <AbsoluteFill style={{maskImage:'linear-gradient(#000a,transparent 96%)',backgroundImage:sketch?'radial-gradient(#81674731 1.1px,transparent 1.4px)':'linear-gradient(#45604a0e 1px,transparent 1px),linear-gradient(90deg,#45604a0e 1px,transparent 1px)',backgroundSize:sketch?'25px 25px':'48px 48px'}}/>
    {shade>0&&<AbsoluteFill style={{background:sketch?'radial-gradient(ellipse at 72% 74%, #6c8180, #243647 68%)':'radial-gradient(ellipse at 72% 74%, #507367, #171e22 68%)',opacity:shade*.88}}/>}
    <div style={{...place(150,77),display:'flex',alignItems:'center',gap:15,color:sketch?notebook.blue:green,fontSize:sketch?30:25,fontWeight:700}}>
      <span style={{width:11,height:11,borderRadius:'50%',background:green}}/>{sketch?'刘大胆 · 实验手记':'刘大胆的 Agent 实验台'}
    </div>
    <div style={{position:'absolute',right:143,top:79,color:sketch?notebook.muted:neutral,fontSize:24}}>情境演示</div>
    <AbsoluteFill style={{transform:`translate(${-452*close}px,${-84*close}px) scale(${1+camera+.505*close})`,transformOrigin:'50% 51%'}}>
      <div style={{...place(136,139,1648,779),borderRadius:24,background:sketch?pencilWash(notebook.body):paper,border:'1px solid #becdc2',
        boxShadow:sketch?'8px 12px 0 #6f695721, 0 30px 70px -35px #534f4276':'0 30px 70px -35px #304a3976, 0 3px 6px #324d3a10'}}>{sketch&&<InkEdge width={1648} height={779} seed={10}/>}</div>
      <div style={{...place(137,140,1646,99),borderRadius:'23px 23px 0 0',background:sketch?pencilWash('#e5e4d0'):'#eef3e9',borderBottom:'1px solid '+(sketch?notebook.line:border)}}/>
      <div style={{...place(177,166),display:'flex',alignItems:'center',gap:19,fontSize:39,fontWeight:700}}>
        <span style={{fontSize:24,fontWeight:600,color:neutral}}>当前任务</span> 查订单
        <span style={{fontFamily:mono,color:green,fontSize:33,letterSpacing:-.5}}>SO-217</span>
      </div>

      <div style={{...place(178,266),fontSize:32,fontWeight:700,display:'flex',alignItems:'center',gap:14}}>
        {showResult?'工具回包':'可用工具'}
        <span style={{fontSize:22,background:'#e9efe6',borderRadius:7,padding:'5px 13px',color:green}}>
          {showResult?(compact>=1?'保留 3 个字段':f>clearFrom?'正在精简…':overflow?'原始回包已写入':f>=batches[0].start?'正在接收明细':'等待查单回包'):(filterProgress>.95?'1 项':'12 项')}
        </span>
      </div>
      <div style={{...place(179,326,1078,431),borderRadius:13,background:sketch?notebook.light:'#f3f6ef',border:'1px solid '+(sketch?notebook.line:border),overflow:'hidden'}}>
        {sketch&&<InkEdge width={1078} height={431} seed={14} color={notebook.blue}/>}
        {!showResult&&inventory.map(([name,number],i)=>{
          const selected=i===0;
          const lit=busy&&i===inspect;
          const disappear=selected?0:ease(f,filter.at+1+(i%4)*2,filter.at+19+i%4*2);
          const width=selected?mix(237,1023,filterProgress):237;
          return <div key={name} style={{
            ...place(26+(i%4)*261-20*disappear,25+Math.floor(i/4)*91-24*disappear, width,69),
            display:'flex',alignItems:'center',gap:15,padding:'0 16px',boxSizing:'border-box',opacity:1-disappear,
            background:lit?'#f2e8cf':selected&&filterProgress>0?'#e3efe3':paper,
            border:'1px solid '+(lit?'#c7a85d':selected&&filterProgress>0?'#a3c8a8':border),
            borderRadius:8,fontSize:28,color:lit?'#5d491d':ink,fontWeight:600,
          }}>
            <span style={{fontFamily:mono,fontSize:20,color:neutral}}>{number}</span>{name}
            {selected&&filterProgress>.65&&<span style={{marginLeft:'auto',fontSize:24,color:green}}>与当前任务匹配</span>}
          </div>;
        })}
        {!showResult&&<div style={{...place(28,341),fontSize:30,color:f>filter.at?green:'#846029',fontWeight:650}}>
          {f>filter.at?'只向 Agent 提供查单工具':'Agent 正在比较工具…'}
        </div>}
        {showResult&&<div style={{...place(25,compact*6,1028,420),fontSize:28}}>
          {fields.map(({key,value,detail},i)=>{
            const rawY= i*52+15;
            const keptY= 47+i*93;
            const entry=ease(f,run.at+7+i*2,run.at+13+i*2);
            return <div key={key} style={{...place(0,mix(rawY,keptY,compact)+12*(1-entry),1028,mix(43,70,compact)),zIndex:3,opacity:entry,
              display:'flex',alignItems:'center',gap:34,padding:'0 23px',boxSizing:'border-box',
              borderRadius:9,background:sketch?(compact>.06?pencilWash('#e2eadc'):notebook.light):(compact>.06?'#e5f0e4':'#f3f6ef'),
              border:'1px solid '+(compact>.06?'#bfd8bf':'transparent'),
              color:green,fontWeight:650,
            }}>
              <span style={{fontSize:26,fontWeight:550,minWidth:99,color:neutral}}>{key}</span>
              <span style={{fontSize:mix(31,41,compact),fontFamily:i===0?mono:font}}>{value}</span>
              <span style={{marginLeft:'auto',color:'#66766b',opacity:1-compact,fontSize:20,fontFamily:mono}}>{detail}</span>
            </div>;
          })}
          {batches.map(({start,title,detail},i)=>{
            const enter=ease(f,start,start+10);
            const commit=ease(f,start+arrival,start+transferEnd+5);
            const drop=sketch?paperTravelAt(f,paperRemovals[i]):ease(f,removals[i],removals[i]+14);
            const rowExit=sketch?interpolate(drop,[.70,1],[0,1],bounded):ease(f,removals[i]+2,removals[i]+12);
            const tint=i===2?'#f4e1d7':'#e3ede1';
            return <div key={title} style={{
              ...place(-31*(1-enter)-(sketch?1060:960)*drop,batchY(i)+22*(1-enter),1028,59),
              display:'flex',alignItems:'center',gap:18,padding:'0 19px',boxSizing:'border-box',
              background:sketch?pencilWash('#f3e7ca'):commit>0?'#edf1e8':paper,border:sketch?'1px solid #b8a687':'1px solid #d7e0d3',borderRadius:9,
              opacity:enter*(1-rowExit),overflow:'hidden',
            }}>
              {sketch&&<InkEdge width={1026} height={57} seed={17+i} color='#7b6d50'/>}
              <span style={{color:green,fontFamily:mono,fontSize:22,fontWeight:650}}>0{i+1}</span>
              <span style={{minWidth:140,color:ink,fontSize:30,fontWeight:650}}>{title}</span>
              <span style={{display:'flex',flexDirection:'column',gap:1,color:neutral,fontSize:22,lineHeight:1.1}}>{detail.map(value=><span key={value}>{value}</span>)}</span>
              <span style={{...place(0,0,1028,59),background:tint,opacity:.37*enter*(1-commit),pointerEvents:'none'}}/>
              <span style={{marginLeft:'auto',color:green,fontSize:23,fontWeight:650,opacity:commit}}>已写入</span>
            </div>;
          })}
        </div>}
      </div>

      <div style={{...place(1293,266),fontSize:32,fontWeight:700}}>上下文占用</div>
      <div style={{...place(1293,326,448,431),borderRadius:13,
        background:sketch?pencilWash(interpolateColors(load,[18,100],[notebook.light,'#f1dbcd'])):overflow?'#fbebe5':'#f3f6ef',
        border:'1px solid '+(sketch?notebook.line:overflow?'#cd8f83':border)}}>
        {sketch&&<InkEdge width={448} height={431} seed={12} color={notebook.blue}/>}
        {sketch&&<PencilCircle progress={smooth(f,finish+3,finish+19)}/>}
        {overflow&&<div style={{...place(9,9,428,411),boxSizing:'border-box',borderRadius:9,
          border:'2px solid #ad4433',opacity:.5*(1-ease(f,fullAt,reactAt))}}/>}
        <div style={{...place(166,82-17*resultFocus),fontFamily:mono,fontSize:62+36*resultFocus,fontWeight:650,color:meterColor,letterSpacing:-4}}>{load}<span style={{fontSize:33+12*resultFocus,letterSpacing:0}}>%</span></div>
        <div style={{...place(166,182),fontSize:32,fontWeight:700,color:meterColor}}>
          {overflow?'已撑满':release>0&&release<1?'释放中':load>=60?'快满了':release>=1?'有余量':'有空余'}
        </div>
        <div style={{...place(166,254,249),fontSize:26,lineHeight:1.5,color:neutral}}>
          {overflow?'原始明细占满剩余空间':release>0&&release<1?'移除多余明细':release>=1?'查单结果仍在':f>=batches[0].start?'明细逐批写入':'等待工具回包'}
        </div>
        {Array.from({length:12},(_,i)=>{
          const fill=Math.max(0,Math.min(1,load*12/100-i));
          return <div key={i} style={{...place(36,358-i*28,99,20),borderRadius:sketch?2:4,background:sketch?'#e7dbc0':'#dfe7dc',overflow:'hidden'}}>
            <div style={{width:99*fill,height:'100%',background:sketch?pencilWash(meterColor):meterColor,borderRadius:sketch?1:4,opacity:.75+i*.02}}/>
          </div>;
        })}
      </div>

      {batches.map(({start,after,title},i)=>{
        if(f<start+transferStart||f>start+transferEnd) return null;
        const travel=ease(f,start+transferStart,start+arrival+2);
        const endY=326+358-(Math.ceil(after*12/100)-1)*28;
        const sourceY=326+batchY(i)+20;
        const x=mix(1175,1328,travel);
        const y=mix(sourceY,endY,travel);
        const opacity=ease(f,start+transferStart-1,start+transferStart+2)*(1-ease(f,start+arrival,start+transferEnd));
        return <div key={title} style={{...place(x,y,52,16),borderRadius:5,
          background:i===2?'#ad5140':'#477653',boxShadow:'0 2px 6px #29443d45',opacity,zIndex:5}}/>;
      })}

      <CommandBar frame={f} sketch={sketch}/>
      <Character frame={f} sketch={sketch}/>
    </AbsoluteFill>
    {sound&&<>
      <Audio src={staticFile('voice.wav')} trimBefore={sceneStart}/>
      {cue&&<div style={{position:'absolute',bottom:39,left:0,width:'100%',textAlign:'center',fontSize:36,color:'#fff',fontWeight:560}}>
        <span style={{background:'#151817d8',padding:'7px 19px',borderRadius:5}}>{cue[2]}</span>
      </div>}
    </>}
  </Backdrop>;
}
