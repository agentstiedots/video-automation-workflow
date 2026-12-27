import timing from '../whole-film/timing-v7.json' with {type:'json'};
import {createApp,hexToLinear} from '../../../liu-dadan-pixelcore/04-motion/source/engine/pixelcore.js';
import {W,H,depth,workshop,e,rnd} from '../pixelcore-study/bindery.js';
import {drawChapter} from './scenes.js';
import {drawOpening,openingClock} from './opening.js';

const keyWords={
  hook:['同一张纸','只有右边'],where:['裁纸'],grain:['机制纸','纸纹'],
  arch:['拱顶','一条线'],bend:['平行','顺纹折'],layout:['同一张大纸','都一样'],
  turn:['右边','纸纹没动'],result:['摆正','沿着书脊','横过书脊'],
  replay:['沿着书脊','垂下来','书脊结构','摊多开'],
  endpaper:['上胶','精装书','封面和书芯','环衬'],moisture:['吸湿','胀得更多'],
  cross:['一横一竖','翘'],match:['同一个方向'],square:['正方形','相对的边'],
  retry:['九十度','再轻轻弯','别压出折痕'],compare:['差不多高','更省力','省力','沿着纸纹'],
  inconclusive:['差不多','换张纸'],ending:['多少克','裁完以后','书脊平行吗'],
};
const originalColor='#f9f0db', amber='#ffd298', mint='#c6e4c0', ice='#bbdce0';
const wide=1920,high=1080;
const view=document.querySelector('#view');
const canvas=document.querySelector('#composite');
const ctx=canvas.getContext('2d');
const bitmap=document.createElement('canvas');bitmap.width=W;bitmap.height=H;
const base=bitmap.getContext('2d');
const options=new URLSearchParams(location.search);
const showText=!options.has('clean');
const newOpening=options.has('hook');
let absolute=0;
let chapter=timing.beats[0];
const virtualCamera={x:0,y:0};
const environments=new Set(['endpaper','moisture','cross','match']);
function cueAt(t){
  const i=timing.captions.findIndex((c,index)=>t>=c.start&&t<Math.min(timing.captions[index+1]?.start??Infinity,c.end+.27));
  return i<0?null:timing.captions[i];
}
function lettering(cue,t){
  if(!cue)return;
  const words=keyWords[cue.section];
  const text=cue.text.replace(/[，。！？、；]$/,'');
  const hit=words.find(w=>text.includes(w));
  const offset=hit?text.indexOf(hit):text.length;
  const before=text.slice(0,offset),after=hit?text.slice(offset+hit.length):'';
  const color=environments.has(cue.section)?mint:amber;
  const inPhase=e(cue.start,cue.start+.105,t);
  ctx.save();
  ctx.translate(0,5*(1-inPhase));
  ctx.globalAlpha=.82+.18*inPhase;
  ctx.fillStyle='#e1b27d';ctx.fillRect(142,125,30,4);
  let size=77;
  ctx.font=`700 ${size}px "PingFang SC","Hiragino Sans GB",sans-serif`;
  const width=ctx.measureText(text).width;
  if(width>1640){
    size=Math.floor(size*1640/width);
    ctx.font=`700 ${size}px "PingFang SC","Hiragino Sans GB",sans-serif`;
  }
  const x=144,y=239;
  ctx.fillStyle=originalColor;ctx.fillText(before,x,y);
  if(hit){
    const bx=x+ctx.measureText(before).width;
    const bw=ctx.measureText(hit).width;
    ctx.fillStyle=color;ctx.fillText(hit,bx,y);
    ctx.fillStyle=originalColor;ctx.fillText(after,bx+bw,y);
    ctx.fillStyle=color;ctx.globalAlpha*=.64;
    ctx.fillRect(bx,254,bw*e(cue.start,cue.start+.35,t),4);
  }
  ctx.restore();
}
function captionLine(text,x,y,color=originalColor,size=47){
  ctx.save();
  ctx.font=`620 ${size}px "PingFang SC","Hiragino Sans GB",sans-serif`;
  ctx.textAlign='center';
  const w=ctx.measureText(text).width+39;
  ctx.fillStyle='rgba(24,38,29,.83)';
  ctx.fillRect((x*4)-w/2,y*4-size-5,w,size+23);
  ctx.fillStyle=color;
  ctx.fillText(text,x*4,y*4);
  ctx.restore();
}
function sceneText(id,t){
  if(id==='hook'||id==='replay') captionLine('动画示意',443,74,'#d3d6bd',32);
  if(id==='arch'&&t>3.2) captionLine('拱顶线',272,215,amber,42);
  if(id==='bend'&&t>3.64) captionLine('折痕沿纸纹',268,216,amber,44);
  if(id==='turn'&&t>=2.67) captionLine('90°',353,217,amber,65);
  if((id==='result'&&t>1.75)||(id==='replay'&&t<2.35)) {
    captionLine('沿着书脊',179,224,ice,45);
    captionLine('横过书脊',342,224,amber,45);
  }
  if(id==='endpaper'&&t>3.54) captionLine('环衬',231,206,mint,42);
  if(id==='moisture'&&t<1.2) captionLine('同材纸样',355,219,mint,42);
  if(id==='moisture'&&t>3.69) captionLine('原纸边',369,213,mint,36);
  if(id==='match'&&t>2.43){
    captionLine('纹向相交',180,224,amber,43);
    captionLine('纹向对齐',332,224,mint,43);
  }
  if(id==='retry'&&t>1.12&&t<2.26) captionLine('90°',367,206,amber,64);
  if(id==='compare'&&t>1.48){
    captionLine('第一次',186,225,originalColor,43);
    captionLine('转 90° 后',347,225,amber,43);
  }
  if(id==='ending'&&t>6.58) captionLine('新领域入门 02  ·  书籍装帧',256,230,amber,42);
}

