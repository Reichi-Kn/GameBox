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
  const levelClick=i=>node('levels').children[i].children[0].onclick();
  const infoClick=i=>node('levels').children[i].children[1].onclick();
  const runTimers=map=>{for(const [id,fn] of [...map]){if(map===timeouts)map.delete(id);fn()}};
  const solveLevelOne=()=>{
    const digits=node('numbers').children.map(b=>Number(b.textContent)),target=Number(node('target').textContent);
    let expr;
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)for(let l=0;l<4;l++)if(new Set([i,j,k,l]).size===4)for(const a of [1,-1])for(const b of [1,-1])for(const c of [1,-1])if(digits[i]+a*digits[j]+b*digits[k]+c*digits[l]===target)expr=[i,a===1?0:1,j,b===1?0:1,k,c===1?0:1,l];
    assert.ok(expr);for(let x=0;x<expr.length;x++)click(x%2?'ops':'numbers',expr[x]);
  };
  let cleanup;
  try{
    cleanup=mount(root,{best:null,finish:(score,summary)=>results.push({score,summary})});
    assert.equal(node('modes').children.length,2);
    click('modes',0);assert.equal(node('levels').children.length,4);
    // Info opens independently from the level and shows only allowed symbols.
    infoClick(0);assert.equal(node('symbols').children.length,2);
    node('back').onclick();infoClick(3);assert.equal(node('symbols').children.length,9);
    // Root, square, factorial, arbitrary exponent: guided input produces a correct result.
    const tutorials=node('symbols').children.slice(-4);
    for(let n=0;n<tutorials.length;n++){
      node('symbols').children[5+n].children[0].onclick();
      assert.ok(node('keys'));assert.equal(node('done').hidden,true);
      const expected=[['√','9'],['4','x²'],['4','!'],['2','xʸ','3']][n];
      for(const token of expected){node('keys').children.find(k=>String(k.textContent)===token).onclick();}
      assert.equal(node('done').hidden,false);assert.match(node('value').textContent,/正解/);
      node('done').onclick();
    }
    node('back').onclick();
    levelClick(0);assert.ok(node('help'));assert.equal(intervals.size,0);
    // Verify actual control state, not just the expression evaluator.
    assert.equal(node('ops').children[0].disabled,true);
    click('numbers',0);
    assert.ok(node('numbers').children.every(b=>b.disabled));
    assert.equal(node('numbers').children.filter(b=>b.className.split(' ').includes('used')).length,1);
    assert.equal(node('numbers').children[0].className,'nm-number used');
    assert.equal(node('ops').children[0].disabled,false);
    click('numbers',1); // guard even if a disabled control callback is invoked directly
    assert.equal(node('expr').textContent,node('numbers').children[0].textContent.toString());
    click('ops',0);
    assert.ok(node('ops').children.every(b=>b.disabled));
    assert.equal(node('numbers').children[1].disabled,false);
    click('ops',0); // duplicate operator is ignored
    assert.equal(node('expr').textContent,node('numbers').children[0].textContent+' ＋');
    node('undo').onclick();assert.ok(node('numbers').children.every(b=>b.disabled));
    node('reset').onclick();assert.ok(node('numbers').children.every(b=>b.className==='nm-number'));solveLevelOne();
    assert.equal(results[0].score,1);assert.match(results[0].summary,/通常プレイ/);
    node('back').onclick();node('back').onclick();click('modes',1);levelClick(0);
    assert.equal(node('seconds').textContent,60);assert.ok(!node('help'));assert.equal(intervals.size,1);
    solveLevelOne();assert.equal(node('score').textContent,1);assert.equal(results.length,1);
    runTimers(timeouts);assert.equal(node('round').textContent,2);
    node('skip').onclick();assert.equal(node('round').textContent,3);
    now=61_000;runTimers(intervals);assert.equal(results.length,2);assert.equal(results[1].score,1);assert.match(results[1].summary,/タイムアタック/);
    assert.equal(intervals.size,0);assert.equal(timeouts.size,0);runTimers(intervals);assert.equal(results.length,2);
    node('retry').onclick();assert.equal(node('seconds').textContent,60);assert.equal(node('best').textContent,1);assert.equal(node('score').textContent,0);
    node('back').onclick();assert.equal(intervals.size,0);assert.equal(results.length,2);assert.equal(node('levels').children.length,4);
    levelClick(0);solveLevelOne();assert.equal(timeouts.size,1);cleanup();assert.equal(timeouts.size,0);assert.equal(intervals.size,0);
  }finally{cleanup?.();for(const [k,v] of Object.entries(original))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});}
});
