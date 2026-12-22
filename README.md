# GameBox
ゲームを個別モジュールとして追加できるWebゲームポータルです。現在は「色の記憶」「量子五目並べ」「九面三目」を収録しています。

## VS Code で開く
1. ZIPを解凍し、VS Codeで `GameBox` フォルダを開く。
2. Node.jsをインストールしていない場合は、先にNode.jsをインストールする。
3. VS Codeのターミナルで `npm run dev` を実行する（依存パッケージのインストール不要）。
4. ブラウザで http://localhost:5173 を開く。停止は Ctrl+C。
5. `npm test` で基本ロジックをテストする。

## 構成
- `src/main.js`：アプリ起動
- `src/App.js`：画面管理、ルーティング、共通処理
- `src/games/registry.js`：ゲーム一覧の登録
- `src/games/memory/`：ゲーム本体・ロジック・専用CSS
- `src/components/GameCard.js`：共通カード
- `src/storage.js`：端末内のスコア・履歴・お気に入り保存
- `src/styles/common.css`：共通デザイン

## 新しいゲームを追加
1. `src/games/my-game/` フォルダを作る。
2. `Game.js` を作り、`mount(root, context)` 関数をエクスポートする。
3. `registry.js` の `games` に `{ id:'my-game', title:'新しいゲーム', description:'説明', category:'パズル', icon:'✦', accent:'#8b83fb', duration:'約2分', load:()=>import('./my-game/Game.js') }` を追加する。IDは重複禁止。
4. `mount` 内で root に画面を描画し、クリア時に `context.finish(score, '結果の説明')` を一度呼ぶ。スコアは高い方がベスト。`context.best` は以前のベスト、`context.back()` でホームに戻る。
5. `mount` の返り値にはタイマー、イベントリスナー、専用CSSなどを解除する関数を指定する。CSSはゲーム固有のクラス配下に限定する。

## GitHub
新しく空の `GameBox` リポジトリを作成し、解凍したフォルダをVS Codeで開いて初期化・コミット・公開（またはプッシュ）してください。最初は非公開リポジトリを推奨します。公開する場合、GitHub Pages の設定で `main` ブランチの `/ (root)` を選べばビルドなしで動く構成です。GitHub Pagesが利用可能なプラン・公開設定か確認してください。

この初版は外部パッケージ不要のES Modules（JavaScript）構成です。プレイ履歴はブラウザ単位で保存され、端末間同期・アカウント連携はまだありません。移植済みの2人対戦ゲームは勝敗を履歴に保存します（ハイスコアなし）。

## 既存HTMLゲームを追加する
各ゲームのHTMLを専用フォルダに `index.html` として配置し、`Game.js` から `mountEmbeddedGame` を呼び出します。既存ゲームのCSSやタイマーはiframeで分離されます。対戦の終了時には親へ `{type:"gamebox:result", summary:"結果"}` を同一オリジンのpostMessageで送ると履歴に記録されます。

## ゲームのサムネイル
ゲーム専用フォルダに16:9の画像（例 960×540px）を保存します。
例えば src/games/memory/thumbnail.webp を使うには、src/games/registry.js の該当ゲームに
`thumbnail:'./memory/thumbnail.webp'` を指定します。パスは registry.js 基準です。
未設定時や読み込み失敗時は共通の仮画像を表示します。

## ホームの登録情報
src/games/registry.js の各ゲームに `category:'2人対戦', tags:['ボードゲーム'], isNew:true` のように指定します。
category はカードの表示名、tags は追加の絞り込み条件です。新しい分類も自動で一覧に加わります。
isNew が true の最後の登録を新着欄に表示します。指定がない場合は新着欄を省略します。
