import {C,rnd,px,e,lerp,rectPts,character,surface,page,book,arrow,brushScene,clamp,bendScene}
  from '../pixelcore-study/bindery.js';

const blue=C.shadowMint, gold=C.orange;
const colors=[blue,gold];
const depth=.374;
function ink(r,z=depth,shade='flat'){
  return r.batch.style({z,shade,occ:0,emis:0});
}
function stroke(r,a,b,width,color,z){
  ink(r,z).line(...px(a),...px(b),width,color);
}
function polygon(r,shape,color,z,shade){
  ink(r,z,shade).poly(shape.map(px),color);
}
function tag(r,q,color,z=.346){
  polygon(r,rectPts(q,.08,.69,.177,.866),color,z);
}
function tracking(r,q,color,z=.344){
  tag(r,q,color,z);
  stroke(r,q(.5,.055),q(.5,.952),2,gold,z);
}
function dashed(r,a,b,color,count=12,z=.339){
  for(let i=0;i<count;i++) {
    const p=i/count, q=(i+.5)/count;
    stroke(r,[lerp(a[0],b[0],p),lerp(a[1],b[1],p)],[lerp(a[0],b[0],q),lerp(a[1],b[1],q)],1,color,z);
  }
}
function ray(r,x,y,count,color){
  for(let i=0;i<count;i++){
    const a=-Math.PI*(i+1)/(count+1);
    stroke(r,[x+Math.cos(a)*6,y+Math.sin(a)*6],[x+Math.cos(a)*12,y+Math.sin(a)*12],1.6,color,.327);
  }
}

const pairX=[183,347], pairY=176;
function risingLeaf(x,y,width,length,bend,layer){
  return (u,v)=>px([
    x+width*u-10*(v-.5)-bend*.19*u**2,
    y+length*(v-.5)+3*u-bend*(.14*u+.86*u**1.75)+layer,
  ]);
}
function folio(r,x,y,i,fold=0,proof=false,size=1,build=1,keepSpine=false){
  const w=132*size,length=55*size;
  const q=surface(x,y,w,length,0,0,18*size);
  const top=surface(x,y-1,w-4,length-3,0,0,18*size);
  const shade=rectPts(q,0,0,1,1);
  if(build>.025){
    polygon(r,shade.map(([x,y])=>[x+3,y+6]),C.shadow,.414);
    polygon(r,shade.map(([x,y])=>[x,y+6*build]),i===0?0x376355:0x784b34,.408,'bevel');
    for(let k=0;k<3;k++) {
      const shift=(2+k)*build;
      polygon(r,rectPts(top,0,0,1,1).map(([x,y])=>[x,y+shift]),k%2?C.paperShade:C.paper,.403-.001*k);
    }
  }
  page(r,top,{grains:proof?i+1:0,corner:false,z:.382});
  if(build>.86&&fold>.025){
    for(const n of [2,1,0]){
      const lifted=risingLeaf(x,y-1,w*.5,length-4,fold*(1-n*.09),1.6*n);
      page(r,lifted,{grains:proof&&n===0?i+1:0,corner:false,bend:fold,z:.375-.006*(2-n),shadow:false});
    }
  }
  tag(r,top,colors[i],.342);
  stroke(r,top(.50,.075),top(.50,.932),proof||keepSpine?1.7:1,proof?gold:C.paperShade,.343);
}
function releaseRig(r,press,wind,showPulse){
  const b=ink(r,.371,'bevel');
  b.rect(110,134,293,6,C.teal);
  for(const x of [118,263,395]){
    b.rect(x-4,131,8,16,C.ink);
    ink(r,.369).rect(x-2,133,4,9,C.deepMint);
  }
  const y=lerp(145,126,press), tail=lerp(161,118,press);
  for(const x of [210,374]){
    stroke(r,[x,137],[x,y],4,C.ink,.361);
    stroke(r,[x,y],[x+7,tail],5,C.teal,.36);
    ink(r,.355,'bevel').rect(x+3,tail-3,12,6,C.gold);
  }
  const knob=[116+10*press,127+4*press];
  stroke(r,[117,139],knob,4,C.gold,.348);
  ink(r,.337,'bevel').ellipse(...px(knob),6,6,0,gold);
  if(showPulse) {
    const stop=[lerp(128,401,wind),137];
    const from=[Math.max(130,stop[0]-26),137];
    stroke(r,from,stop,2,C.gold,.35);
  }
}
function riseAfter(t,at,peak=36){
  const since=Math.max(0,t-at);
  if(!since) return 0;
  return peak*(1-Math.exp(-7.5*since)*Math.cos(12.5*since));
}
function release(r,clock,{proof=false,bridge=1,ending=false}={}){
  const camera=e(2.3,3.15,clock);
  const signal=e(1.05,1.30,clock);
  const pulse=clock>=1.16&&clock<1.43;
  const shift=ending?0:camera*3;
  const separation=bridge;
  for(const [i,x] of pairX.entries()){
    folio(r,x+shift,pairY, i, i&&bridge>.999?riseAfter(clock,1.34):0,proof,1,separation, proof);
  }
  if(bridge>.52&&!ending) releaseRig(r,signal,e(1.16,1.43,clock),pulse);
  const step=e(.13,.85,clock);
  const x=bridge<1?lerp(-45,89,e(.32,.98,bridge)):lerp(85,96,step);
  const pose=bridge<.98?(Math.floor(bridge*11)%2?'walk-a':'walk-b'):ending?'check':
    clock<.72?'inspect':clock<1.0?'reach':clock<1.37?'tap':clock<2.2?'reach':'check';
  character(r,x,182,pose,6*e(.66,1.02,clock)*(1-e(1.38,1.77,clock)));
  if(pulse) ray(r,125,127,3,C.gold);
}

