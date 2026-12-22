import {createSurface,renderSurface} from './surface.js';
// Original, lightweight 2-D paint simulation in normalized palette coordinates.
// Paint marks stay on the board; only nearby marks are displaced by a stroke.
export const W=360,H=240;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
export const copyPaint=marks=>marks.map(m=>({...m,color:[...m.color]}));
export function addDrop(marks,color){
  const index=marks.length;
  const cx=index?180+Math.cos(index*2.39996)*36:180;
  const cy=index?120+Math.sin(index*2.39996)*31:120;
  // Multiple overlapping marks create a single organic, deformable dab.
  for(let i=0;i<6;i++){
    const a=i*2.39996,r=i?4+1.3*i:0;
    marks.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,rx:18+i*.75,ry:15+i*.6,
      angle:a,color:[...color]});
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
      const pull=(1-dist/range)*.26;
      m.x=clamp(m.x+dx/steps*pull,22,W-22);
      m.y=clamp(m.y+dy/steps*pull,22,H-22);
      m.angle=lerp(m.angle,angle,.22);
      m.rx=lerp(m.rx,Math.min(32,16+step*1.3),.055);
      m.ry=lerp(m.ry,16,.055);
      m.color=m.color.map((v,i)=>lerp(v,target[i],.045+pull*.16));
    }
    if(touched){
      progress=Math.min(1,progress+step/510);
      // Color slowly spreads through the paint already present.
      const spread=.006+progress*.035;
      const cx=marks.reduce((sum,m)=>sum+m.x,0)/marks.length;
      const cy=marks.reduce((sum,m)=>sum+m.y,0)/marks.length;
      const radius=Math.min(66,29+Math.sqrt(marks.length)*5);
      marks.forEach(m=>{
        m.color=m.color.map((v,i)=>lerp(v,target[i],spread));
        // Surface tension resists isolated specks and keeps the body coherent.
        const dx=m.x-cx,dy=m.y-cy,dist=Math.hypot(dx,dy);
        if(dist>radius){const tension=.045*(1-radius/dist);m.x-=dx*tension;m.y-=dy*tension;}
      });
    }
  }
  if(progress>=1)marks.forEach(m=>{m.color=[...target];});
  return progress;
}
export function finishPaint(marks,target){marks.forEach(m=>{m.color=[...target];});}
const buffers=new WeakMap();
export function drawPaint(canvas,marks,cursor){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  let caches=buffers.get(canvas);
  if(!caches){caches={};buffers.set(canvas,caches);}
  const quality=cursor?'interactive':'rest';
  let cache=caches[quality];
  if(!cache){
    const field=cursor?createSurface(360,240):createSurface(),sheet=document.createElement('canvas');
    sheet.width=field.width;sheet.height=field.height;
    const painter=sheet.getContext('2d'),pixels=painter.createImageData(sheet.width,sheet.height);
    cache={field,sheet,painter,pixels};caches[quality]=cache;
  }
  const {field,sheet,painter,pixels}=cache;
  renderSurface(marks,field);pixels.data.set(field.rgba);painter.putImageData(pixels,0,0);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.clearRect(0,0,W,H);
  ctx.save();ctx.shadowColor='rgba(39,30,48,.22)';ctx.shadowBlur=canvas.height*.018;
  ctx.shadowOffsetY=canvas.height*.013;ctx.shadowOffsetX=canvas.width*.003;
  ctx.drawImage(sheet,0,0,W,H);ctx.restore();
  if(cursor){
    ctx.save();ctx.beginPath();ctx.arc(cursor.x,cursor.y,13,0,Math.PI*2);
    ctx.fillStyle='#ffffff12';ctx.fill();ctx.strokeStyle='#ffffffce';ctx.lineWidth=1.5;ctx.stroke();
    ctx.beginPath();ctx.arc(cursor.x,cursor.y,14.5,0,Math.PI*2);ctx.strokeStyle='#55456355';ctx.lineWidth=1;ctx.stroke();ctx.restore();
  }
}
