import {pigments,emptyRecipe,total,mix,hex,matchScore,makeTarget,half} from './logic.js';
import {paintViewport,copyPaint,addDrop,shrinkPaint,stirPaint,finishPaint,drawPaint} from './paint.js';
export function mount(root,{best,finish}) {
  const css=document.createElement('link');
  css.rel='stylesheet';css.href=new URL('./style.css',import.meta.url).href;document.head.append(css);
  root.innerHTML=`<div class="color-palette">
    <div class="cp-head"><div><h2>色のアトリエ</h2><p>お題の色を、絵の具から作ろう。</p></div><div class="cp-best">ベスト <strong data-best>—</strong></div></div>
    <div class="cp-progress" aria-label="ラウンド進捗"></div>
    <div class="cp-board">
      <div class="cp-target"><div class="cp-label">お題 <span data-round></span></div><div class="cp-swatch" data-target></div><div class="cp-code" data-targethex></div></div>
      <div class="cp-work"><div class="cp-label">作った色 <span data-amount></span></div><div class="cp-dish" data-dish aria-label="ドラッグして絵の具を混ぜる"><canvas data-paint aria-hidden="true"></canvas><span data-hint>下の絵の具を選んでね</span></div><div class="cp-mix-meter"><div data-mixbar></div></div><div class="cp-code" data-yourhex>—</div></div>
    </div>
    <div class="cp-palette" aria-label="絵の具"></div>
    <div class="cp-actions"><button data-undo>↶ 戻す</button><button data-clear>洗う</button><button data-half>半分にする</button><button data-mix>自動混色</button></div>
    <div class="cp-footer"><p data-status aria-live="polite">絵の具を追加して、指でこすって混ぜよう。</p><button class="cp-primary" data-submit>採点する</button></div>
    <section class="cp-result" data-result hidden aria-live="polite"></section>
    <details class="cp-help"><summary>遊び方</summary><p>絵の具をタップして少しずつ追加します。絵の具の上を指でこすって混ぜます。自動混色も使えます。お題に近づいたら採点しましょう。全3問の平均点がスコアです。半分にすると色を変えずに量を減らせます。</p></details>
  </div>`;
  const ui=root.querySelector('.color-palette'), $=s=>ui.querySelector(s);
  const dish=$('[data-dish]'), paint=$('[data-paint]'), palette=$('.cp-palette');
  let recipe,target,stack,blended,round,scores,locked,finished,drag=null,progress=0,marks=[],cursor=null;
  const max=3, count=v=>v>0&&v<.01?'<0.01':Number(v.toFixed(2)).toString();
  let frame=0,toolReturn=null;
  const parked={x:315,y:165,tilt:0,parked:true};
  const arrivals=new Map();
  function draw(){
    if(frame)return;
    frame=requestAnimationFrame(now=>{
      frame=0;
      const shown=marks.map(m=>{
        const entry=arrivals.get(m);
        if(!entry)return m;
        const t=Math.max(0,Math.min(1,(now-entry.at)/310));
        if(t>=1){arrivals.delete(m);return m;}
        const eased=1-(1-t)**3,scale=.12+.88*eased;
        const x=entry.x+(m.x-entry.x)*eased;
        const y=entry.y+(m.y-entry.y)*eased-24*Math.sin(Math.PI*t);
        return {...m,x,y,rx:m.rx*scale,ry:m.ry*scale};
      });
      let tool=cursor||parked;
      if(!cursor&&toolReturn){
        const t=Math.max(0,Math.min(1,(now-toolReturn.at)/180)),ease=1-(1-t)**3;
        tool={x:toolReturn.x+(parked.x-toolReturn.x)*ease,y:toolReturn.y+(parked.y-toolReturn.y)*ease,tilt:(toolReturn.tilt||0)*(1-ease),parked:t>=1};
        if(t>=1)toolReturn=null;
      }
      drawPaint(paint,shown,tool);
      if(arrivals.size||toolReturn)draw();
    });
  }
  function resize(){
    const box=paint.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    paint.width=Math.max(1,Math.round(box.width*dpr));paint.height=Math.max(1,Math.round(box.height*dpr));draw();
  }
  const observer=new ResizeObserver(resize);observer.observe(dish);
  function point(e){const r=paint.getBoundingClientRect();const view=paintViewport(r.width,r.height);return {x:(e.clientX-r.left-view.x)/view.scale,y:(e.clientY-r.top-view.y)/view.scale};}
  pigments.forEach((p,i)=>{
    const button=document.createElement('button');
    button.className='cp-pigment';button.type='button';button.style.setProperty('--pigment',hex(p.rgb));
    button.innerHTML=`<span class="cp-chip"></span><span class="cp-name">${p.name}</span><span class="cp-count">0</span>`;
    button.onclick=()=>{
      if(locked)return;
      save();recipe[i]++;addDrop(marks,p.rgb);
      const rect=paint.getBoundingClientRect(),view=paintViewport(rect.width,rect.height),b=button.getBoundingClientRect();
      const originX=(b.left+b.width/2-rect.left-view.x)/view.scale;
      for(const m of marks.slice(-6))arrivals.set(m,{at:performance.now(),x:originX,y:254});
      // Remove animation entries for marks discarded by the simulation cap.
      for(const m of arrivals.keys())if(!marks.includes(m))arrivals.delete(m);
      blended=false;progress=0;render();
    };
    palette.append(button);
  });
  function save(){stack.push({recipe:[...recipe],blended,progress,marks:copyPaint(marks)});}
  function render(){
    const n=total(recipe), color=mix(recipe);
    $('[data-round]').textContent=`${round} / ${max}`;
    $('[data-target]').style.background=hex(target.rgb);
    $('[data-targethex]').textContent=hex(target.rgb);
    $('[data-amount]').textContent=n?`${count(n)} 滴`:'0 滴';
    $('[data-best]').textContent=best==null?'—':Number(best).toFixed(1);
    $('.cp-progress').innerHTML=Array.from({length:max},(_,i)=>`<span class="${i<round-1?'done':i===round-1?'current':''}"></span>`).join('');
    renderMix();draw();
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
  function renderMix(){
    const n=total(recipe);
    $('[data-mixbar]').style.width=`${Math.round(progress*100)}%`;
    $('[data-hint]').textContent=!n?'下の絵の具を選んでね':blended?'':`指で混ぜる • ${Math.round(progress*100)}%`;
    $('[data-mix]').disabled=locked||!n||blended;
    $('[data-submit]').disabled=locked||!n||!blended;
  }
  function stir(){
    if(locked||!total(recipe)||blended)return;
    save();arrivals.clear();progress=1;blended=true;finishPaint(marks,mix(recipe));render();
  }
  $('[data-mix]').onclick=stir;
  dish.onpointerdown=e=>{
    if(locked||!total(recipe)||drag)return;
    arrivals.clear();toolReturn=null;cursor=point(e);drag={...cursor,id:e.pointerId,saved:false};dish.setPointerCapture(e.pointerId);draw();
  };
  dish.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const to=point(e);
    if(Math.hypot(to.x-drag.x,to.y-drag.y)<.5)return;
    if(!drag.saved){save();drag.saved=true;$('[data-undo]').disabled=false;}
    progress=stirPaint(marks,drag,to,mix(recipe),progress);
    blended=progress>=1;
    const tilt=Math.max(-1,Math.min(1,(to.x-drag.x)/12));Object.assign(drag,to);cursor={...to,tilt};renderMix();draw();
  };
  dish.onpointerup=dish.onpointercancel=dish.onlostpointercapture=()=>{if(cursor)toolReturn={...cursor,at:performance.now()};drag=null;cursor=null;draw();};
  $('[data-undo]').onclick=()=>{const old=stack.pop();if(old){arrivals.clear();recipe=old.recipe;blended=old.blended;progress=old.progress;marks=old.marks;render();}};
  $('[data-clear]').onclick=()=>{save();arrivals.clear();recipe=emptyRecipe();marks=[];blended=false;progress=0;render();};
  $('[data-half]').onclick=()=>{save();arrivals.clear();recipe=half(recipe);shrinkPaint(marks);render();};
  function next(){
    arrivals.clear();toolReturn=null;recipe=emptyRecipe();target=makeTarget(round);stack=[];blended=false;locked=false;drag=null;cursor=null;progress=0;marks=[];
    $('[data-result]').hidden=true;$('[data-status]').textContent='絵の具を追加して、指でこすって混ぜよう。';render();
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
  start();resize();
  return ()=>{observer.disconnect();arrivals.clear();if(frame)cancelAnimationFrame(frame);css.remove();dish.onpointerdown=dish.onpointermove=dish.onpointerup=dish.onpointercancel=dish.onlostpointercapture=null;};
}