function grainScan(r,t){
  const scan=e(.76,7.35,t), reveal=e(2.08,10.14,t);
  const q=surface(267,173,192,75,0,0,25);
  page(r,q,{corner:true,z:.383});
  const lensX=177+147*scan,lensY=153+9*scan;
  for(let column=0;column<19;column++){
    for(let row=0;row<4;row++){
      const u=.09+column*.047,v=.12+row*.202+(column%3)*.024;
      const start=q(u,v),end=q(u,v+.13);
      const d=Math.hypot(start[0]-lensX,start[1]-lensY);
      if(d<29||u<reveal*.98) {
        const color=d<26?C.teal:0x89a184;
        stroke(r,start,end,d<24?2:1,color,.367);
      }
    }
  }
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
    stroke(r,[lensX+28*Math.cos(a),lensY+21*Math.sin(a)],
      [lensX+28*Math.cos(b),lensY+21*Math.sin(b)],2,j<16?C.gold:0xcd8f52,.341);
  }
  stroke(r,[lensX-25,lensY+9],[lensX-47,lensY+20],7,0xa96843,.339);
  stroke(r,[lensX-24,lensY+8],[lensX-45,lensY+18],2,C.gold,.337);
  character(r,lensX-66,202,'grip',3+2*scan);
}

function arch(r,t,folding){
  const arching=folding?1:e(.7,3.1,t);
  const fold=folding?e(2.81,5.23,t):0;
  const height=31*arching+10*fold;
  const w=196-28*arching-8*fold;
  const q0=surface(266,174,w,72,height,0,21);
  const q=(u,v)=>{
    const p=q0(u,v);
    return [p[0],p[1]+rnd(height*fold*(Math.sin(Math.PI*u)-(1-Math.abs(u*2-1))))];
  };
  page(r,q,{grains:1,bend:height,z:.378});
  const crest=folding?1:e(2.45,3.95,t);
  if(crest) {
    stroke(r,q(.5,1),q(.5,1-.9*crest),2,gold,.343);
    if(fold>.7) dashed(r,q(.5,0),q(.5,1),C.gold,9,.339);
  }
  const x=266-w*.54,y=180;
  clamp(r,x,y,arching*3);clamp(r,265+w*.57,y,arching*3);
  character(r,x-32,197,arching<.02?'reach':arching>.98?'inspect':'grip',6*arching*(1-fold));
}

