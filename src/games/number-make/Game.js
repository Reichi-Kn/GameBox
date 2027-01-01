import {LEVELS,calc,generate} from './logic.js';

export function mount(root,context){
  const css=document.createElement('link');
  css.rel='stylesheet';css.href=new URL('./style.css',import.meta.url).href;
  document.head.append(css);
  root.innerHTML=`<div class="nm">
    <div class="nm-top"><span>NUMBER MAKE</span><div class="nm-score">★ <span data-score>0</span></div><span class="nm-best">ベスト <b data-best>—</b></span></div>
    <div class="nm-label">難易度を選ぶ</div><div class="nm-levels" data-levels></div>
    <div class="nm-desc"><span data-desc></span><span>第 <span data-round>1</span> 問</span></div>
    <section class="nm-target" aria-label="目標の数字"><div class="nm-label">TARGET</div><div class="nm-big" data-target></div><div class="nm-dots" data-dots></div></section>
    <section class="nm-expression" data-expression aria-live="polite"><div class="nm-expr" data-expr>?</div><div class="nm-value" data-value>数字と記号を選ぼう</div></section>
    <div class="nm-label">数字</div><div data-numbers class="nm-numbers"></div>
    <div class="nm-label">記号</div><div data-ops class="nm-ops"></div>
    <div class="nm-actions"><button class="nm-action" data-reset>↻ リセット</button><button class="nm-action" data-undo>⌫ ひとつ戻す</button><button class="nm-action" data-help>ヒント</button></div>
    <div class="nm-hint" data-hint hidden></div><button data-next class="nm-next">別の問題</button>
    <p class="nm-rule">すべての数字を1回ずつ使い、目標の数を作ろう。</p></div>`;
  const el=id=>root.querySelector('[data-'+id+']');
  let level=0,round=1,puzzle,tokens=[],won=false,hintOpen=false,score=0,best=context.best??0;
  try{const saved=Number(localStorage.getItem('gamebox-number-make-level'));if(Number.isInteger(saved)&&saved>=0&&saved<LEVELS.length)level=saved;}catch{}
  const button=(text,cl,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cl;b.onclick=fn;return b};
  const format=v=>v==='abs('?'abs(':v;
  function newPuzzle(){puzzle=generate(level,puzzle?.key);tokens=[];won=false;hintOpen=false;render();}
  function render(){
    el('score').textContent=score;el('best').textContent=best||'—';el('round').textContent=round;
    el('desc').textContent=LEVELS[level].desc;el('target').textContent=puzzle.target;
    el('levels').replaceChildren(...LEVELS.map((l,i)=>{
      const b=button('Lv.'+(i+1),'nm-level'+(i===level?' active':''),()=>{
        if(i===level)return;
        level=i;round=1;try{localStorage.setItem('gamebox-number-make-level',level)}catch{}newPuzzle();
      });b.setAttribute('aria-pressed',String(i===level));b.title=l.desc;return b;
    }));
    const used=tokens.filter(t=>t.id!==undefined);
    el('dots').replaceChildren(...puzzle.nums.map((_,i)=>{const d=document.createElement('div');d.className='nm-dot'+(i<used.length?' on':'');return d;}));
    el('numbers').style.gridTemplateColumns='repeat('+puzzle.nums.length+',minmax(0,1fr))';
    el('numbers').replaceChildren(...puzzle.nums.map((n,i)=>{
      const b=button(n,'nm-number',()=>{tokens.push({v:n,id:i});update();});
      b.disabled=won||used.some(t=>t.id===i);return b;
    }));
    const ops=LEVELS[level].ops;
    el('ops').style.gridTemplateColumns='repeat('+Math.min(6,ops.length)+',minmax(0,1fr))';
    el('ops').replaceChildren(...ops.map(o=>{
      const b=button(o==='abs('?'|x|':o,'nm-operator'+(['√','^','²','!','∛','abs('].includes(o)?' special':''),()=>{if(tokens.length<70){tokens.push({v:o});update();}});
      if(o==='abs(')b.title='絶対値。最後に ) を入力';b.disabled=won;return b;
    }));
    const val=calc(tokens.map(t=>t.v));
    el('expr').textContent=tokens.length?tokens.map(t=>format(t.v)).join(' '):'?';
    el('expression').classList.toggle('win',won);
    el('value').textContent=won?'正解！':val!==null?'＝ '+Number(val.toFixed(7))+(used.length===puzzle.nums.length?'':'　·　あと '+(puzzle.nums.length-used.length)+' 個'):tokens.length?'式を入力中':'数字と記号を選ぼう';
    el('reset').disabled=won||!tokens.length;el('undo').disabled=won||!tokens.length;el('help').disabled=won;
    el('next').textContent=won?'次の問題':'別の問題';el('next').classList.toggle('clear',won);
    el('hint').hidden=!hintOpen||won;
  }
  function update(){
    const v=calc(tokens.map(t=>t.v));
    if(!won&&v!==null&&Math.abs(v-puzzle.target)<1e-9&&tokens.filter(t=>t.id!==undefined).length===puzzle.nums.length){
      won=true;score++;best=Math.max(best,score);
      render();context.finish(score,`Lv.${level+1} クリア：${tokens.map(t=>format(t.v)).join(' ')} ＝ ${puzzle.target}（連続プレイ ${score}問）`);return;
    }
    render();
  }
  el('reset').onclick=()=>{tokens=[];render();};
  el('undo').onclick=()=>{tokens.pop();render();};
  el('next').onclick=()=>{round++;newPuzzle();};
  el('help').onclick=()=>{
    hintOpen=!hintOpen;const h=el('hint');h.replaceChildren();const message=document.createElement('div');
    const solution=puzzle.solution,special=solution.find(x=>['√','²','^','!','∛','abs('].includes(x));
    message.textContent=special?'解答例では「'+(special==='abs('?'絶対値':special)+'」を使うよ。':'解答例では '+solution.find(x=>['＋','−','×','÷'].includes(x))+' を使うよ。';
    h.append(message,button('解答例を見る','nm-action',()=>{message.textContent=solution.map(format).join(' ')+' ＝ '+puzzle.target;}));render();
  };
  newPuzzle();
  return ()=>{css.remove();root.replaceChildren();};
}
