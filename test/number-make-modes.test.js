import test from 'node:test';
import assert from 'node:assert/strict';
import {mount} from '../src/games/number-make/Game.js';

// Minimal DOM adapter for exercising the actual mount callbacks under a deterministic clock.
class Element {
  constructor(){this.children=[];this.style={};this.classList={toggle(){}};this.nodes=new Map();this.hidden=false;this.disabled=false;}
  set innerHTML(html){this.html=html;this.children=[];this.nodes=new Map();for(const m of html.matchAll(/\bdata-([a-z-]+)(?=[\s>])/g))this.nodes.set(m[1],new Element());}
  get innerHTML(){return this.html;}
  append(...v){this.children.push(...v);}
  replaceChildren(...v){this.children=v;this.nodes.clear();}
  querySelector(sel){return this.nodes.get(sel.match(/\[data-([^\]]+)\]/)?.[1]);}
  setAttribute(){}
  remove(){}
}
test('mode selection, level selection, timed scoring, expiry, retry and cleanup',()=>{
  const original={document:globalThis.document,localStorage:globalThis.localStorage,performance:globalThis.performance,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
  const storage=new Map(),intervals=new Map(),timeouts=new Map();let now=0,nextId=0;
  const root=new Element(),results=[];
  globalThis.document={head:new Element(),createElement:()=>new Element()};
  globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
  Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
  globalThis.setInterval=fn=>{intervals.set(++nextId,fn);return nextId};
  globalThis.clearInterval=id=>intervals.delete(id);
  globalThis.setTimeout=fn=>{timeouts.set(++nextId,fn);return nextId};
  globalThis.clearTimeout=id=>timeouts.delete(id);
  const node=id=>root.querySelector('[data-'+id+']');
  const click=(id,i)=>node(id).children[i].onclick();
  const runTimers=map=>{for(const [id,fn] of [...map]){if(map===timeouts)map.delete(id);fn()}};
  const solveLevelOne=()=>{
    const digits=node('numbers').children.map(b=>Number(b.textContent)),target=Number(node('target').textContent);
    let expr;
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)if(i!==j&&j!==k&&k!==i)for(const a of [1,-1])for(const b of [1,-1])if(digits[i]+a*digits[j]+b*digits[k]===target)expr=[i,a===1?0:1,j,b===1?0:1,k];
    assert.ok(expr);click('numbers',expr[0]);click('ops',expr[1]);click('numbers',expr[2]);click('ops',expr[3]);click('numbers',expr[4]);
  };
  let cleanup;
  try{
    cleanup=mount(root,{best:null,finish:(score,summary)=>results.push({score,summary})});
    assert.equal(node('modes').children.length,2);
    click('modes',0);assert.equal(node('levels').children.length,5);
    click('levels',0);assert.ok(node('help'));assert.equal(intervals.size,0);solveLevelOne();
    assert.equal(results[0].score,1);assert.match(results[0].summary,/通常プレイ/);
    node('back').onclick();node('back').onclick();click('modes',1);click('levels',0);
    assert.equal(node('seconds').textContent,60);assert.ok(!node('help'));assert.equal(intervals.size,1);
    solveLevelOne();assert.equal(node('score').textContent,1);assert.equal(results.length,1);
    runTimers(timeouts);assert.equal(node('round').textContent,2);
    node('skip').onclick();assert.equal(node('round').textContent,3);
    now=61_000;runTimers(intervals);assert.equal(results.length,2);assert.equal(results[1].score,1);assert.match(results[1].summary,/タイムアタック/);
    assert.equal(intervals.size,0);assert.equal(timeouts.size,0);runTimers(intervals);assert.equal(results.length,2);
    node('retry').onclick();assert.equal(node('seconds').textContent,60);assert.equal(node('best').textContent,1);assert.equal(node('score').textContent,0);
    node('back').onclick();assert.equal(intervals.size,0);assert.equal(results.length,2);assert.equal(node('levels').children.length,5);
    click('levels',0);solveLevelOne();assert.equal(timeouts.size,1);cleanup();assert.equal(timeouts.size,0);assert.equal(intervals.size,0);
  }finally{cleanup?.();for(const [k,v] of Object.entries(original))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});}
});
