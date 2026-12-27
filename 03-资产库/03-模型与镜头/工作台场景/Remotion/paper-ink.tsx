import React, {useLayoutEffect,useRef} from 'react';


export const notebook = {
  ink:'#263d46', light:'#fff8e8', face:'#f5ecd5', body:'#f9f1df',
  muted:'#566367', blue:'#284b68', red:'#9b493a', rust:'#876136', line:'#8f8e7e',
};

export function pencilWash(color:string) {
  return `repeating-linear-gradient(-23deg, transparent 0 2px,#263d4610 2px 3px,transparent 3px 5px), ${color}`;
}

function noise(index:number,seed:number) {
  return ((Math.sin((index+1)*12.9898+seed*78.233)*43758.5453)%1+1)%1;
}

export function InkEdge({
  width,height,seed=1,color=notebook.ink,
}:{width:number,height:number,seed?:number,color?:string}) {
  const vertices=[[9,5],[width-8,6],[width-4,14],[width-5,height-10],[width-13,height-5],[13,height-6],[5,height-14],[4,14]];
  return <svg aria-hidden width={width} height={height} viewBox={`0 0 ${width} ${height}`}
    style={{position:'absolute',left:0,top:0,width,height,pointerEvents:'none'}}>
    {[0,1].map(pass=>{
      const points=vertices.flatMap(([x,y],edge)=>{
        const [u,v]=vertices[(edge+1)%vertices.length];
        const count=Math.max(2,Math.ceil(Math.hypot(u-x,v-y)/47));
        return Array.from({length:count},(_,i)=>{
          const t=i/count;
          const grain=edge*100+i+pass*1109;
          const wiggle=pass?2.7:2.2;
          const px=x+(u-x)*t+(noise(grain,seed)-.5)*wiggle;
          const py=y+(v-y)*t+(noise(grain+44,seed)-.5)*wiggle;
          return `${px.toFixed(2)},${py.toFixed(2)}`;
        });
      });
      return <polygon key={pass} points={points.join(' ')} fill="none" stroke={color}
        strokeWidth={pass?1.1:2.6} strokeOpacity={pass?.26:.77} strokeLinejoin="round" strokeLinecap="round"/>;
    })}
  </svg>;
}

export function PencilCircle({progress}:{progress:number}) {
  const layer=useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>{
    const ctx=layer.current?.getContext('2d');
    if(!ctx) return;
    ctx.clearRect(0,0,210,129);
    ctx.strokeStyle='#2b566d';
    ctx.lineCap='round';
    const end=Math.round(progress*53);
    for(let line=0;line<2;line++){
      ctx.beginPath();
      for(let i=0;i<end;i++){
        const t=i/52*2*Math.PI-.82;
        const x=105+(96-4*line)*Math.cos(t)+noise(i,line+9)*3;
        const y=63+(51-3*line)*Math.sin(t)-.09*(x-105)+noise(i,line+11)*2;
        if(i===0) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.lineWidth=line?1.6:3.7;
      ctx.globalAlpha=line?.29:.83;
      ctx.stroke();
    }
  },[progress]);
  return <canvas aria-hidden ref={layer} width={210} height={129}
    style={{position:'absolute',left:147,top:53,width:210,height:129,pointerEvents:'none'}}/>;
}
