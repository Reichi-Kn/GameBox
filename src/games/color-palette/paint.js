// Original, lightweight 2-D paint simulation in normalized palette coordinates.
// Paint marks stay on the board; only nearby marks are displaced by a stroke.
export const W=360,H=240;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rgb=(c)=>'rgb('+c.map(x=>Math.round(clamp(x,0,255))).join(',')+')';
export const copyPaint=marks=>marks.map(m=>({...m,color:[...m.color]}));
export function addDrop(marks,color){
  const index=marks.length;
  const cx=index?180+Math.cos(index*2.39996)*53:180;
  const cy=index?120+Math.sin(index*2.39996)*42:120;
  // Multiple overlapping marks create a single organic, deformable dab.
  for(let i=0;i<6;i++){
    const a=i*2.39996,r=i?8+2*i:0;
    marks.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,rx:18+i*.75,ry:15+i*.6,
      angle:a,color:[...color],shine:i===1||i===4});
  }
  // Bound the rendering cost in long sessions.
  if(marks.length>150)marks.splice(0,6);
}
export function shrinkPaint(marks){
  if(!marks.length)return;
  const cx=marks.reduce((a,m)=>a+m.x,0)/marks.length,cy=marks.reduce((a,m)=>a+m.y,0)/marks.length;
  const s=Math.SQRT1_2;
  marks.forEach(m=>{m.x=lerp(cx,m.x,s);m.y=lerp(cy,m.y,s);m.rx=Math.max(2,m.rx*s);m.ry=Math.max(2,m.ry*s);});
}
export function stirPaint(marks,from,to,target,progress){
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
  if(d<.1||!marks.length)return progress;
  const steps=Math.min(16,Math.max(1,Math.ceil(d/8))),step=d/steps;
  const angle=Math.atan2(dy,dx);
  for(let k=1;k<=steps;k++){
    const x=lerp(from.x,to.x,k/steps),y=lerp(from.y,to.y,k/steps);
    let touched=false;
    for(const m of marks){
      const dist=Math.hypot(x-m.x,y-m.y),range=48+Math.max(m.rx,m.ry)*.25;
      if(dist>=range)continue;
      touched=true;
      const pull=(1-dist/range)*.34;
      m.x=clamp(m.x+dx/steps*pull,22,W-22);
      m.y=clamp(m.y+dy/steps*pull,22,H-22);
      m.angle=lerp(m.angle,angle,.22);
      m.rx=lerp(m.rx,Math.min(32,16+step*1.3),.055);
      m.ry=lerp(m.ry,12,.055);
      m.color=m.color.map((v,i)=>lerp(v,target[i],.045+pull*.16));
    }
    if(touched){
      progress=Math.min(1,progress+step/510);
      // Color slowly spreads through the paint already present.
      const spread=.006+progress*.035;
      marks.forEach(m=>{m.color=m.color.map((v,i)=>lerp(v,target[i],spread));});
    }
  }
  if(progress>=1)marks.forEach(m=>{m.color=[...target];});
  return progress;
}
export function finishPaint(marks,target){marks.forEach(m=>{m.color=[...target];});}
export function drawPaint(canvas,marks,cursor){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.clearRect(0,0,W,H);
  const ellipse=m=>{ctx.beginPath();ctx.ellipse(m.x,m.y,m.rx,m.ry,m.angle,0,Math.PI*2);};
  // A soft outline under the whole continuous paint shape.
  ctx.save();ctx.fillStyle='#51445a16';ctx.translate(1.5,3);ctx.filter='blur(2px)';
  marks.forEach(m=>{ellipse(m);ctx.fill();});ctx.restore();
  marks.forEach(m=>{ellipse(m);ctx.fillStyle=rgb(m.color);ctx.fill();});
  // Low-contrast, elongated sheen depicts the direction of the smear.
  for(const m of marks){
    if(!m.shine)continue;
    ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.angle);
    const g=ctx.createLinearGradient(0,-m.ry*.7,0,m.ry*.7);
    g.addColorStop(0,'rgba(255,255,255,.30)');g.addColorStop(.45,'rgba(255,255,255,.03)');g.addColorStop(1,'rgba(0,0,0,.12)');
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,m.rx*.88,m.ry*.72,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.36)';ctx.lineWidth=1.7;ctx.lineCap='round';
    ctx.beginPath();ctx.ellipse(-m.rx*.1,-m.ry*.2,m.rx*.60,m.ry*.47,0,3.6,5.15);ctx.stroke();ctx.restore();
  }
  // A translucent original circular mixing cursor, not a copied knife asset.
  if(cursor){
    ctx.save();ctx.beginPath();ctx.arc(cursor.x,cursor.y,17,0,Math.PI*2);
    ctx.fillStyle='#ffffff18';ctx.fill();ctx.strokeStyle='#ffffffce';ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.arc(cursor.x,cursor.y,19,0,Math.PI*2);ctx.strokeStyle='#55456355';ctx.lineWidth=1;ctx.stroke();ctx.restore();
  }
}
