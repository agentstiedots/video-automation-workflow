// Paper, node shadows and the selected-edge treatment come from the approved shot 05.
function createOntologyDrawing(g) {
  const paper = '#f4f1eb', ink = '#1e1b21', active = '#286f59';
  const colors = {dashboard:'#299b7b', order:'#4c7cbb', item:'#c97791', account:'#609375',
    identity:'#6696ab', ticket:'#aa829f', supplier:'#9577a8', plant:'#bb875b', line:'#299b7b'};
  function label(value,x,y,size,bold=false) {
    g.save();g.font=(bold?'680 ':'550 ')+size+'px "PingFang SC",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    const width=g.measureText(value).width;g.fillStyle=paper;g.fillRect(x-width/2-4,y-size*.55,width+8,size*1.1);
    g.fillStyle=bold?ink:'#5e5755';g.fillText(value,x,y);g.restore();
  }
  function node(x,y,type,name,focus=0,size=14,labelSize=24) {
    g.save();const half=size+2*focus;
    if(focus>0){g.save();g.globalAlpha*=focus;g.fillStyle='#fffdf8';g.fillRect(x-half-5,y-half-5,2*half+10,2*half+10);
      g.strokeStyle=active;g.lineWidth=2;g.strokeRect(x-half-5,y-half-5,2*half+10,2*half+10);g.restore();}
    g.fillStyle='#c4bfb7';g.fillRect(x-half+3,y-half+4,2*half,2*half);
    g.fillStyle=colors[type];g.fillRect(x-half,y-half,2*half,2*half);
    if(name)label(name,x,y+half+labelSize*.85+5,labelSize,focus>.4);g.restore();
  }
  function edge(x,y,xx,yy,progress=0,inset=19,startInset=inset) {
    const l=Math.hypot(xx-x,yy-y),dx=(xx-x)/l,dy=(yy-y)/l;
    const sx=x+dx*startInset,sy=y+dy*startInset;
    function arrow(f,color,width){if(f<=0)return;const ex=sx+(l-startInset-inset)*dx*f,ey=sy+(l-startInset-inset)*dy*f,w=width>2?10:7;
      g.strokeStyle=color;g.fillStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.stroke();
      g.beginPath();g.moveTo(ex,ey);g.lineTo(ex-w*dx+w*.43*dy,ey-w*dy-w*.43*dx);
      g.lineTo(ex-w*dx-w*.43*dy,ey-w*dy+w*.43*dx);g.closePath();g.fill();}
    g.save();arrow(1,'#aaa9a2',1.7);arrow(progress,active,3.8);g.restore();
  }
  function action(x,y,w,h,name,size=26){
    g.save();g.fillStyle='#bdb4a9';g.fillRect(x+4,y+5,w,h);g.fillStyle='#fffdf8';g.fillRect(x,y,w,h);
    g.strokeStyle=ink;g.lineWidth=2.2;g.strokeRect(x,y,w,h);g.fillStyle='#f66b17';g.fillRect(x,y,8,h);
    g.textAlign='left';g.textBaseline='middle';g.fillStyle='#9b4929';g.font='650 '+(size+6)+'px "PingFang SC",sans-serif';g.fillText('ƒ',x+18,y+h/2);
    g.fillStyle=ink;g.font='670 '+size+'px "PingFang SC",sans-serif';g.fillText(name,x+48,y+h/2);g.restore();
  }
  return {paper,colors,label,node,edge,action};
}
