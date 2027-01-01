import {LEVELS,calc,generate,canAppend} from './logic.js';
import {TUTORIALS,BASIC_SYMBOLS,keyLabel} from './tutorials.js';

const MODES={
  normal:{title:'通常プレイ',description:'時間制限なし。ヒントを使いながらじっくり考えよう。'},
  timed:{title:'タイムアタック',description:'60秒で何問解けるか挑戦。正解数を競おう。'},
};
const DURATION=60_000;
const BEST_KEY='gamebox-number-make-bests-v2';

export function mount(root,context){
  const css=document.createElement('link');
  css.rel='stylesheet';css.href=new URL('./style.css',import.meta.url).href;
  document.head.append(css);
  let mode=null,level=0,round=1,puzzle,tokens=[],won=false,hintOpen=false,score=0,best=0;
  let deadline=0,clock=null,advance=null,screen='mode',disposed=false;
  let bests={};
  try{const saved=JSON.parse(localStorage.getItem(BEST_KEY));if(saved&&typeof saved==='object'&&!Array.isArray(saved))bests=saved;}catch{}
  const el=id=>root.querySelector('[data-'+id+']');
  const button=(text,cl,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cl;b.onclick=fn;return b};
  const format=v=>v==='abs('?'abs(':v;
  const bestFor=(m,l)=>Math.max(0,Number(bests[m+':'+l])||0);
  function saveBest(){
    if(score<=best)return;
    best=score;bests[mode+':'+level]=score;
    try{localStorage.setItem(BEST_KEY,JSON.stringify(bests));}catch{}
  }
  function stopTimers(){clearInterval(clock);clearTimeout(advance);clock=null;advance=null;deadline=0;}
  function showModes(){
    stopTimers();screen='mode';mode=null;
    root.innerHTML=`<div class="nm nm-menu">
      <div class="nm-menu-mark" aria-hidden="true">+</div>
      <h2>数字メイク</h2><p class="nm-menu-sub">プレイモードを選ぼう</p>
      <div class="nm-mode-grid" data-modes></div>
    </div>`;
    const choices=Object.entries(MODES).map(([key,m])=>{
      const b=button('','nm-mode-card '+key,()=>showLevels(key));
      b.innerHTML=`<span class="nm-mode-icon" aria-hidden="true">${key==='normal'?'∞':'⏱'}</span><span class="nm-mode-copy"><strong>${m.title}</strong><span>${m.description}</span></span>`;
      return b;
    });
    el('modes').append(...choices);
  }
  function showLevels(nextMode=mode){
    stopTimers();screen='level';mode=nextMode;
    root.innerHTML=`<div class="nm nm-menu">
      <button class="nm-menu-back" data-back>‹ モード選択</button>
      <div class="nm-mode-tag">${MODES[mode].title}</div>
      <h2>レベル選択</h2><p class="nm-menu-sub">数字はすべて4個。！を押すと記号の使い方を確認できるよ。</p>
      <div class="nm-level-list" data-levels></div>
    </div>`;
    el('back').onclick=showModes;
    el('levels').append(...LEVELS.map((l,i)=>{
      const b=button('','nm-level-card',()=>startGame(i));
      const record=bestFor(mode,i);
      b.innerHTML=`<span class="nm-level-tile">Lv.${i+1}</span><span class="nm-level-copy"><strong>${l.name}</strong><span>${l.desc} · 数字${l.n}個</span></span><span class="nm-level-best">${record?'★ '+record+'問':''}</span>`;
      const row=document.createElement('div');row.className='nm-level-row';
      const info=button('!','nm-level-info',()=>showInfo(i));
      info.setAttribute('aria-label','Lv.'+(i+1)+' の記号と使い方');info.title='記号と使い方';
      row.append(b,info);return row;
    }));
  }
  function showInfo(i){
    stopTimers();screen='info';
    const l=LEVELS[i];
    root.innerHTML=`<div class="nm nm-menu nm-info">
      <button class="nm-menu-back" data-back>‹ レベル選択</button>
      <div class="nm-mode-tag">Lv.${i+1} · ${l.name}</div>
      <h2>記号の使い方</h2><p class="nm-menu-sub">このレベルで使用できる記号</p>
      <div class="nm-symbol-list" data-symbols></div>
      <button class="nm-next" data-start>このレベルで遊ぶ</button>
    </div>`;
    el('back').onclick=()=>showLevels();
    el('start').onclick=()=>startGame(i);
    const list=el('symbols');
    const rows=BASIC_SYMBOLS.filter(b=>b.tokens.every(t=>l.ops.includes(t))).map(b=>({...b}));
    for(const [op,t] of Object.entries(TUTORIALS))if(l.ops.includes(op))rows.push({...t,name:t.title,op});
    for(const item of rows){
      const card=document.createElement('article');card.className='nm-symbol-card';
      card.innerHTML=`<div class="nm-symbol-head"><span class="nm-symbol-tile">${item.symbol}</span><div><strong>${item.name}</strong><div class="nm-symbol-example">${item.example}</div></div></div><p>${item.description}</p>`;
      if(item.op)card.append(button('練習する','nm-tutorial-button',()=>showTutorial(i,item.op)));
      list.append(card);
    }
  }
  function showTutorial(i,op){
    stopTimers();screen='tutorial';
    const tutorial=TUTORIALS[op];let input=[],feedback='';
    root.innerHTML=`<div class="nm nm-menu nm-practice">
      <button class="nm-menu-back" data-back>‹ 記号の使い方</button>
      <div class="nm-mode-tag">チュートリアル</div><h2>${tutorial.title}</h2>
      <p class="nm-menu-sub">${tutorial.description}</p>
      <section class="nm-practice-card"><span class="nm-label">例題</span><strong>${tutorial.example}</strong>
      <div class="nm-practice-progress" data-progress></div>
      <div class="nm-practice-instruction" data-instruction></div>
      <div class="nm-expression" data-expression aria-live="polite"><div class="nm-expr" data-expr>?</div><div class="nm-value" data-value>記号と数字を選ぼう</div></div>
      <div class="nm-practice-keys" data-keys></div><div class="nm-practice-feedback" data-feedback aria-live="polite"></div>
      </section>
      <button class="nm-next" data-done hidden>記号の一覧へ</button><button class="nm-action nm-result-back" data-reset>もう一度練習</button>
    </div>`;
    const completed=()=>input.length===tutorial.sequence.length;
    function renderPractice(){
      const done=completed(),next=tutorial.sequence[input.length];
      el('progress').replaceChildren(...tutorial.sequence.map((_,j)=>{const d=document.createElement('span');d.className='nm-dot'+(j<input.length?' on':'');return d;}));
      el('instruction').textContent=done?tutorial.success:tutorial.steps[input.length];
      el('expr').textContent=input.length?input.map(format).join(' '):'?';
      const val=calc(input);
      el('value').textContent=done?'正解！ ＝ '+val:val===null?'入力中':'＝ '+val;
      el('expression').classList.toggle('win',done);
      el('feedback').textContent=feedback;
      el('keys').replaceChildren(...tutorial.choices.map(token=>{
        const b=button(keyLabel(token),'nm-practice-key'+(token===next?' suggested':''),()=>{
          if(completed())return;
          if(token!==tutorial.sequence[input.length]){feedback='光っているボタンを押してみよう。';renderPractice();return;}
          input.push(token);feedback='';renderPractice();
        });b.disabled=done||input.includes(token);return b;
      }));
      el('done').hidden=!done;
    }
    el('back').onclick=()=>showInfo(i);el('done').onclick=()=>showInfo(i);
    el('reset').onclick=()=>{input=[];feedback='';renderPractice();};
    renderPractice();
  }
  function startGame(i){
    stopTimers();screen='play';level=i;round=1;puzzle=null;score=0;best=bestFor(mode,level);
    root.innerHTML=`<div class="nm">
      <div class="nm-top"><button class="nm-menu-back" data-back>${mode==='timed'?'‹ 中断':'‹ レベル選択'}</button><div class="nm-score">★ <span data-score>0</span></div><span class="nm-best">ベスト <b data-best>—</b></span></div>
      <div class="nm-desc"><span>${MODES[mode].title} · Lv.${level+1}</span><span>第 <span data-round>1</span> 問</span></div>
      ${mode==='timed'?'<div class="nm-timer" data-timer><span>残り時間</span><strong data-seconds>60</strong><span>秒</span><div class="nm-timer-track"><div data-timer-fill></div></div></div>':''}
      <section class="nm-target" aria-label="目標の数字"><div class="nm-label">TARGET</div><div class="nm-big" data-target></div><div class="nm-dots" data-dots></div></section>
      <section class="nm-expression" data-expression aria-live="polite"><div class="nm-expr" data-expr>?</div><div class="nm-value" data-value>数字と記号を選ぼう</div></section>
      <div class="nm-label">数字</div><div data-numbers class="nm-numbers"></div>
      <div class="nm-label">記号</div><div data-ops class="nm-ops"></div>
      <div class="nm-actions"><button class="nm-action" data-reset>↻ リセット</button><button class="nm-action" data-undo>⌫ ひとつ戻す</button>${mode==='normal'?'<button class="nm-action" data-help>ヒント</button>':'<button class="nm-action" data-skip>スキップ</button>'}</div>
      <div class="nm-hint" data-hint hidden></div>${mode==='normal'?'<button data-next class="nm-next">別の問題</button>':''}
      <p class="nm-rule">すべての数字を1回ずつ使い、目標の数を作ろう。</p></div>`;
    el('back').onclick=()=>showLevels();
    el('reset').onclick=()=>{if(!active()||won)return;tokens=[];render();};
    el('undo').onclick=()=>{if(!active()||won)return;tokens.pop();render();};
    if(mode==='normal'){
      el('next').onclick=()=>{round++;newPuzzle();};
      el('help').onclick=showHint;
    }else{
      el('skip').onclick=()=>{if(!active()||won)return;round++;newPuzzle();};
    }
    newPuzzle();
    if(mode==='timed'){deadline=performance.now()+DURATION;clock=setInterval(tick,100);tick();}
  }
  function active(){
    if(disposed||screen!=='play')return false;
    if(mode==='timed'&&deadline&&performance.now()>=deadline){finishTimed();return false;}
    return true;
  }
  function tick(){
    if(screen!=='play'||mode!=='timed')return;
    const remaining=Math.max(0,deadline-performance.now());
    if(remaining<=0){finishTimed();return;}
    el('seconds').textContent=Math.ceil(remaining/1000);
    el('timer-fill').style.width=(remaining/DURATION*100)+'%';
    el('timer').classList.toggle('urgent',remaining<=10000);
  }
  function finishTimed(){
    if(screen!=='play'||mode!=='timed'||disposed)return;
    const previous=best;
    stopTimers();screen='result';saveBest();
    context.finish(score,`タイムアタック Lv.${level+1}：60秒で${score}問正解`);
    root.innerHTML=`<div class="nm nm-menu nm-result">
      <div class="nm-mode-tag">タイムアタック · Lv.${level+1}</div><h2>タイムアップ！</h2>
      <div class="nm-result-card"><span>正解数</span><strong>${score}<small> 問</small></strong><span>${score>previous?'★ NEW BEST':'ベスト '+best+'問'}</span></div>
      <button class="nm-next" data-retry>もう一度挑戦</button>
      <button class="nm-action nm-result-back" data-back>レベル選択へ</button>
      <button class="nm-action nm-result-back" data-mode>モード選択へ</button></div>`;
    el('retry').onclick=()=>startGame(level);el('back').onclick=()=>showLevels();el('mode').onclick=showModes;
  }
  function newPuzzle(){
    puzzle=generate(level,puzzle?.key);tokens=[];won=false;hintOpen=false;render();
  }
  function render(){
    if(screen!=='play')return;
    el('score').textContent=score;el('best').textContent=best||'—';el('round').textContent=round;el('target').textContent=puzzle.target;
    const used=tokens.filter(t=>t.id!==undefined);
    const values=tokens.map(t=>t.v);
    el('dots').replaceChildren(...puzzle.nums.map((_,i)=>{const d=document.createElement('div');d.className='nm-dot'+(i<used.length?' on':'');return d;}));
    el('numbers').style.gridTemplateColumns='repeat('+puzzle.nums.length+',minmax(0,1fr))';
    el('numbers').replaceChildren(...puzzle.nums.map((n,i)=>{
      const isUsed=used.some(t=>t.id===i);
      const b=button(n,'nm-number'+(isUsed?' used':''),()=>{if(!active()||won||!canAppend(tokens.map(t=>t.v),n)||tokens.some(t=>t.id===i))return;tokens.push({v:n,id:i});update();});
      b.disabled=won||isUsed||!canAppend(values,n);return b;
    }));
    const ops=LEVELS[level].ops;
    el('ops').style.gridTemplateColumns='repeat('+Math.min(6,ops.length)+',minmax(0,1fr))';
    el('ops').replaceChildren(...ops.map(o=>{
      const b=button(keyLabel(o),'nm-operator'+(['√','^','²','!'].includes(o)?' special':''),()=>{if(!active()||won||!canAppend(tokens.map(t=>t.v),o))return;if(tokens.length<70){tokens.push({v:o});update();}});
      if(TUTORIALS[o])b.title=TUTORIALS[o].title;b.disabled=won||!canAppend(values,o);return b;
    }));
    const val=calc(tokens.map(t=>t.v));
    el('expr').textContent=tokens.length?tokens.map(t=>format(t.v)).join(' '):'?';
    el('expression').classList.toggle('win',won);
    el('value').textContent=won?'正解！':val!==null?'＝ '+Number(val.toFixed(7))+(used.length===puzzle.nums.length?'':'　·　あと '+(puzzle.nums.length-used.length)+' 個'):tokens.length?'式を入力中':'数字と記号を選ぼう';
    el('reset').disabled=won||!tokens.length;el('undo').disabled=won||!tokens.length;
    if(mode==='normal'){
      el('help').disabled=won;el('next').textContent=won?'次の問題':'別の問題';el('next').classList.toggle('clear',won);
    }else el('skip').disabled=won;
    el('hint').hidden=!hintOpen||won;
  }
  function update(){
    if(!active())return;
    const v=calc(tokens.map(t=>t.v));
    if(!won&&v!==null&&Math.abs(v-puzzle.target)<1e-9&&tokens.filter(t=>t.id!==undefined).length===puzzle.nums.length){
      won=true;score++;
      if(mode==='normal'){
        saveBest();render();context.finish(score,`通常プレイ Lv.${level+1} クリア：${tokens.map(t=>format(t.v)).join(' ')} ＝ ${puzzle.target}（${score}問）`);
      }else{
        render();advance=setTimeout(()=>{advance=null;if(active()){round++;newPuzzle();}},280);
      }
      return;
    }
    render();
  }
  function showHint(){
    if(mode!=='normal'||won||!active())return;
    hintOpen=!hintOpen;const h=el('hint');h.replaceChildren();const message=document.createElement('div');
    const solution=puzzle.solution,special=solution.find(x=>['√','²','^','!'].includes(x));
    message.textContent=special?'解答例では「'+keyLabel(special)+'」を使うよ。':'解答例では '+solution.find(x=>['＋','−','×','÷'].includes(x))+' を使うよ。';
    h.append(message,button('解答例を見る','nm-action',()=>{message.textContent=solution.map(format).join(' ')+' ＝ '+puzzle.target;}));render();
  }
  showModes();
  return ()=>{disposed=true;stopTimers();css.remove();root.replaceChildren();};
}
