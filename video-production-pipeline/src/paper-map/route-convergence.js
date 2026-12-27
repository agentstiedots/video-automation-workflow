// Perspective and blocking taken from v17 chapter 10. One start, two waypoints, one shared site.
function makePaperRouteConvergence(stage, data) {
  const {g,W,H,ink,paper,white,lime,pink,cyan,orange,pi,ramp,lerp,path,poly,ellipse,
         text,rect,local,paperGrain,cloud,hills,pine,factory,lake,star,runner,footShadow} = stage;
  const {graph} = stage;
  const zFactory=1150, zVendor=555;
  const xRoad=(z,side)=>side*296*Math.sin(pi*Math.max(0,Math.min(1,z/zFactory)))**1.12;
  function pill(c,x,y,label,col,maxSize=24) {
    g.save();g.font='630 '+maxSize+'px "PingFang SC",sans-serif';
    const w=g.measureText(label).width+27,h=maxSize+15;
    g.beginPath();g.roundRect(x-w/2,y-h,w,h,6);g.fillStyle=col;g.fill();g.strokeStyle=ink;g.lineWidth=1.65;g.stroke();
    text(label,x,y-10,maxSize,c,640,'center');g.restore();
  }
  function crate(x,y,k,col){
    local(x,y,k,()=>{poly([[-14,-3],[-2,-12],[13,-8],[4,1]],white,ink,1.3);
      poly([[-14,-3],[4,1],[4,12],[-14,7]],col,ink,1.3);poly([[4,1],[13,-8],[13,4],[4,12]],'#bcb4a5',ink,1.3);
      poly([[-7,-7],[7,-3],[10,-5]],null,ink,.9)});
  }
  function warehouse(x,y,k,high){
    local(x,y,k,()=>{
      poly([[-59,6],[-15,21],[72,3],[5,-13]],'#afa8a0',null);
      poly([[-55,-4],[-55,-37],[-7,-59],[28,-34],[28,12]],white,ink,1.8);
      poly([[28,12],[28,-34],[58,-44],[58,0]],high,ink,1.8);
      poly([[-8,-60],[19,-69],[61,-47],[28,-34]],high,ink,1.8);
      poly([[-36,0],[-36,-26],[1,-22],[1,7]],'#72747a',ink,1.3);
      for(let i=0;i<4;i++)poly([[-34,-23+i*6],[-2,-19+i*6]],null,white,1);
      crate(9,8,.74,high)
    })
  }
  function timings(t) {
    const zHero=lerp(-110,0,ramp(t,.10,2.56))+lerp(0,zVendor,ramp(t,3.58,6.48))+lerp(0,zFactory-zVendor-70,ramp(t,6.57,10.1));
    const sideIn=lerp(-178,0,ramp(t,.10,2.55));
    const xHero=zHero<0?sideIn:xRoad(zHero,-1);
    const descent=ramp(t,2.6,6.75), pull=ramp(t,10.12,12.05);
    const followZ=lerp(189,260,ramp(t,0,2.4))+zHero*.64*descent;
    return {zHero,xHero, focusZ:lerp(followZ,480,pull), focusX:lerp(xHero*.28*descent,0,pull),
      pitch:lerp(lerp(1.12,.365,descent),.87,pull),dist:lerp(lerp(1200,735,descent),1520,pull),
      screenX:lerp(626,482,pull),screenY:lerp(lerp(400,439,descent),343,pull),
      yaw:.09-.15*descent+.06*pull, pull};
  }
  function draw(t) {
    const cam=timings(t), cs=Math.cos(cam.pitch),sn=Math.sin(cam.pitch),cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw);
    function pr(x,z,h=0){
      const xx=x-cam.focusX,zz=z-cam.focusZ,l=xx*cy-zz*sy,f=zz*cy+xx*sy;
      const depth=cam.dist+f*cs-h*sn,scale=785/Math.max(78,depth);
      return [cam.screenX+l*scale,cam.screenY-(f*sn+h*cs)*scale,scale,depth]
    }
    rect(0,0,W,H,paper);
    function worldLine(points,color,width=1){const pp=points.map(([x,z,h=0])=>pr(x,z,h));if(pp.every(p=>p[3]>100))poly(pp,null,color,width)}
    // In the oblique shot, distant marks fade and nearby creases sweep below the runner.
    for(let x=-2300;x<=2300;x+=290){g.save();g.setLineDash([9,12,2,12]);worldLine([[x,-170],[x-110,4600]],'#c8c1b8',.85);g.restore()}
    for(let z=-160;z<4200;z+=270){g.save();g.setLineDash([12,11,2,11]);worldLine([[-2000,z],[2100,z+40]],'#c8c1b8',.7);g.restore()}
    const sideX=(z,side,delta=0)=>xRoad(z,side)+delta;
    function strip(side,z0,z1,offset,width,col,thick=0) {
      if(z1<=z0)return;
      const a=[],b=[],steps=Math.max(3,Math.ceil((z1-z0)/15));
      for(let i=0;i<=steps;i++){const z=lerp(z0,z1,i/steps);const p=pr(sideX(z,side,offset-width),z,thick),q=pr(sideX(z,side,offset+width),z,thick);if(p[3]>100&&q[3]>100){a.push(p);b.push(q)}}
      if(a.length>1)poly([...a,...b.reverse()],col,ink,1.35)
    }
    // In plan, four lookup links. Each has its own visibly traced piece of the road.
    for(const s of [-1,1]){
      strip(s,0,zFactory,0,28,s<0?'#d8bfda':'#a6c5cc',-5);strip(s,0,zFactory,0,27,'#eee9de');
      const first=zVendor*ramp(t,s<0?3.75:4.11,s<0?5.51:5.92),second=zVendor+(zFactory-zVendor)*ramp(t,6.60,9.67);
      const fail=data.impact?ramp(t,17.12,18.43):0, end=zFactory*(1-fail);
      if(first>0)strip(s,0,Math.min(end,first),0,27,lime);
      if(second>zVendor)strip(s,zVendor,Math.min(end,second),0,27,lime);
      for(let z=50;z<zFactory-20;z+=78){worldLine([[sideX(z,s,11),z],[sideX(z+17,s,11),z+17]],'#9c9b86',1)}
    }
    function addProp(z,cb){props.push({z,cb})}
    const props=[];
    for(let i=0;i<36;i++){
      const z=-70+i*88,x=(i%2?-1:1)*(480+(i*137%460));addProp(z,()=>{
        const [xx,yy,k,d]=pr(x,z);if(d<185||xx<-150||xx>1440||yy<-20||yy>798)return;
        if(i%8===0)hills(xx,yy,Math.min(1.55,k*1.06),white);
        else if(i%9===0)lake(xx,yy,k*.65);
        else pine(xx,yy,Math.min(1.3,k*.75),i%3===0?pink:i%3===1?cyan:'#dbe9ba')
      })
    }
    const pSite=pr(0,0);
    addProp(0,()=>{let [x,y,k]=pSite;
      if(t>2.55&&t<3.95){let seek=ramp(t,2.55,3.95);g.save();g.globalAlpha=1-seek;ellipse(x,y,(45+82*seek)*k,(12+35*seek)*k,null,orange,3);g.restore()}
      ellipse(x,y,40*k,10*k,white,ink,2);local(x,y,k*.9,()=>{poly([[-24,-3],[-24,-18],[23,-18],[23,-3]],'#c9c4b9');for(let j=0;j<3;j++)crate(-16+j*15,-24,.61,j===0?cyan:white)});
      if(t<5.6||cam.pull>.2){const reveal=t<5.6?1:cam.pull;g.save();g.globalAlpha=reveal;
        pill(ink,x,y+(cam.pull>.2?45:49),data.start,white,22);g.restore()}
    });
    for(const s of [-1,1]){
      const reveal=ramp(t,3.96+(s>0?.20:0),4.66+(s>0?.20:0));
      addProp(zVendor,()=>{const [x,y,k]=pr(xRoad(zVendor,s)+s*(s<0?124:72),zVendor);
        g.save();g.globalAlpha=.35+.65*reveal;
        warehouse(x,y,Math.min(1.53,k*(.8+reveal*.32)),s<0?pink:cyan);
        if(reveal>.01){g.globalAlpha=reveal;const off=s*(39+17*cam.pull);pill(ink,x+off,y+32,data.vendors[s<0?0:1],s<0?'#f3d3ee':'#d3eef8',22)}
        g.restore()
      });
    }
    addProp(zFactory,()=>{const [x,y,k]=pr(0,zFactory);const appear=ramp(t,6.68,9.55),reveal=ramp(t,9.02,9.76);
      g.save();g.globalAlpha=.36+.64*appear;factory(x,y,k*(1.10+.57*appear));
      if(reveal>0){g.globalAlpha=reveal;const warn=ramp(t,15.14,15.87);
        pill(ink,x,y-k*137-7,data.site,warn>.6?'#ffd19d':white,27)}
      if(data.impact && t>17.03){g.globalAlpha=ramp(t,17.03,17.27);local(x,y-22*k,k*.9,()=>{rect(-25,-19,50,32,ink);text(data.stopLabel || '停运',0,4,21,white,650,'center')})}
      g.restore()
    });
    // Goods move from the two suppliers to the same site; both streams stop together.
    for(const s of [-1,1]){
      const target=pr(0,zFactory),buildingScale=target[2]*1.67;
      const appear=ramp(t,s<0?6.60:6.73,s<0?6.85:6.98);
      const move=ramp(t,6.72+(s>0?.1:0),9.87),z=lerp(zVendor+12,zFactory-79,move);
      const dock=ramp(t,s<0?9.77:9.90,s<0?10.28:10.48), vanishing=ramp(t,s<0?10.00:10.18,s<0?10.28:10.48);
      if(appear>0&&vanishing<1)addProp(z-.3,()=>{
        let [x,y,k]=pr(xRoad(z,s),z);x=lerp(x,target[0]+36*buildingScale,dock);y=lerp(y-9*k,target[1]-10*buildingScale,dock);
        const boxScale=Math.min(k*(s<0?1.65:2.00),1.9)*appear;
        // The doorway progressively occludes each package as it moves across the threshold.
        g.save();g.beginPath();g.rect(x-22*boxScale,y-24*boxScale,44*boxScale*(1-vanishing),48*boxScale);g.clip();
        crate(x,y,boxScale,s<0?pink:cyan);g.restore();
      });
      if(data.impact && t>17.25){const zGate=795,xGate=xRoad(zGate,s);addProp(zGate,()=>{const [x,y,k]=pr(xGate,zGate),q=ramp(t,17.25,17.65);local(x,y,k*q,()=>{rect(-39,-16,78,12,'#f47b39');for(let i=0;i<5;i++)poly([[-35+i*15,-15],[-29+i*15,-15],[-35+i*15,-5],[-40+i*15,-5]],ink,null);rect(-34,-4,4,12,ink);rect(30,-4,4,12,ink)})})}
    }
    addProp(cam.zHero-.7,()=>{let [x,y,k]=pr(cam.xHero,cam.zHero);let sc=Math.min(2.68,Math.max(1.35,k*2.08));let go=(t>.15&&t<2.49)||(t>3.6&&t<6.54)||(t>6.65&&t<10.07);
      if(t>10){x-=ramp(t,10.0,10.57)*37}
      const jump=Math.max(0,Math.sin(pi*ramp(t,6.5,6.88)));
      footShadow(x,y,sc*7,jump);
      const pivot=ramp(t,2.46,2.89), squeeze=1-.18*Math.sin(pi*pivot);
      g.save();g.translate(x,y);g.scale(squeeze,1);runner(0,-jump*sc*11,sc,(cam.zHero+110+Math.abs(cam.xHero+178)*.32)/55,t<2.68?'side':t>15.4?'front':'back',jump,1,!go);g.restore()
    });
    props.sort((a,b)=>b.z-a.z).forEach(p=>p.cb());
    // Index card moves aside as the camera enters the source record.
    const topOver=1-ramp(t,3.53,4.06);
    if(topOver){g.save();g.globalAlpha=topOver;text(data.title,64,95,54,ink,700);
      text(t<2.48?(data.startHint || '从起点出发'):'已定位 '+data.start,68,145,27,ink,520);g.restore()}
    const vendorHead=ramp(t,3.95,4.35)*(1-ramp(t,9.35,9.85));
    if(vendorHead){g.save();g.globalAlpha=vendorHead;text(t<6.64?(data.waypointHint || '第一站 · 中转'):(data.siteHint || '第二站 · 共同地点'),60,90,40,ink,650);g.restore()}
    const pull=cam.pull;if(pull>.001){g.save();g.globalAlpha=pull;
      const xx=lerp(1420,1084,pull), yy=360;
      // The returned records can be read in the same notation as 05 while both physical supply routes stay visible.
      const gx=xx-29,q1=ramp(t,10.76,11.55),q2=ramp(t,11.48,12.21);
      if(q1>0){g.save();g.globalAlpha=pull*q1;
        rect(gx-185,61,370,206,graph.paper);
        graph.edge(gx-145,163,gx-8,99,q1,12);graph.edge(gx-145,163,gx-8,202,q1,12);
        graph.edge(gx-8,99,gx+138,163,q2,12);graph.edge(gx-8,202,gx+138,163,q2,12);
        graph.node(gx-145,163,'line',data.graphStart || data.start,q1,10,21);
        graph.node(gx-8,99,'supplier',data.vendors[0],q1,10,21);graph.node(gx-8,202,'supplier',data.vendors[1],q1,10,21);
        graph.node(gx+138,163,'plant',data.site,q2,10,21);g.restore();}

      if(t>11.45){const q=ramp(t,11.45,12.17);g.save();g.globalAlpha=q;const offsets=[[0,0],[-7,-6],[-14,-12],[-21,-18]];
        for(let j=0;j<4;j++){const [dx,dy]=offsets[j];local(xx+dx,yy+dy,1,()=>{poly([[-122,-67],[102,-67],[122,-46],[122,67],[-122,67]],j===3?white:'#e2ddd5',ink,1.4);
          if(j===3){poly([[100,-65],[100,-45],[120,-45]],'#e2dbd1',ink,1);text(data.receiptLabel || '查询回执',-93,-26,22,ink,580);
            text(data.receipt,-92,31,39,ink,690)}})}
        g.restore()}
      if(t>12.77){g.save();g.globalAlpha=ramp(t,12.77,13.19);text(data.execution || "",xx-18,yy+103,26,ink,610,'center');g.restore()}
      if(t>14.33){g.save();g.globalAlpha=ramp(t,14.33,15.05);text(data.impact&&t>=18.43?data.impact:data.finding,xx-16,yy+212,36,ink,680,'center');
        if(data.impact && t>=18.43){g.strokeStyle=orange;g.lineWidth=5;g.beginPath();g.moveTo(xx-112,yy+225);g.lineTo(xx+80,yy+225);g.stroke()}g.restore()}
      g.restore()}
  }
  return draw;
}
