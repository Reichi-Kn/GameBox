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
  // A squeezed tube leaves a compact, curled ribbon with a tapered end,
  // instead of a symmetric liquid droplet. The marks are hidden geometry.
  const ribbon=[
    [-9,9,16,13,.15],[-13,-3,16,12,-1.03],
    [-2,-10,16,11,-.32],[11,-4,14,11,.55],
    [13,8,12,9,1.6],[21,-13,8,4.8,-.76]
  ];
  const rotation=.27*Math.sin(index*1.31);
  const co=Math.cos(rotation),si=Math.sin(rotation);
  for(const [ox,oy,rx,ry,a] of ribbon){
    const x=cx+ox*co-oy*si,y=cy+ox*si+oy*co;
    marks.push({x,y,anchorX:x,anchorY:y,rx,ry,angle:a+rotation,
      color:[...color],blend:0,mass:1/6,stretch:0,baseRX:rx,baseRY:ry});
  }
  // Bound the rendering cost in long sessions.
  if(marks.length>150)marks.splice(0,6);
}
export function shrinkPaint(marks){
  if(!marks.length)return;
  const cx=marks.reduce((a,m)=>a+m.x,0)/marks.length,cy=marks.reduce((a,m)=>a+m.y,0)/marks.length;
  const s=Math.SQRT1_2;
  marks.forEach(m=>{m.x=lerp(cx,m.x,s);m.y=lerp(cy,m.y,s);m.anchorX=lerp(cx,m.anchorX,s);m.anchorY=lerp(cy,m.anchorY,s);m.rx=Math.max(2,m.rx*s);m.ry=Math.max(2,m.ry*s);
    m.mass*=.5;m.baseRX*=s;m.baseRY*=s;
    if(m.poolToX!==undefined){
      m.poolFromX=lerp(cx,m.poolFromX,s);m.poolToX=lerp(cx,m.poolToX,s);
      m.poolFromY=lerp(cy,m.poolFromY,s);m.poolToY=lerp(cy,m.poolToY,s);
      m.poolFromRX*=s;m.poolFromRY*=s;m.poolRadius*=s;
    }});
}
// Mixing flattens the paint outward around a stationary center. The hidden
// marks converge toward a filled disk, rather than following the cursor as a
// single moving lump. Destinations are matched to nearby marks to avoid jumps.
function planPool(marks){
  if(!marks.length)return;
  const n=marks.length,amount=marks.reduce((sum,m)=>sum+m.mass,0);
  const radius=clamp(43*Math.sqrt(amount),9,76);
  const inner=radius*.69,markRadius=Math.max(3,radius*.30+2);
  const cx=clamp(marks.reduce((sum,m)=>sum+m.anchorX,0)/n,radius+8,W-radius-8);
  const cy=clamp(marks.reduce((sum,m)=>sum+m.anchorY,0)/n,radius+8,H-radius-8);
  const outerCount=Math.max(1,Math.round(n*.67)),innerCount=n-outerCount;
  const points=[];
  // Two interleaved rings make a smooth, filled circular outline.
  for(let i=0;i<outerCount;i++){
    const a=i*2*Math.PI/outerCount;
    points.push({x:Math.cos(a)*inner,y:Math.sin(a)*inner});
  }
  for(let i=0;i<innerCount;i++){
    const a=(i+.5)*2*Math.PI/Math.max(1,innerCount);
    const r=innerCount===1?0:inner*.39;
    points.push({x:Math.cos(a)*r,y:Math.sin(a)*r});
  }
  const mx=points.reduce((sum,v)=>sum+v.x,0)/n,my=points.reduce((sum,v)=>sum+v.y,0)/n;
  for(const point of points){point.x+=cx-mx;point.y+=cy-my;}
  for(const m of marks){
    let nearest=0,best=Infinity;
    for(let i=0;i<points.length;i++){
      const p=points[i],dist=(p.x-m.anchorX)**2+(p.y-m.anchorY)**2;
      if(dist<best){best=dist;nearest=i;}
    }
    const p=points.splice(nearest,1)[0];
    m.poolFromX=m.anchorX;m.poolFromY=m.anchorY;m.poolToX=p.x;m.poolToY=p.y;
    m.poolFromRX=m.baseRX;m.poolFromRY=m.baseRY;m.poolRadius=markRadius;
  }
}
function spreadPool(marks,progress){
  if(!marks.length)return;
  // Spread early enough to feel responsive, but finish smoothly.
  const t=1-(1-progress)**1.35;
  for(const m of marks){
    const x=lerp(m.poolFromX,m.poolToX,t),y=lerp(m.poolFromY,m.poolToY,t);
    const offsetX=m.x-m.anchorX,offsetY=m.y-m.anchorY;
    const hold=.995;
    m.anchorX=x;m.anchorY=y;
    m.x=x+offsetX*hold;m.y=y+offsetY*hold;
    m.baseRX=lerp(m.poolFromRX,m.poolRadius,t);
    m.baseRY=lerp(m.poolFromRY,m.poolRadius,t);
  }
}
function applySmear(m){
  // Stretch the local continuous field along the current stroke, while
  // narrowing it just enough to conserve the visual body of the paint.
  m.rx=m.baseRX*(1+m.stretch*.68);
  m.ry=m.baseRY*(1-m.stretch*.27);
}
function axialAngle(from,to){
  // Ellipses have no front/back: avoid jumps when a stroke reverses.
  return Math.atan2(Math.sin(2*(to-from)),Math.cos(2*(to-from)))/2;
}
function stabilizeCenter(marks){
  const n=marks.length;
  const ox=marks.reduce((sum,m)=>sum+m.x-m.anchorX,0)/n,oy=marks.reduce((sum,m)=>sum+m.y-m.anchorY,0)/n;
  for(const m of marks){
    m.x-=ox*.75;m.y-=oy*.75;
    const dx=m.x-m.anchorX,dy=m.y-m.anchorY,d=Math.hypot(dx,dy);
    if(d>13){m.x=m.anchorX+dx*13/d;m.y=m.anchorY+dy*13/d;}
    applySmear(m);
  }
}
export function paintViewport(width,height){
  const scale=Math.min(width/W,height/H);
  return {scale,x:(width-W*scale)/2,y:(height-H*scale)/2};
}

