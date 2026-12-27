// Shared scale, paper cuts, terrain and contact poses. Coordinates are 1280 × 720.
function createEpisodeWorld(canvas) {
  const stage=createPaperMapStage(canvas);
  const {g,ink,paper,white,cyan,lime,pink,orange,poly,path,ellipse,rect,text,local,ramp,lerp,pi,runner,footShadow,hills,pine,lake,cloud}=stage;
  const graph=createOntologyDrawing(g), gray='#776f69', shade='#c1b9ac', green='#286f59';
  function group(x,y,scale,angle,fn){
    g.save();
    try {g.translate(x,y);g.rotate(angle);g.scale(scale,scale);fn();}
    finally {g.restore();}
  }
  function alpha(v,fn){
    if(v<=0)return;
    g.save();
    try {g.globalAlpha*=v;fn();}
    finally {g.restore();}
  }
  function paperShape(points,fill=white,depth=7){
    poly(points.map(([x,y])=>[x+depth*.75,y+depth]),shade,null);
    poly(points,fill,ink,2);
  }
  function sheet(x,y,w,h,fill=white){
    paperShape([[x,y],[x+w-17,y],[x+w,y+18],[x+w,y+h],[x,y+h]]);
    if(fill!==white)poly([[x,y],[x+w-17,y],[x+w,y+18],[x+w,y+h],[x,y+h]],fill,ink,2);
    poly([[x+w-17,y+2],[x+w-17,y+18],[x+w-2,y+18]],'#e3ded4',ink,1.3);
  }
  function strip(points,color,width){
    for(const [c,s] of [[ink,width+3],[color,width]]){g.strokeStyle=c;g.lineWidth=s;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
  }
  function lettering(str,x,y,size,align='left',color=ink,weight=650){text(str,x,y,size,color,weight,align)}
  function actor(x,y,scale,distance,opt={}){
    const h=opt.hop||0;footShadow(x,y,scale*7,h);runner(x,y-h*scale*17,scale,distance/58,opt.face||'side',h,opt.dir||1,opt.stop||false,opt.reach||0);
  }
  function terrain(cam=0,mode=0){
    rect(0,0,1280,720,paper);
    const y=mode===1?260:mode===2?112:158;
    g.save();g.setLineDash([3,11]);
    for(let i=-2;i<10;i++){const x=i*208-cam*.32;poly([[x+120,y],[x-80,720]],null,'#cbc4bb',1)}
    for(let i=0;i<5;i++){const h=y+42+i*i*32;poly([[-10,h+12],[1290,h-9]],null,'#c9c2b7',1)}
    g.restore();
    const offset=cam*.12;
    hills(1132-offset,y+21,.69,white);hills(1195-offset,y+20,.35,white);
    hills(24-offset*.3,y+32,.38,white);cloud(1003-offset*.6,y-69,.28);cloud(132-offset*.3,y-46,.18,true);
    pine(1195-cam*.27,518,.72,cyan);pine(1216-cam*.27,512,.48,white);pine(49-cam*.06,584,.63,pink);
    for(let i=0;i<10;i++){const x=((i*167-cam*.36)%1440+1440)%1440-70,z=334+(i*71)%257;
      poly([[x,z],[x+5,z-2],[x+11,z]],null,'#afa9a4',.9)}
  }
  function ticket(x,y,w,h,accent,small,big){
    const pts=[[0,0],[w,0],[w,h-7]];for(let i=0;i<12;i++)pts.push([w-(i+.5)*w/12,h],[w-(i+1)*w/12,h-6]);
    group(x,y,1,0,()=>{paperShape(pts);rect(12,12,7,h-32,accent);lettering(small,34,39,23,'left',gray,550);lettering(big,34,h-29,big.length>9?29:40)});
  }
  function book(x,y,k,open,title='README'){
    group(x,y,k,-.045,()=>{
      const w=150,h=146,spread=13+open*128;
      paperShape([[-spread,8],[-5,-8],[w,-5],[w+4,h],[2,h+12],[-spread,h+21]],lime,8);
      poly([[-spread+4,2],[-2,-14],[0,h+4],[-spread+4,h+15]],white,ink,2);
      poly([[0,-14],[w-5,-12],[w-5,h-3],[0,h+4]],white,ink,2);
      if(open>.3){for(let i=0;i<5;i++)poly([[-spread+18,28+18*i],[-14,17+18*i]],null,'#8e8780',2);}
      lettering(title,14,34,28);for(let i=0;i<4;i++)rect(16,56+i*16,112-i%3*14,2,'#817870');
      poly([[w-44,-11],[w-26,-11],[w-26,21],[w-35,14],[w-44,20]],pink,ink,1.4);
    });
  }
  function miniGraph(x,y,k,t){
    group(x,y,k,0,()=>{for(const [ax,ay,bx,by] of [[0,46,118,0],[118,0,230,54],[118,0,158,-83],[230,54,291,-35]])graph.edge(ax,ay,bx,by,t,12);
      graph.node(0,46,'dashboard','',1,15);graph.node(118,0,'order','',1,17);graph.node(230,54,'supplier','',t,14);
      graph.node(158,-83,'item','',0,10);graph.node(291,-35,'plant','',0,11)});
  }
  function wheel(x,y,r,theta,color){
    ellipse(x+4,y+6,r,r,shade);ellipse(x,y,r,r,color,ink,2);
    for(let i=0;i<5;i++){let a=theta+i*2*pi/5;poly([[x+Math.cos(a)*r*.28,y+Math.sin(a)*r*.28],[x+Math.cos(a)*r*.79,y+Math.sin(a)*r*.79]],null,ink,2)}
    ellipse(x,y,r*.19,r*.19,white,ink,1.4);
  }
  function parcel(x,y,k,color){
    group(x,y,k,0,()=>{poly([[-26,-28],[12,-35],[32,-23],[-6,-15]],white,ink,2);
      poly([[-26,-28],[-6,-15],[-6,11],[-26,-3]],color,ink,2);
      poly([[-6,-15],[32,-23],[32,3],[-6,11]],white,ink,2);
      poly([[-16,-31],[21,-19],[21,-8]],null,'#86837d',3)});
  }
  function sign(x,y,msg,color=white,size=26){
    g.save();g.font='650 '+size+'px "PingFang SC"';let w=g.measureText(msg).width+34;
    poly([[x-2,y],[x+2,y],[x+2,y+28],[x-2,y+28]],ink,ink,1);
    paperShape([[x-w/2,y-size-9],[x+w/2,y-size-9],[x+w/2,y+7],[x-w/2,y+7]],color,4);
    lettering(msg,x,y,size,'center');g.restore();
  }
  function heading(title,sub=''){
    lettering(title,69,105,52);if(sub)lettering(sub,72,148,25,'left',gray,540);
  }
  function cut(t,start,duration,from,to){
    if(t<start){from();return}if(t>=start+duration){to();return}
    from();g.save();g.beginPath();let u=ramp(t,start,start+duration);
    g.moveTo(-160,0);g.lineTo(1490*u-160,0);g.lineTo(1490*u,720);g.lineTo(-160,720);g.closePath();g.clip();to();g.restore();
    poly([[1490*u-160,0],[1490*u,720]],null,ink,2.6);
  }
  return {...stage,graph,gray,shade,green,group,alpha,paperShape,sheet,strip,lettering,actor,terrain,ticket,book,miniGraph,wheel,parcel,sign,heading,cut};
}
