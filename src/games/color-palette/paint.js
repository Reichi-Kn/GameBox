import {createSurface,renderSurface} from './surface.js';
// Original, lightweight 2-D paint simulation in normalized palette coordinates.
// Paint marks stay on the board; only nearby marks are displaced by a stroke.
export const W=360,H=240;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
export const copyPaint=marks=>marks.map(m=>({...m,color:[...m.color]}));
export function addDrop(marks,color){
  const index=marks.length;
  const cx=index?180+Math.cos(index*2.39996)*65:180;
  const cy=index?120+Math.sin(index*2.39996)*55:120;
  // Multiple overlapping marks create a single organic, deformable dab.
  for(let i=0;i<6;i++){
    const a=i*2.39996,r=i?4+1.3*i:0;
    const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
    marks.push({x,y,anchorX:x,anchorY:y,rx:18+i*.75,ry:15+i*.6,
      angle:a,color:[...color],blend:0});
  }
  // Bound the rendering cost in long sessions.
  if(marks.length>150)marks.splice(0,6);
}
export function shrinkPaint(marks){
  if(!marks.length)return;
  const cx=marks.reduce((a,m)=>a+m.x,0)/marks.length,cy=marks.reduce((a,m)=>a+m.y,0)/marks.length;
  const s=Math.SQRT1_2;
  marks.forEach(m=>{m.x=lerp(cx,m.x,s);m.y=lerp(cy,m.y,s);m.anchorX=lerp(cx,m.anchorX,s);m.anchorY=lerp(cy,m.anchorY,s);m.rx=Math.max(2,m.rx*s);m.ry=Math.max(2,m.ry*s);});
}
// A long, gently worked stroke is required; stationary contact never mixes.
const MIX_DISTANCE=1550;
export function stirPaint(marks,from,to,target,progress){
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
  if(d<.1||!marks.length)return progress;
  const steps=Math.max(1,Math.ceil(d/6)),step=d/steps;
  const angle=Math.atan2(dy,dx);
  for(let k=1;k<=steps;k++){
    const x=lerp(from.x,to.x,k/steps),y=lerp(from.y,to.y,k/steps);
    let touched=false;
    for(const m of marks){
      const dist=Math.hypot(x-m.x,y-m.y),range=38+Math.max(m.rx,m.ry)*.35;
      if(dist>=range)continue;
      touched=true;
      const weight=1-dist/range;
      // A sticky paint body moves only a small fraction of the finger travel.
      const pull=weight*.065;
      m.x=clamp(m.x+dx/steps*pull,22,W-22);
      m.y=clamp(m.y+dy/steps*pull,22,H-22);
      const offsetX=m.x-m.anchorX,offsetY=m.y-m.anchorY;
      const drift=Math.hypot(offsetX,offsetY),limit=13;
      if(drift>limit){m.x=m.anchorX+offsetX*limit/drift;m.y=m.anchorY+offsetY*limit/drift;}
      m.angle=lerp(m.angle,angle,Math.min(.08,step*.012*weight));
      m.rx=lerp(m.rx,Math.min(27,18+step*.55),.018*weight);
      m.ry=lerp(m.ry,16,.012*weight);
      // The part actually under the finger changes first.
      const rate=1-Math.exp(-step*weight*.0020);
      m.color=m.color.map((v,i)=>lerp(v,target[i],rate));
      m.blend=lerp(m.blend,1,rate);
    }
    if(touched){
      progress=Math.min(1,progress+step/MIX_DISTANCE);
      // Gradual diffusion only takes place during a moving, contacting stroke.
      // Increase it late in the process to avoid a sudden final color change.
      const spread=1-Math.exp(-step*(.00035+.0085*progress**4));
      for(const m of marks){
        m.color=m.color.map((v,i)=>lerp(v,target[i],spread));
        m.blend=lerp(m.blend,1,spread);
      }
    }
  }
  if(progress>=1)finishPaint(marks,target);
  return progress;
}
export function finishPaint(marks,target){marks.forEach(m=>{m.color=[...target];m.blend=1;});}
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
