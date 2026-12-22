import {pigments,emptyRecipe,total,mix,hex,matchScore,makeTarget,half} from './logic.js';
export function mount(root,{best,finish}) {
  const css=document.createElement('link');
  css.rel='stylesheet';css.href=new URL('./style.css',import.meta.url).href;document.head.append(css);
  root.innerHTML=`<div class="color-palette">
    <div class="cp-head"><div><h2>色のアトリエ</h2><p>お題の色を、絵の具から作ろう。</p></div><div class="cp-best">ベスト <strong data-best>—</strong></div></div>
    <div class="cp-progress" aria-label="ラウンド進捗"></div>
    <div class="cp-board">
      <div class="cp-target"><div class="cp-label">お題 <span data-round></span></div><div class="cp-swatch" data-target></div><div class="cp-code" data-targethex></div></div>
      <div class="cp-work"><div class="cp-label">作った色 <span data-amount></span></div><div class="cp-dish" data-dish aria-label="ドラッグして絵の具を混ぜる"><div class="cp-paint" data-paint></div><div class="cp-drops" data-drops></div><span data-hint>下の絵の具を選んでね</span></div><div class="cp-code" data-yourhex>—</div></div>
    </div>
    <div class="cp-palette" aria-label="絵の具"></div>
    <div class="cp-actions"><button data-undo>↶ 戻す</button><button data-clear>洗う</button><button data-half>半分にする</button><button data-mix>混ぜる</button></div>
    <div class="cp-footer"><p data-status aria-live="polite">絵の具を追加して、ドラッグまたは「混ぜる」で混色。</p><button class="cp-primary" data-submit>採点する</button></div>
    <section class="cp-result" data-result hidden aria-live="polite"></section>
    <details class="cp-help"><summary>遊び方</summary><p>絵の具をタップして少しずつ追加します。混ぜると色が変わります。お題に近づいたら採点しましょう。全3問の平均点がスコアです。半分にすると色を変えずに量を減らせます。</p></details>
  </div>`;
  const ui=root.querySelector('.color-palette'), $=s=>ui.querySelector(s);
  const dish=$('[data-dish]'), paint=$('[data-paint]'), drops=$('[data-drops]'), palette=$('.cp-palette');
  let recipe,target,stack,blended,round,scores,locked,finished,drag=null,stroke=0;
  const max=3, count=v=>Number(v.toFixed(2)).toString();
  pigments.forEach((p,i)=>{
    const button=document.createElement('button');
    button.className='cp-pigment';button.type='button';button.style.setProperty('--pigment',hex(p.rgb));
    button.innerHTML=`<span class="cp-chip"></span><span class="cp-name">${p.name}</span><span class="cp-count">0</span>`;
    button.onclick=()=>{if(locked)return;save();recipe[i]++;blended=false;stroke=0;render();};
    palette.append(button);
  });
  function save(){stack.push({recipe:[...recipe],blended});}
  function render(){
    const n=total(recipe), color=mix(recipe);
    $('[data-round]').textContent=`${round} / ${max}`;
    $('[data-target]').style.background=hex(target.rgb);
    $('[data-targethex]').textContent=hex(target.rgb);
    $('[data-amount]').textContent=n?`${count(n)} 滴`:'0 滴';
    $('[data-best]').textContent=best==null?'—':Number(best).toFixed(1);
    $('.cp-progress').innerHTML=Array.from({length:max},(_,i)=>`<span class="${i<round-1?'done':i===round-1?'current':''}"></span>`).join('');
    const showBlend=blended&&n;
    paint.style.background=showBlend?hex(color):'transparent';
    paint.style.opacity=showBlend?'1':'0';
    drops.replaceChildren();
    if(!showBlend) recipe.forEach((v,i)=>{
      if(!v)return;const dot=document.createElement('i');
      dot.style.background=hex(pigments[i].rgb);
      dot.style.setProperty('--size',`${24+Math.min(48,Math.sqrt(v)*12)}px`);
      dot.style.left=`${22+((i*37)%60)}%`;dot.style.top=`${24+((i*23)%53)}%`;
      drops.append(dot);
    });
    $('[data-hint]').textContent=!n?'下の絵の具を選んでね':!blended?'指でこすって混ぜよう':'';
    $('[data-yourhex]').textContent=locked?hex(color):'';
    [...palette.children].forEach((b,i)=>{
      b.querySelector('.cp-count').textContent=count(recipe[i]);
      b.setAttribute('aria-label',`${pigments[i].name}を追加、現在 ${count(recipe[i])} 滴`);
      b.disabled=locked;
    });
    $('[data-undo]').disabled=locked||!stack.length;
    $('[data-clear]').disabled=locked||!n;
    $('[data-half]').disabled=locked||!n;
    $('[data-mix]').disabled=locked||!n||blended;
    $('[data-submit]').disabled=locked||!n||!blended;
  }
  function stir(){if(locked||!total(recipe)||blended)return;save();blended=true;stroke=0;render();paint.animate?.([{transform:'scale(.75) rotate(-8deg)'},{transform:'scale(1) rotate(0deg)'}],{duration:300,easing:'ease-out'});}
  $('[data-mix]').onclick=stir;
  dish.onpointerdown=e=>{if(locked||!total(recipe)||blended)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};dish.setPointerCapture(e.pointerId);};
  dish.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;stroke+=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;drops.style.transform=`rotate(${stroke*.6}deg)`;if(stroke>=110){drag=null;drops.style.transform='';stir();}};
  dish.onpointerup=dish.onpointercancel=()=>{drag=null;drops.style.transform='';};
  $('[data-undo]').onclick=()=>{const old=stack.pop();if(old){recipe=old.recipe;blended=old.blended;stroke=0;render();}};
  $('[data-clear]').onclick=()=>{save();recipe=emptyRecipe();blended=false;stroke=0;render();};
  $('[data-half]').onclick=()=>{save();recipe=half(recipe);stroke=0;render();};
  function next(){
    recipe=emptyRecipe();target=makeTarget(round);stack=[];blended=false;locked=false;drag=null;stroke=0;
    $('[data-result]').hidden=true;$('[data-status]').textContent='絵の具を追加して、ドラッグまたは「混ぜる」で混色。';render();
  }
  function start(){round=1;scores=[];finished=false;next();}
  $('[data-submit]').onclick=()=>{
    if(locked||!total(recipe)||!blended)return;
    locked=true;const color=mix(recipe),score=matchScore(target.rgb,color);scores.push(score);
    const last=round===max;const average=Math.round(scores.reduce((a,b)=>a+b,0)/scores.length*10)/10;
    if(last&&!finished){finished=true;best=Math.max(best??0,average);finish(average,`3問平均 ${average.toFixed(1)}点`);}
    const result=$('[data-result]');
    result.hidden=false;
    result.innerHTML=`<div><span>一致度</span><strong>${score.toFixed(1)}<small> / 100</small></strong><p>${score>=95?'お見事！':score>=80?'かなり近い色です！':'次はもっと近づけよう！'}</p>${last?`<p>3問の平均 <b>${average.toFixed(1)} 点</b></p>` : ''}</div><div class="cp-result-right"><div class="cp-result-swatches"><i style="background:${hex(target.rgb)}"></i><i style="background:${hex(color)}"></i></div><small>お題 ／ 作った色</small><button class="cp-primary" data-next>${last?'もう一度':'次のお題 →'}</button></div>`;
    $('[data-status]').textContent='採点完了';
    $('[data-next]').onclick=()=>{if(last)start();else{round++;next();}};
    render();result.scrollIntoView({block:'nearest',behavior:'smooth'});
  };
  start();
  return ()=>{css.remove();dish.onpointerdown=dish.onpointermove=dish.onpointerup=dish.onpointercancel=null;};
}
