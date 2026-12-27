import {e,rnd} from '../pixelcore-study/bindery.js';

const replayAt=.71;
const paper='#fff0d3';
const gold='#ffd293';
const mint='#cae6c2';
const ink='#293d34';
const sans='"PingFang SC","Hiragino Sans GB",sans-serif';
const rays=[[0,-43,6,21],[21,-27,6,6],[27,-33,6,6],[33,-39,6,6],[37,-9,18,6]];

export function openingClock(t){
  // Start on the outcome, then cut back to the existing synchronized release.
  return t<replayAt?3.8:t;
}

function label(ctx,text,x,y,color){
  ctx.font=`650 46px ${sans}`;
  const halfWidth=Math.max(96,ctx.measureText(text).width/2+26);
  ctx.fillStyle=ink;
  ctx.fillRect(x-halfWidth,y-43,2*halfWidth,62);
  ctx.fillStyle=color;
  ctx.fillRect(x-halfWidth,y+18,2*halfWidth,4);
  ctx.fillText(text,x,y);
}

function mark(ctx,x,y,length,color,raised){
  ctx.fillStyle=color;
  ctx.fillRect(x,y,length,6);
  if(raised){
    ctx.fillRect(x+length-6,y-34,6,34);
    ctx.fillRect(x+length-22,y-34,6,6);
    ctx.fillRect(x+length-14,y-42,22,6);
  }
}

export function drawOpening(ctx,bitmap,t,showText){
  const push=1-e(4.27,6.32,t);
  const crop=2*rnd(14*push);
  const left=rnd(crop*1.73),top=rnd(crop*.91);
  ctx.drawImage(bitmap,left,top,480-2*crop,270-crop*9/8,0,0,1920,1080);
  if(!showText) return;

  ctx.save();
  ctx.textAlign='center';
  const bridge=e(4.36,4.67,t);
  const shade=ctx.createLinearGradient(0,0,0,420);
  shade.addColorStop(0,'rgba(24,39,33,.83)');
  shade.addColorStop(.68,'rgba(24,39,33,.55)');
  shade.addColorStop(1,'rgba(24,39,33,0)');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,1920,420);

  ctx.globalAlpha=1-bridge;
  ctx.font=`700 66px ${sans}`;
  ctx.fillStyle=paper;
  ctx.fillText('同一张纸',960,154);
  ctx.font=`750 119px ${sans}`;
  ctx.fillStyle=gold;
  ctx.fillText('怎么只翘一本？',960,296);

  const states=t<replayAt?1:e(1.54,1.8,t);
  ctx.globalAlpha=states*(1-e(4.12,4.46,t));
  label(ctx,'摊平',615,889,mint);
  label(ctx,'翘起',1366,889,gold);
  mark(ctx,569,918,92,mint,false);
  mark(ctx,1320,918,92,gold,true);

  ctx.globalAlpha=Number(t>=replayAt)*(1-e(1.48,1.67,t));
  label(ctx,'两本一起松开',960,889,paper);

  const glance=e(2.95,3.12,t)*(1-e(3.61,4.10,t));
  ctx.globalAlpha=t<replayAt?1:glance;
  ctx.fillStyle='#ffe4a9';
  for(const [dx,dy,w,h] of rays) ctx.fillRect(1664+dx,409+dy,w,h);

  ctx.globalAlpha=bridge;
  ctx.font=`700 92px ${sans}`;
  ctx.fillStyle=paper;
  ctx.fillText('看看这张纸怎么裁',960,247);
  ctx.fillStyle=gold;
  const cutWidth=238*e(4.53,5.07,t);
  ctx.fillRect(960-cutWidth/2,273,cutWidth,5);
  ctx.restore();
}
