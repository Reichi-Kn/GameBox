import {games,getGame} from './games/registry.js';
import {readState,saveState,recordResult} from './storage.js';
import {renderHome} from './pages/Home.js';
export function startApp(root){
  let state=readState(),cleanup=()=>{},revision=0;
  root.innerHTML='<header class="site-header"><a class="brand" href="#/" aria-label="GameBox ホーム"><span class="brand-mark">▦</span> Game<span class="brand-accent">Box</span></a><nav aria-label="メインメニュー"><a href="#/" data-nav="home">ゲーム一覧</a><a href="#/favorites" data-nav="favorites">お気に入り</a><a href="#/history" data-nav="history">プレイ履歴</a></nav><button class="theme-toggle" aria-label="テーマを切り替える"></button></header><main class="main" id="main"></main><footer>GameBox <span>·</span> v0.1.0</footer>';
  const main=root.querySelector('main');const theme=root.querySelector('.theme-toggle');
  function applyTheme(){document.documentElement.dataset.theme=state.theme==='light'?'light':'dark';theme.textContent=state.theme==='light'?'☾':'☀';}
  function persist(){saveState(state);applyTheme();}
  theme.onclick=()=>{state={...state,theme:state.theme==='light'?'dark':'light'};persist();};applyTheme();
  function toggleFavorite(id){state={...state,favorites:state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id]};persist();render();}
  async function render(){const current=++revision;cleanup();cleanup=()=>{};main.replaceChildren();const route=location.hash.slice(1)||'/';const nav=route==='/favorites'?'favorites':route==='/history'?'history':route.startsWith('/game/')?'none':'home';for(const link of root.querySelectorAll('[data-nav]')){if(link.dataset.nav===nav)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
    if(route==='/'||route==='/favorites'){renderHome(main,state,toggleFavorite,route==='/favorites'?'favorites':'all');return;}
    if(route==='/history'){main.innerHTML='<h1>プレイ履歴</h1><div class="history-list"></div>';const list=main.querySelector('.history-list');if(!state.history.length){list.innerHTML='<p class="empty">まだプレイ記録がありません。</p>';return;}for(const result of state.history){const item=document.createElement('article');item.className='history-item';const title=document.createElement('strong');title.textContent=getGame(result.id)?.title||result.id;const detail=document.createElement('span');detail.textContent=`${result.summary||'スコア '+result.score} · ${new Date(result.at).toLocaleString('ja-JP')}`;item.append(title,detail);list.append(item);}return;}
    if(route.startsWith('/game/')){let id;try{id=decodeURIComponent(route.slice(6));}catch{id='';}const game=getGame(id);if(game){const back=document.createElement('a');back.href='#/';back.className='back';back.textContent='← ゲーム一覧';const heading=document.createElement('h1');heading.textContent=game.title;const host=document.createElement('section');host.className='game-host';host.textContent='読み込み中…';main.append(back,heading,host);try{const module=await game.load();if(current!==revision)return;host.replaceChildren();cleanup=module.mount(host,{best:state.best[id]??null,finish:(score,summary)=>{if(current!==revision)return;state=recordResult(state,id,score,summary);persist();},back:()=>{location.hash='#/';}})||(()=>{});}catch(error){if(current===revision){host.textContent='ゲームを読み込めませんでした。もう一度お試しください。';console.error(error);}}return;}}
    main.innerHTML='<h1>ゲームが見つかりません</h1><a class="back" href="#/">← ゲーム一覧へ</a>';
  }
  addEventListener('hashchange',render);render();
  return ()=>{revision++;cleanup();removeEventListener('hashchange',render);};
}
