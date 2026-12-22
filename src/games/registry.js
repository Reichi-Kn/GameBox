// ゲームを増やすときは、専用フォルダとここへの登録を追加するだけ。
export const games = [
  {id:'memory', title:'色の記憶', description:'同じ図形のペアを探そう。少ない手数で全ペアを揃えればクリア！', category:'パズル', icon:'✦', accent:'#8b83fb', duration:'約1〜3分', load:()=>import('./memory/Game.js')},
];
export const getGame = id => games.find(game=>game.id===id);