// A long, gently worked stroke is required; stationary contact never mixes.
const MIX_DISTANCE=1550;
export function stirPaint(marks,from,to,target,progress){
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
  if(d<.1||!marks.length)return progress;
  const steps=Math.max(1,Math.ceil(d/6)),step=d/steps;
  const angle=Math.atan2(dy,dx),initialProgress=progress;
  for(let k=1;k<=steps;k++){
    const x=lerp(from.x,to.x,k/steps),y=lerp(from.y,to.y,k/steps);
    let touched=false;
    for(const m of marks){
      const dist=Math.hypot(x-m.x,y-m.y),range=38+Math.max(m.rx,m.ry)*.35;
      if(dist>=range)continue;
      touched=true;
      const weight=1-dist/range;
      // A sticky paint body moves only a small fraction of the finger travel.
      const pull=weight*.15;
      m.x=clamp(m.x+dx/steps*pull,22,W-22);
      m.y=clamp(m.y+dy/steps*pull,22,H-22);
      const offsetX=m.x-m.anchorX,offsetY=m.y-m.anchorY;
      const drift=Math.hypot(offsetX,offsetY),limit=13;
      if(drift>limit){m.x=m.anchorX+offsetX*limit/drift;m.y=m.anchorY+offsetY*limit/drift;}
      const deformation=1-Math.exp(-step*.085*weight);
      m.angle+=axialAngle(m.angle,angle)*deformation;
      m.stretch=lerp(m.stretch,1,deformation);
      m.touched=true;
      // The part actually under the finger changes first.
      const rate=1-Math.exp(-step*weight*.0020);
      m.color=m.color.map((v,i)=>lerp(v,target[i],rate));
      m.blend=lerp(m.blend,1,rate);
    }
    if(touched){
      if(progress===0)planPool(marks);
      const previous=progress;
      progress=Math.min(1,progress+step/MIX_DISTANCE);
      if(progress>previous)spreadPool(marks,progress);
      // Gradual diffusion only takes place during a moving, contacting stroke.
      // Increase it late in the process to avoid a sudden final color change.
      const spread=1-Math.exp(-step*(.00035+.0085*progress**4));
      for(const m of marks){
        m.color=m.color.map((v,i)=>lerp(v,target[i],spread));
        m.blend=lerp(m.blend,1,spread);
        // Previously worked ridges persist, but a new stroke can fold them
        // back in rather than dragging the whole puddle across the palette.
        if(!m.touched)m.stretch*=Math.exp(-step*.006);
        delete m.touched;
      }
      stabilizeCenter(marks);
    }
  }
  if(initialProgress<1&&progress>=1)finishPaint(marks,target,{preserveShape:true});
  return progress;
}
export function finishPaint(marks,target,{preserveShape=false}={}){
  if(!preserveShape){
    if(marks.some(m=>m.poolToX===undefined))planPool(marks);
    spreadPool(marks,1);
    for(const m of marks){m.stretch=0;applySmear(m);}
  }
  marks.forEach(m=>{m.color=[...target];m.blend=1;});
}
const buffers=new WeakMap();
export function drawPaint(canvas,marks,cursor){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  let caches=buffers.get(canvas);
  if(!caches){caches={};buffers.set(canvas,caches);}
  const moving=cursor&&!cursor.parked,quality=moving?'interactive':'rest';
  let cache=caches[quality];
  if(!cache){
    const field=moving?createSurface(360,240):createSurface(),sheet=document.createElement('canvas');
    sheet.width=field.width;sheet.height=field.height;
    const painter=sheet.getContext('2d'),pixels=painter.createImageData(sheet.width,sheet.height);
    cache={field,sheet,painter,pixels};caches[quality]=cache;
  }
  const {field,sheet,painter,pixels}=cache;
  renderSurface(marks,field);pixels.data.set(field.rgba);painter.putImageData(pixels,0,0);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const view=paintViewport(canvas.width,canvas.height);
  ctx.setTransform(view.scale,0,0,view.scale,view.x,view.y);
  ctx.save();ctx.shadowColor='rgba(39,30,48,.22)';ctx.shadowBlur=canvas.height*.018;
  ctx.shadowOffsetY=canvas.height*.013;ctx.shadowOffsetX=canvas.width*.003;
  ctx.drawImage(sheet,0,0,W,H);ctx.restore();
  if(cursor)drawPaddle(ctx,cursor,marks);
}
function drawPaddle(ctx,cursor,marks){
  // Original rounded silicone spatula, distinct from a metal palette knife.
  const nearest=marks.reduce((best,m)=>!best||Math.hypot(m.x-cursor.x,m.y-cursor.y)<Math.hypot(best.x-cursor.x,best.y-cursor.y)?m:best,null);
  const tint=nearest&&Math.hypot(nearest.x-cursor.x,nearest.y-cursor.y)<45?nearest.color:null;
  ctx.save();ctx.translate(cursor.x,cursor.y);ctx.rotate(-.58+(cursor.tilt||0)*.16);
  ctx.shadowColor='#40364c44';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
  const handle=ctx.createLinearGradient(-5,15,5,15);
  handle.addColorStop(0,'#665284');handle.addColorStop(.5,'#ab94ca');handle.addColorStop(1,'#8067a1');
  ctx.fillStyle=handle;ctx.beginPath();ctx.roundRect(-5,20,10,37,5);ctx.fill();
  const blade=ctx.createLinearGradient(-11,-10,11,12);
  const col=tint?'rgb('+tint.map(Math.round).join(',')+')':'#d1c8d8';
  blade.addColorStop(0,'#f5f1f5');blade.addColorStop(.6,col);blade.addColorStop(1,col);
  ctx.fillStyle=blade;ctx.beginPath();ctx.moveTo(-9,-9);ctx.quadraticCurveTo(0,-14,9,-9);ctx.lineTo(10,4);
  ctx.quadraticCurveTo(10,11,4,22);ctx.lineTo(-4,22);ctx.quadraticCurveTo(-10,11,-10,4);ctx.closePath();ctx.fill();
  ctx.shadowColor='transparent';ctx.strokeStyle='#ffffff80';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-6,-6);ctx.quadraticCurveTo(-8,4,-3,13);ctx.stroke();ctx.restore();
}