const frameX=[161,322];
const frameY=163;
function cutProjection(x,y,width,length,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  return (u,v)=>{
    const a=(u-.5)*width,b=(v-.5)*length;
    const across=c*a-s*b,away=s*a+c*b;
    return px([x+across-.30*away,y+away+.047*across]);
  };
}
function cutting(r,phase,turning,t,settle=0){
  const withdraw=42*settle;
  const mother=surface(244,167-withdraw,303,112,0,0,23);
  page(r,mother,{grains:1,corner:false,z:.390});
  const centers=frameX.map((x,i)=>[lerp(x,pairX[i],settle),lerp(frameY,pairY,settle)]);
  for(const [i,[x,y]] of centers.entries()){
    const angle=i?phase*Math.PI/2*(1-settle):0;
    const long=lerp(94,128,settle),short=lerp(40,52,settle);
    const q=cutProjection(x,y,long,short,angle);
    if(settle>.001){
      const hole=cutProjection(frameX[i],frameY-withdraw,94,40,i*Math.PI/2);
      polygon(r,rectPts(hole,.02,.03,.98,.97),0x4d6554,.388);
      page(r,q,{grains:i+1,corner:false,z:.365});
      tracking(r,q,colors[i]);
    } else {
      for(const [a,b] of [[[0,0],[1,0]],[[1,0],[1,1]],[[1,1],[0,1]],[[0,1],[0,0]]]) {
        stroke(r,q(...a),q(...b),2.5,colors[i],.35);
      }
      tag(r,q,colors[i]);
      dashed(r,q(.5,.04),q(.5,.96),gold,10,.345);
    }
  }
  const handle=cutProjection(frameX[1],frameY,94,40,phase*Math.PI/2*(1-settle));
  const [x,y]=handle(.97,.66);
  if(turning) ink(r,.338,'bevel').ellipse(x,y,5,4,0,gold);
  const exit=settle>.98?e(4.22,5.49,t):0;
  const pose=exit>.03?(Math.floor(t*10)%2?'walk-a':'walk-b'):turning&&phase<1?'grip':'inspect';
  character(r,turning?x+25:401+85*exit,y+24,pose,turning?-7*Math.sin(Math.PI*phase):0,exit>0?1:-1);
}

function replay(r,t){
  const morph=e(0,1.08,t);
  if(morph<.997){
    const end=-42-15*morph;
    const width=303-56*morph, length=112-53*morph;
    const mat=surface(244,167+end,width,length,0,0,23-9*morph);
    if(morph<.83) {
      page(r,mat,{grains:1,corner:false,z:.407});
      for(const [i,x] of frameX.entries()){
        const hole=cutProjection(lerp(x,244,.18*morph),frameY+end,94-41*morph,40-16*morph,i*Math.PI/2);
        polygon(r,rectPts(hole,.02,.03,.98,.97),0x4d6554,.402);
      }
    }
  }
  release(r,t-.78,{proof:true,bridge:morph});
}

function layers(r,t,align){
  const mixIn=align?e(.05,1.4,t):0;
  const join=align?1:e(.9,3.35,t);
  const warp=align?1:e(3.25,5.12,t);
  const settled=align?e(1.36,3.43,t):0;
  const make=(x,wrong)=>{
    const bump=wrong?warp*14:0;
    const y=176, w=align?137:181, d=align?57:71;
    const a=surface(x,y+3,w,d,bump*.64,0,16);
    const air=wrong?1-join:1-settled;
    const b=surface(x+8*air,y-4-34*air,w-8,d-7,bump,0,16);
    page(r,a,{mint:true,grains:1,corner:false,bend:bump*.64,z:.392});
    page(r,b,{grains:wrong?2:1,corner:false,bend:bump,z:.372});
    tag(r,b,wrong?gold:blue);
    const reach=align?(wrong?1:settled):e(1.32,2.43,t);
    if(reach>.01){
      const mark=b(.52,.72);
      if(wrong) {
        const top=mark[1]-21*reach,bottom=mark[1]+16*reach;
        stroke(r,[mark[0],top],[mark[0],bottom],2,0xc98750,.341);
        for(const [y,sign] of [[top,1],[bottom,-1]]) {
          for(const dx of [-4,4]){
            stroke(r,[mark[0],y],[mark[0]+dx,y+5*sign],1.5,0xc98750,.340);
          }
        }
        arrow(r,mark[0]+5,mark[1],w*.36*reach,C.teal);
      } else {
        arrow(r,mark[0],mark[1]-6,w*.32*reach,0xc98750);
        arrow(r,mark[0],mark[1]+5,w*.32*reach,C.teal);
      }
    }
  };
  make(lerp(267,180,mixIn),true);
  if(align&&mixIn>.13) make(lerp(466,340,mixIn),false);
  character(r,align?104:132,194,warp>.65?'check':'reach',6*(1-join));
}

