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
