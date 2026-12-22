import test from 'node:test';
import assert from 'node:assert/strict';
import {addDrop,copyPaint,shrinkPaint,stirPaint,finishPaint} from './paint.js';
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
