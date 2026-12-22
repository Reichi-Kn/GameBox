// ゲームを増やすときは、専用フォルダとここへの登録を追加するだけ。
export const games = [
  {id:'memory', thumbnail:'./memory/thumbnail.svg', title:'色の記憶', description:'同じ図形のペアを探そう。少ない手数で全ペアを揃えればクリア！', category:'パズル', tags:['1人用'], icon:'✦', accent:'#8b83fb', duration:'約1〜3分', load:()=>import('./memory/Game.js')},
  {id:'quantum-gomoku', thumbnail:'./quantum-gomoku/thumbnail.svg', title:'量子五目並べ', description:'観測で石の色が確定する、確率と戦略の五目並べ。', category:'2人対戦', tags:['ボードゲーム'], icon:'◉', accent:'#d6a259', duration:'9×9盤面', trackBest:false, load:()=>import('./quantum-gomoku/Game.js')},
  {id:'ultimate-tic-tac-toe', thumbnail:'./ultimate-tic-tac-toe/thumbnail.svg', title:'九面三目', description:'9つの三目並べを組み合わせ、相手の次の盤面を決める戦略ゲーム。', category:'2人対戦', tags:['ボードゲーム'], icon:'×○', accent:'#4fb6a8', duration:'持ち時間設定あり', trackBest:false, load:()=>import('./ultimate-tic-tac-toe/Game.js')},
  {id:'color-palette', isNew:true, title:'色のアトリエ', description:'絵の具を混ぜて、お題の色に近づけよう。3問の一致度にチャレンジ！', category:'パズル', tags:['1人用'], icon:'🎨', accent:'#d7b0c9', duration:'約2〜4分', load:()=>import('./color-palette/Game.js')},
];
export const getGame = id => games.find(game=>game.id===id);

export const categoriesFor = game => [game.category || 'その他', ...(game.tags ?? [])];
export const categories = [...new Set([
  '1人用', '2人対戦', 'パズル', 'ボードゲーム', 'アクション', 'その他',
  ...games.flatMap(categoriesFor)
])];