function square(r,t){
  const cut=e(.80,2.91,t);
  const bend=26*e(4.23,6.86,t);
  const height=78;
  if(cut<.999) {
    const waste=surface(264,177,202,106,0,0,22);
    page(r,waste,{corner:false,z:.396});
    const q0=surface(264,177,155,height,0,0,22);
    for(const [a,b] of [[q0(0,0),q0(1,0)],[q0(1,0),q0(1,1)],[q0(1,1),q0(0,1)],[q0(0,1),q0(0,0)]])
      dashed(r,a,b,gold,12,.355);
  }
  if(cut>.02){
    const q=surface(264,177,155,height,bend,0,22);
    page(r,q,{bend,grains:1,corner:true,z:.377});
    if(t>3.83) {
      clamp(r,180,180,3*e(4.03,5.0,t));
      clamp(r,346,181,3*e(4.03,5.0,t));
    }
  }
  if(cut>.10&&cut<1){
    const scrap=e(1.25,3.04,t);
    for(const sign of [-1,1]){
      const side=surface(264+sign*(86+23*scrap),177+3*scrap,14,80,0,.22*sign*scrap,5);
      const trim=surface(264+26*scrap,177+sign*(44+13*scrap),152,9,0,.12*sign*scrap,15);
      polygon(r,rectPts(side,0,0,1,1),C.paperShade,.367);
      polygon(r,rectPts(trim,0,0,1,1),C.paperShade,.367);
    }
  }
  character(r,111,185,t<1.03?'inspect':t<2.9?'reach':t<3.82?'inspect':'grip',bend*.23);
}
function replace(r,t){
  bendScene(r,11.5);
  const p=e(.35,2.07,t);
  if(p>.005){
    const q=surface(lerp(80,261,p),lerp(229,221,p)-9*Math.sin(Math.PI*p),lerp(78,124,p),28,0,0,12);
    page(r,q,{corner:false,z:.328});
    if(p>.76) ray(r,261,207,3,C.gold);
  }
}
function ending(r,t){
  const opened=e(.33,2.44,t);
  const q=surface(269,172,186,80,0,0,24);
  if(opened<.85) {
    polygon(r,rectPts(q,0,0,1,1).map(([x,y])=>[x,y+6]),C.shadow,.418);
    polygon(r,rectPts(q,0,0,1,1),C.teal,.407,'bevel');
    tag(r,q,blue);
  }
  if(opened>.28) {
    book(r,268,173,opened);
    if(t>4.31) {
      const gain=e(4.31,5.56,t);
      const cover=surface(268,173,222,65,0,0,23);
      stroke(r,cover(.50,.94),cover(.50,.94-.88*gain),2,gold,.336);
      for(const u of [.57,.635,.70,.765])
        stroke(r,cover(u,.87),cover(u,.87-.73*gain),1.5,C.teal,.339);
    }
  }
  const pose=t<.92?'inspect':t<3.52?(Math.floor(t*9)%2?'walk-a':'walk-b'):t<4.3?'reach':'check';
  character(r,110+37*e(.92,3.52,t),188,pose,3);
}

export function drawChapter(r,beat,t,absolute){
  switch(beat.id){
    case 'hook': release(r,t); break;
    case 'where': case 'grain': grainScan(r,absolute-6.4166667); break;
    case 'arch': case 'bend': arch(r,t,beat.id==='bend'); break;
    case 'layout': cutting(r,0,false,t); break;
    case 'turn': cutting(r,e(.46,2.66,t),true,t); break;
    case 'result': cutting(r,1,false,t,Math.max(.001,e(.10,1.76,t))); break;
    case 'replay': replay(r,t); break;
    case 'endpaper': case 'moisture': brushScene(r,absolute-51.5,e(51.0,52.80,absolute),4.73); break;
    case 'cross': case 'match': layers(r,t,beat.id==='match'); break;
    case 'square': square(r,t); break;
    case 'retry': case 'compare': bendScene(r,Math.max(0,absolute-79.25)); break;
    case 'inconclusive': replace(r,t); break;
    case 'ending': ending(r,t); break;
  }
}
