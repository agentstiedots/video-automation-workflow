'use strict';
const surface=document.querySelector('#actor');
const stage=createPaperMapStage(surface);
const {g,runner,path,ellipse,text,smo}=stage;
g.setTransform(3,0,0,3,0,0);
function rect(x,y,w,h,r,fill,stroke) {
  g.beginPath();
  g.roundRect(x,y,w,h,r);
  g.fillStyle=fill;
  g.fill();
  if (stroke) {
    g.lineWidth=1;
    g.strokeStyle=stroke;
    g.stroke();
  }
}
const actionTracks={
  before:[{f:85,s:'点开商机',kind:'miss',code:'01'}],
  after:[{f:145,s:'点开商机',kind:'open',code:'01'},{f:316,s:'保存跟进',kind:'save',code:'02'},{f:391,s:'重开客户页',kind:'reopen',code:'03'}]
};
const tBetween=(f,a,b)=>smo((f-a)/(b-a));
function drawCursor(x,y,r) {
  g.save();
  g.translate(x,y);
  g.scale(1-.11*r,1-.11*r);
  path('M0 0L4 23L10 17L15 23L18 21L13 15L22 13Z','#2a213d','#fff',1.8);
  g.restore();
}
function pulse(x,y,f,ok=true) {
  if(!Number.isFinite(x)||f<0||f>17) return;
  const t=f/17;
  g.save();
  g.beginPath();
  g.arc(x,y,6+t*24,0,Math.PI*2);
  g.strokeStyle=ok?'#8057cb':'#d88b71';
  g.globalAlpha=(1-t)*.88;
  g.lineWidth=2.4;
  g.stroke();
  g.restore();
}
function trackName(s,code,confirmed) {
  rect(1085,528,162,63,12,'#29233d','#706080',1);
  text(confirmed ? '✓' : code,1102,549,13,'#d4bdfb',720);
  text(s,1102,574,18,'#fff0fe',710);
}
function pad(x,y,pressed,carrying) {
  rect(x-22,y+5,52,19,8,'#211832','#6e597f',1);
  rect(x-20,y+(pressed?5:0),48,13,6,pressed?'#f5c3ec':'#bba3de',pressed?'#ffe3f8':'#e2cbf4',1);
  if(carrying) {
    g.save();
    rect(x+7,y-20,20,16,2,'#ffe1b9','#9a674b',1);
    rect(x+11,y-15,12,1,0,'#b28163');
    rect(x+11,y-10,9,1,0,'#b28163');
    g.restore();
  }
}
function actorAt(mode,f,x,y,pointer,pulseAt) {
  g.clearRect(0,0,1280,720);
  const history=actionTracks[mode];
  const active=history.find(item=>f>=item.f-42&&f<=item.f+24);
  const last=[...history].reverse().find(item=>f>=item.f);
  const read=mode==='after'&&f>=392;
  const beat=active ? f-active.f : 999;
  const approaching=beat>=-29&&beat<-12;
  const retreating=beat>=-42&&beat<-29;
  const moving=approaching||retreating;
  const characterX=1162 + (retreating ? 45*tBetween(beat,-42,-29) : approaching ? 45*(1-tBetween(beat,-29,-12)) : 0);
  const press=beat>=0 && beat<=5;
  const ready=beat>=-12&&beat<0;
  const carrying=mode==='after'&&f>=267&&f<316;
  const confirmation=read&&f>=404&&f<423 ? Math.sin(Math.PI*(f-404)/19)*15 : 0;
  const pose=moving ? false : press?'tap':ready?'ready':carrying?'carry':beat>5&&beat<=23||read?'aim':'read';
  const foot=499;
  g.save();
  ellipse(characterX,foot+2,47,7,'#1611267b');
  runner(characterX,foot-confirmation,4,moving?(beat+42)*.074:0,read&&f>=423?'front':'side',confirmation/25,retreating?1:-1,pose);
  g.restore();
  const keyX=1120;
  if(!read || f<=414) pad(keyX,foot-74,press,carrying);
  if(read&&f>=404) {
    trackName('重开后读回','03',true);
    const shown=tBetween(f,417,435);
    const note=document.body.dataset.readback==='true' ?
      document.querySelector('.rd-history li:first-child strong')?.textContent : '';
    if(shown>0&&note) {
      g.save();
      g.globalAlpha=shown;
      g.translate(0,9*(1-shown));
      rect(1083,181,166,64,8,'#29263a','#6a7580');
      text('回读原文',1095,201,13,'#d0ddd7',620);
      text(note,1095,227,18,'#ebfaee',690);
      g.restore();
    }
  }
  else if(active) trackName(active.s,active.code,false);
  else if(last) trackName(last.kind==='miss'?'入口未响应':last.kind==='open'?'商机详情已打开':'跟进已保存',last.code,last.kind!=='miss');
  else trackName('核对工作台','',false);
  if(pointer) drawCursor(x,y,active&&press?1:0);
  if(pulseAt) pulse(pulseAt.x,pulseAt.y,f-pulseAt.f,mode==='after');

}
window.drawActor=actorAt;
