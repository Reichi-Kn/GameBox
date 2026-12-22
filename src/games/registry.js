// ゲームを増やすときは、専用フォルダとここへの登録を追加するだけ。
export const games = [
  {id:'memory', title:'色の記憶', description:'同じ図形のペアを探そう。少ない手数で全ペアを揃えればクリア！', category:'パズル', icon:'✦', accent:'#8b83fb', duration:'約1〜3分', load:()=>import('./memory/Game.js')},
  {id:'quantum-gomoku', title:'量子五目並べ', description:'観測で石の色が確定する、確率と戦略の五目並べ。', category:'2人対戦', icon:'◉', accent:'#d6a259', duration:'9×9盤面', trackBest:false, load:()=>import('./quantum-gomoku/Game.js')},
  {id:'ultimate-tic-tac-toe', title:'九面三目', description:'9つの三目並べを組み合わせ、相手の次の盤面を決める戦略ゲーム。', category:'2人対戦', icon:'×○', accent:'#4fb6a8', duration:'持ち時間設定あり', trackBest:false, load:()=>import('./ultimate-tic-tac-toe/Game.js')},
];
export const getGame = id => games.find(game=>game.id===id);
