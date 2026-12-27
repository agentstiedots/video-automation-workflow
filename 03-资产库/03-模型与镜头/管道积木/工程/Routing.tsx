// 从 Foundry 管道的 PipelinePlan 提取。用同一进度驱动路径和数据，坐标在父级 SVG 内。
import React from 'react';
type Point = readonly [number,number];

export function pathPoint(points:Point[],t:number):Point {
  if (!points.length) throw Error('至少提供一个坐标');
  if (t <= 0) return points[0];
  if (t >= 1) return points[points.length-1];
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
  let target=lengths.reduce((a,b)=>a+b,0)*t;
  for(let i=0;i<lengths.length;i++){
    if(!lengths[i]) continue;
    if(target<=lengths[i]){
      const [x,y]=points[i], [x2,y2]=points[i+1], k=target/lengths[i];
      return [x+(x2-x)*k,y+(y2-y)*k];
    }
    target-=lengths[i];
  }
  return points[points.length-1];
}
export function Flow({points,color,amount}:{points:Point[];color:string;amount:number}) {
  const d=points.map(p=>p.join(',')).join(' ');
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <polyline points={d} stroke="#f4f7fb" strokeWidth="9" opacity=".86"/>
    <polyline points={d} stroke="#839aae" strokeWidth="2" opacity=".68"/>
    <polyline points={d} stroke={color} strokeWidth="3.2" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1-amount} opacity={amount>.001?1:0}/>
  </g>;
}
export function Tile({point,label,value,wide=true,tone='blue',alpha=1}:{point:Point;label:string;value:string;wide?:boolean;tone?:'blue'|'violet'|'hot'|'teal';alpha?:number}) {
  const set={blue:['#e4effd','#7397bd','#23486f'],violet:['#eee6fb','#9d8bbc','#4f3678'],hot:['#ffeadc','#cc946d','#853807'],teal:['#dff4ea','#76ab99','#165d4e']}[tone];
  const w=wide?199:75,h=wide?60:93;
  return <g transform={`translate(${point.join(' ')})`} opacity={alpha}>
    <rect x="3" y="5" width={w} height={h} rx="3" fill="#10263b" opacity=".36"/>
    <rect width={w} height={h} rx="2.5" fill={set[0]} stroke={set[1]} strokeWidth="1.8"/>
    <path d={`M4 5H${w-4}`} stroke="#fff" opacity=".85" strokeWidth="2"/>
    <text x={wide?12:w/2} y={wide?37:31} fontSize={wide?26:22} textAnchor={wide?'start':'middle'} fontWeight="800" fill={set[2]}>{label}</text>
    <text x={wide?w-10:w/2} y={wide?40:71} fontSize={wide?30:29} textAnchor={wide?'end':'middle'} fontWeight="800" fill={set[2]}>{value}</text>
  </g>;
}
