import {games,getGame} from './games/registry.js';
import {readState,saveState,recordResult} from './storage.js';
import {renderHome} from './pages/Home.js';
export function startApp(root){
  let state=readState(),cleanup=()=>{},revision=0;
  root.innerHTML='<header class="site-header"><a class="brand" href="#/" aria-label="GameBox ホーム"><img src="./app-icon.png" alt="" width="44" height="44">Game<span class="brand-accent">Box</span></a><nav aria-label="メインメニュー"><a href="#/" data-nav="home"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 10 12 3l9 7v11h-6v-7H9v7H3Z"/></svg>ホーム</a><a href="#/favorites" data-nav="favorites"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 21 4 13C-3 5 7 0 12 6 17 0 27 5 20 13Z"/></svg>お気に入り</a><a href="#/history" data-nav="history"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v6l4 2"/></svg>プレイ履歴</a></nav><button class="theme-toggle" aria-label="テーマを切り替える"></button></header><main class="main" id="main"></main><footer>GameBox <span>·</span> v0.1.0</footer>';
  const main=root.querySelector('main');const theme=root.querySelector('.theme-toggle');
  // ブラウザの全画面要求は、ゲームを選んだクリック中に行う。
  function enterFullscreen() {
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      main.requestFullscreen().catch(() => {
        // 許可されない環境ではCSSで表示領域いっぱいに広げる。
      });
    }
  }
  function leaveFullscreen() {
    if (document.fullscreenElement === main) document.exitFullscreen().catch(() => {});
  }
  function launch(event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !event.target.closest('a[href^="#/game/"]')) return;
    enterFullscreen();
  }
  function syncFullscreen() {
    const button = main.querySelector('.fullscreen-toggle');
    if (button) button.textContent = document.fullscreenElement === main ? '全画面解除' : '全画面';
  }
  main.addEventListener('click', launch);
  document.addEventListener('fullscreenchange', syncFullscreen);

  function applyTheme(){document.documentElement.dataset.theme=state.theme==='light'?'light':'dark';document.querySelector('meta[name="theme-color"]').content=state.theme==='light'?'#F7F4EF':'#28252f';theme.textContent=state.theme==='light'?'☾':'☀';}
  function persist(){saveState(state);applyTheme();}
  theme.onclick=()=>{state={...state,theme:state.theme==='light'?'dark':'light'};persist();};applyTheme();
  function toggleFavorite(id){state={...state,favorites:state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id]};persist();return state;}
  async function render(){const current=++revision;cleanup();cleanup=()=>{};main.replaceChildren();window.scrollTo(0,0);const route=location.hash.slice(1)||'/';const nav=route==='/favorites'?'favorites':route==='/history'?'history':route.startsWith('/game/')?'none':'home';for(const link of root.querySelectorAll('[data-nav]')){if(link.dataset.nav===nav)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
    root.classList.remove('playing');
    main.scrollTop = 0;
    if (nav !== 'none') leaveFullscreen();
    if(route==='/'||route==='/favorites'){renderHome(main,state,toggleFavorite,route==='/favorites'?'favorites':'all');return;}
    if(route==='/history'){main.innerHTML='<h1>プレイ履歴</h1><div class="history-list"></div>';const list=main.querySelector('.history-list');if(!state.history.length){list.innerHTML='<p class="empty">まだプレイ記録がありません。</p>';return;}for(const result of state.history){const item=document.createElement('article');item.className='history-item';const title=document.createElement('strong');title.textContent=getGame(result.id)?.title||result.id;const detail=document.createElement('span');detail.textContent=`${result.summary||'スコア '+result.score} · ${new Date(result.at).toLocaleString('ja-JP')}`;item.append(title,detail);list.append(item);}return;}
    if(route.startsWith('/game/')){let id;try{id=decodeURIComponent(route.slice(6));}catch{id='';}const game=getGame(id);if(game){
      root.classList.add('playing');
      main.innerHTML = `
        <div class="game-toolbar">
          <a class="back" href="#/">← ゲーム一覧</a>
          <h1></h1>
          <button class="fullscreen-toggle" type="button"></button>
        </div>
        <section class="game-host">読み込み中…</section>`;
      main.querySelector('h1').textContent = game.title;
      const host = main.querySelector('.game-host');
      const toggle = main.querySelector('.fullscreen-toggle');
      toggle.hidden = !document.fullscreenEnabled;
      toggle.onclick = () => document.fullscreenElement === main ? leaveFullscreen() : enterFullscreen();
      syncFullscreen();
      try{const module=await game.load();if(current!==revision)return;host.replaceChildren();cleanup=module.mount(host,{best:state.best[id]??null,finish:(score,summary)=>{if(current!==revision)return;state=recordResult(state,id,score,summary);persist();},back:()=>{location.hash='#/';}})||(()=>{});}catch(error){if(current===revision){host.textContent='ゲームを読み込めませんでした。もう一度お試しください。';console.error(error);}}return;}}
    leaveFullscreen();
    main.innerHTML='<h1>ゲームが見つかりません</h1><a class="back" href="#/">← ゲーム一覧へ</a>';
  }
  addEventListener('hashchange',render);render();
  return ()=>{
    main.removeEventListener('click', launch);
    document.removeEventListener('fullscreenchange', syncFullscreen);
    leaveFullscreen();
    root.classList.remove('playing');
    revision++;cleanup();removeEventListener('hashchange',render);};
}
