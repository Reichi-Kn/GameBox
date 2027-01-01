import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,calc,generate,canAppend} from '../src/games/number-make/logic.js';
test('operator precedence, factorial, roots, absolute value, invalid expressions',()=>{
  assert.equal(calc([2,'＋',3,'×',4]),14);
  assert.equal(calc(['(',2,'＋',3,')','×',4]),20);
  assert.equal(calc([3,'!','＋','√',9,'＋',2,'^',4]),25);
  assert.equal(calc(['∛',8,'＋','abs(',2,'−',6,')']),6);
  for(const x of [[2,3],[2,'÷','(',3,'−',3,')'],[2,'＋'],['(',2]])assert.equal(calc(x),null);
});
for(let level=0;level<LEVELS.length;level++)test('Lv.'+(level+1)+' random puzzles each have a valid solution',()=>{
  let previous='';
  for(let i=0;i<4000;i++){
    const p=generate(level,previous);
    assert.ok(p);
    assert.ok(Number.isInteger(p.target)&&p.target>=2&&p.target<=99);
    assert.equal(p.nums.length,4);
    if(level===2)assert.ok(p.solution.some(t=>t==='√'||t==='²'));
    if(level===3)assert.ok(p.solution.some(t=>t==='!'||t==='^'));
    assert.deepEqual(p.nums.slice().sort(),p.solution.filter(x=>typeof x==='number').sort());
    assert.ok(Math.abs(calc(p.solution)-p.target)<1e-9);
    assert.ok(p.solution.every(x=>typeof x==='number'||LEVELS[level].ops.includes(x)));
    assert.ok(p.solution.every((x,i)=>canAppend(p.solution.slice(0,i),x)),JSON.stringify(p.solution));
    assert.notEqual(p.key,previous);
    previous=p.key;
  }
});

test('invalid adjacent numbers or arithmetic symbols are blocked, valid math still works',()=>{
  assert.equal(canAppend([6],7),false);
  assert.equal(canAppend([6,'＋'],'＋'),false);
  assert.equal(canAppend([6,'×'],'÷'),false);
  assert.equal(canAppend([6,'÷'],'−'),false);
  assert.equal(canAppend([6], '√'),false);
  assert.equal(canAppend([6,'!'],'!'),false);
  assert.equal(canAppend([6,'²'],7),false);
  assert.equal(canAppend([6],')'),false);
  assert.equal(canAppend(['('],')'),false);
  assert.equal(canAppend([6], '('),false);
  assert.equal(canAppend([], '＋'),false);
  assert.equal(canAppend([6],'＋'),true);
  assert.equal(canAppend([6,'＋'],7),true);
  assert.equal(canAppend([6,'＋'],'√'),true);
  assert.equal(canAppend(['√'],9),true);
  assert.equal(canAppend([4],'!'),true);
  assert.equal(canAppend([4,'^'],2),true);
  assert.equal(canAppend(['(',2,'＋',3],')'),true);
  assert.equal(canAppend([6,'×','('],'−'),true);
  for(const example of [[6,'＋','√',9,'×',2],[4,'!','＋',2,'^',3],['(',2,'＋',3,')','²'],[6,'×','(','−',2,')']]){
    assert.ok(example.every((x,i)=>canAppend(example.slice(0,i),x)));
    assert.notEqual(calc(example),null);
  }
});
