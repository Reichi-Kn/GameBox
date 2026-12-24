import test from 'node:test';
import assert from 'node:assert/strict';
import {addDrop,finishPaint,stirPaint} from './paint.js';
import {createSurface,renderSurface,samplePigment} from './surface.js';
function connectedComponents(buffer) {
  const {width:w,height:h,rgba}=buffer;
  const seen=new Uint8Array(w*h);let count=0;
  for(let i=0;i<w*h;i++){
    if(seen[i]||rgba[i*4+3]<128)continue;
    count++;const queue=[i];seen[i]=1;
    for(let pos=0;pos<queue.length;pos++){
      const p=queue[pos];
      for(const n of [p-w,p+w,p%w?p-1:-1,p%w<w-1?p+1:-1]){
        if(n>=0&&n<w*h&&!seen[n]&&rgba[n*4+3]>=128){seen[n]=1;queue.push(n);}
      }
    }
  }
  return count;
}
test('a single dab renders as one connected, softly shaded shape',()=>{
  const marks=[];addDrop(marks,[225,50,68]);
  const surface=renderSurface(marks,createSurface(360,240));
  assert.equal(connectedComponents(surface),1);
  assert.ok(surface.rgba.some((v,i)=>i%4===3&&v>0&&v<255));
  assert.equal(surface.rgba[3],0);
});
test('multiple mixed pigments are a continuous paint body, not beads',()=>{
  const marks=[];[[227,61,50],[225,44,126],[33,60,90]].forEach(c=>addDrop(marks,c));
  let p=0;const target=[150,50,100];
  for(let i=0;i<12;i++){
    p=stirPaint(marks,{x:120,y:120},{x:240,y:140},target,p);
    p=stirPaint(marks,{x:240,y:140},{x:120,y:120},target,p);
  }
  finishPaint(marks,target);
  const surface=renderSurface(marks,createSurface(360,240));
  assert.equal(connectedComponents(surface),1);
  renderSurface([],surface);assert.ok(surface.rgba.every(x=>x===0));
});

test('new dabs retain separate colors even in the overlapping surface',()=>{
  const marks=[],red=[230,30,30],blue=[30,60,230];
  addDrop(marks,red);finishPaint(marks,red);addDrop(marks,blue);
  const surface=renderSurface(marks,createSurface(360,240));
  let overlap=0;
  for(let y=0;y<240;y++)for(let x=0;x<360;x++){
    const i=y*360+x;
    if(surface.d[i]<.3||surface.blend[i]!==0)continue;
    const averageR=surface.r[i]/surface.d[i];
    if(averageR<=40||averageR>=220)continue;
    overlap++;
    const color=samplePigment(surface,marks,x,y);
    assert.ok(color.every((v,i)=>Math.abs(v-red[i])<.001)||color.every((v,i)=>Math.abs(v-blue[i])<.001));
  }
  assert.ok(overlap>10);
});

function surfaceStats(buffer){
  const {width:w,height:h,rgba}=buffer;
  let count=0,sx=0,sy=0,minX=w,minY=h,maxX=0,maxY=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(rgba[(y*w+x)*4+3]<128)continue;
    count++;sx+=x;sy+=y;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  return {area:count,x:sx/count,y:sy/count,ratio:(maxX-minX+1)/(maxY-minY+1)};
}
test('rubbing spreads the paint progressively into a round body without moving its center far',()=>{
  const marks=[],target=[105,37,117];
  [[220,30,60],[40,55,220],[255,255,255]].forEach(c=>addDrop(marks,c));
  const field=createSurface(360,240),start=surfaceStats(renderSurface(marks,field));
  let progress=0,from={x:225,y:120},middle;
  for(let i=1;i<=220&&progress<1;i++){
    const a=i*.30,to={x:180+45*Math.cos(a),y:120+45*Math.sin(a)};
    const prev=progress;progress=stirPaint(marks,from,to,target,progress);from=to;
    if(prev<.5&&progress>=.5)middle=surfaceStats(renderSurface(marks,field));
  }
  assert.equal(progress,1);const end=surfaceStats(renderSurface(marks,field));
  assert.ok(middle.area>start.area*1.1);
  assert.ok(end.area>middle.area&&end.area>start.area*1.3);
  assert.ok(end.ratio>.85&&end.ratio<1.15);
  assert.ok(Math.hypot(end.x-start.x,end.y-start.y)<15);
  assert.equal(connectedComponents(field),1);
});

test('fresh tube paint has greater sculpted relief than worked pigment',()=>{
  const marks=[];addDrop(marks,[225,44,126]);
  const field=createSurface(360,240);
  renderSurface(marks,field);
  const rawHeight=field.z.reduce((max,z)=>Math.max(max,z),0);
  assert.ok(rawHeight>22);
  // Compare the same geometry with the freshness removed.
  for(const m of marks)m.blend=1;
  renderSurface(marks,field);
  const workedHeight=field.z.reduce((max,z)=>Math.max(max,z),0);
  assert.ok(rawHeight>workedHeight*1.4);
});
