const gamesDir = new URL('../games/', import.meta.url);
const placeholder = new URL('placeholder.svg', gamesDir);

export function setThumbnail(image, game) {
  image.onerror = () => {
    image.onerror = null;
    image.src = placeholder;
  };
  image.src = game.thumbnail ? new URL(game.thumbnail, gamesDir) : placeholder;
}

export function GameCard(game, state, onFavorite) {
  const card = document.createElement('article');
  card.className = 'game-card';
  card.innerHTML = `
    <a class="game-link">
      <img class="game-cover" alt="" width="640" height="360">
      <div class="game-info">
        <h2></h2>
        <span class="category"></span>
        <p></p>
        <span class="game-meta"></span>
      </div>
    </a>
    <button class="favorite" type="button">
      <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
        <path d="M12 21C9 18 2 13 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 5-7 10-10 13Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      </svg>
    </button>`;
  card.querySelector('a').href = '#/game/' + encodeURIComponent(game.id);
  setThumbnail(card.querySelector('img'), game);
  card.querySelector('.category').textContent = game.category || 'その他';
  card.querySelector('h2').textContent = game.title;
  card.querySelector('p').textContent = game.description;
  const best = state.best[game.id];
  card.querySelector('.game-meta').textContent = game.duration +
    (game.trackBest !== false && best != null ? ' ・ ベスト ' + best : '');

  const favorite = card.querySelector('button');
  favorite.setAttribute('aria-label', game.title + 'のお気に入り');
  favorite.setAttribute('aria-pressed', state.favorites.includes(game.id));
  favorite.onclick = () => onFavorite(game.id);
  return card;
}
