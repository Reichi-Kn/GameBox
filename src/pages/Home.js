import {games, categories, categoriesFor} from '../games/registry.js';
import {GameCard, setThumbnail} from '../components/GameCard.js';

function newGame(game) {
  const link = document.createElement('a');
  link.className = 'feature';
  link.href = '#/game/' + encodeURIComponent(game.id);
  link.innerHTML = `
    <img class="game-cover" alt="" width="640" height="360">
    <div>
      <strong>NEW</strong>
      <h2></h2>
      <p></p>
      <span>▶　プレイする</span>
    </div>`;
  setThumbnail(link.querySelector('img'), game);
  link.querySelector('h2').textContent = game.title;
  link.querySelector('p').textContent = game.description;
  return link;
}

export function renderHome(root, state, onFavorite, mode='all') {
  const favoritesOnly = mode === 'favorites';
  root.innerHTML = `
    <div class="home-heading">
      <h1>${favoritesOnly ? 'お気に入り' : 'ゲーム一覧'}</h1>
      <input type="search" placeholder="ゲームを検索" aria-label="ゲーム検索">
    </div>
    <div class="filters" role="group" aria-label="カテゴリー"></div>
    <section class="games-grid" aria-label="ゲーム"></section>`;
  const search = root.querySelector('input');
  const filters = root.querySelector('.filters');
  const grid = root.querySelector('.games-grid');
  const featured = games.findLast(game => game.isNew);
  if (!favoritesOnly && featured) root.prepend(newGame(featured));

  let selected = '';
  for (const name of ['', ...categories]) {
    const button = document.createElement('button');
    button.textContent = name || 'すべて';
    button.setAttribute('aria-pressed', !name);
    button.onclick = () => {
      selected = name;
      for (const item of filters.children) item.setAttribute('aria-pressed', item === button);
      button.scrollIntoView({block:'nearest', inline:'nearest'});
      refresh();
    };
    filters.append(button);
  }

  function toggle(id) {
    state = onFavorite(id);
    refresh();
  }

  function refresh() {
    grid.replaceChildren();
    const query = search.value.trim().toLowerCase();
    for (const game of games) {
      if (favoritesOnly && !state.favorites.includes(game.id)) continue;
      const labels = categoriesFor(game);
      if (selected && !labels.includes(selected)) continue;
      if (![game.title, game.description, ...labels].some(value => value.toLowerCase().includes(query))) continue;
      grid.append(GameCard(game, state, toggle));
    }
    if (!grid.childElementCount) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = favoritesOnly && !state.favorites.length
        ? 'ゲームのハートを押すと、ここに追加されます。' : '該当するゲームがありません。';
      grid.append(empty);
    }
  }
  search.oninput = refresh;
  refresh();
}
