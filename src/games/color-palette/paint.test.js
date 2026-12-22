import test from 'node:test';
import assert from 'node:assert/strict';
import {addDrop,copyPaint,shrinkPaint,stirPaint,finishPaint,paintViewport} from './paint.js';
test('new paint retains previously mixed paint and its color',()=>{
  const marks=[];addDrop(marks,[20,80,210]);finishPaint(marks,[80,120,200]);
  const prior=copyPaint(marks);addDrop(marks,[255,255,255]);
  assert.deepEqual(marks.slice(0,prior.length),prior);
  assert.deepEqual(marks.at(-1).color,[255,255,255]);
});
test('only strokes contacting paint cause mixing progress',()=>{
  const marks=[];addDrop(marks,[20,80,210]);addDrop(marks,[255,255,255]);
  const before=copyPaint(marks),target=[90,140,220];
  let progress=stirPaint(marks,{x:0,y:0},{x:0,y:30},target,0);
  assert.equal(progress,0);assert.deepEqual(marks,before);
  progress=stirPaint(marks,{x:160,y:120},{x:200,y:120},target,0);
  assert.ok(progress>0&&progress<1);assert.notDeepEqual(marks,before);
  for(let i=0;i<100&&progress<1;i++){
    const m=marks[0];
    progress=stirPaint(marks,{x:m.x-20,y:m.y},{x:m.x+20,y:m.y},target,progress);
    progress=stirPaint(marks,{x:m.x+20,y:m.y},{x:m.x-20,y:m.y},target,progress);
  }
  assert.equal(progress,1);assert.ok(marks.every(m=>m.color.every((v,i)=>v===target[i])));
});
test('halving shrinks paint without changing color or previous undo snapshots',()=>{
 const marks=[];addDrop(marks,[20,80,210]);const snapshot=copyPaint(marks);
 shrinkPaint(marks);assert.ok(marks[0].rx<snapshot[0].rx);assert.deepEqual(marks[0].color,snapshot[0].color);
 assert.notEqual(marks[0].rx,snapshot[0].rx);
});
test('resting finger leaves every pigment untouched',()=>{
  const marks=[];addDrop(marks,[20,80,210]);addDrop(marks,[255,255,255]);
  const before=copyPaint(marks),point={x:180,y:120};
  assert.equal(stirPaint(marks,point,point,[90,140,220],0),0);
  assert.deepEqual(marks,before);
});
test('short rub mixes slowly and paint cannot drift far from its resting place',()=>{
  const marks=[];addDrop(marks,[20,80,210]);addDrop(marks,[255,255,255]);
  const target=[90,140,220];let p=stirPaint(marks,{x:140,y:120},{x:220,y:120},target,0);
  assert.ok(p>0&&p<.06);
  assert.ok(marks.some(m=>Math.abs(m.color[0]-target[0])>30));
  for(let i=0;i<80;i++)p=stirPaint(marks,{x:135,y:120},{x:250,y:120},target,p);
  assert.ok(marks.every(m=>Math.hypot(m.x-m.anchorX,m.y-m.anchorY)<=13.00001));
});

test('wide and narrow canvas maintain the same x/y scale',()=>{
  assert.deepEqual(paintViewport(720,240),{scale:1,x:180,y:0});
  assert.deepEqual(paintViewport(180,240),{scale:.5,x:0,y:60});
});
test('working the paint changes its local elongation and orientation with the stroke',()=>{
  const marks=[];addDrop(marks,[20,80,210]);
  const target=[20,80,210];
  let p=stirPaint(marks,{x:148,y:120},{x:212,y:120},target,0);
  assert.ok(marks.some(m=>m.stretch>.2&&m.rx/m.ry>1.3));
  const horizontal=marks.reduce((sum,m)=>sum+Math.cos(2*m.angle)*m.stretch,0);
  for(let i=0;i<5;i++){
    p=stirPaint(marks,{x:180,y:90},{x:180,y:150},target,p);
    p=stirPaint(marks,{x:180,y:150},{x:180,y:90},target,p);
  }
  const vertical=marks.reduce((sum,m)=>sum+Math.cos(2*m.angle)*m.stretch,0);
  assert.ok(horizontal>0&&vertical<0);
});