const scene=app=>({
  camera:virtualCamera,
  enter(){
    app.setLayers(workshop());
    app.renderer.setEnvironment(depth.apply({palette:'bindery',
      sky:{top:[.053,.086,.065],bottom:[.14,.22,.16]},
      ambient:{near:[.82,.79,.66],far:[.69,.72,.61]},
      sun:{dir:[-.53,.57],color:hexToLinear(0xffdfae),intensity:.37,shadowStrength:.30,shadowLength:25},
      bloom:{threshold:.95,strength:.045,halo:0},lights:{dither:.012}}));
  },
  time(t){
    absolute=Math.max(0,Math.min(timing.duration-.0001,t));
    chapter=timing.beats.findLast(b=>absolute>=b.start);
    virtualCamera.x=rnd(4*e(0,46,absolute));
  },
  render(r){
    r.addLight({x:132,y:115,z:.44,color:hexToLinear(0xffdab0),intensity:.12,radius:200,kind:'point',soft:true});
    const localTime=absolute-chapter.start;
    drawChapter(r,chapter,newOpening&&chapter.id==='hook'?openingClock(localTime):localTime,absolute);
  },
});
const app=await createApp({canvas:view,width:W,height:H,seed:2027,rendererOptions:{depth:depth.depth},scenes:{main:scene},initial:'main'});
app.start();
app.renderer.setAutoQuality(false);
window.binderyFrame=async function(time){
  await window.__px.time(time);
  const rendered=app.renderer.capture('final');
  base.putImageData(new ImageData(new Uint8ClampedArray(rendered.data),W,H),0,0);
  ctx.imageSmoothingEnabled=false;
  if(newOpening&&chapter.id==='hook'){
    drawOpening(ctx,bitmap,absolute,showText);
    return;
  }
  ctx.drawImage(bitmap,0,0,wide,high);
  if(showText){
    lettering(cueAt(absolute),absolute);
    sceneText(chapter.id,absolute-chapter.start);
  }
};
if(!new URLSearchParams(location.search).has('capture')){
  const started=performance.now();
  async function playback(now){
    await window.binderyFrame(((now-started)/1000)%timing.duration);
    requestAnimationFrame(playback);
  }
  requestAnimationFrame(playback);
}
