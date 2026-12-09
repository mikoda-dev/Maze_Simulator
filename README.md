# Maze Lab

迷路生成11種類と経路探索7種類を、ブラウザで一手ずつ観察する日本語の学習アプリです。同じシードで迷路を再現し、盤面・疑似コード・探索候補・統計を同じ時点で比較できます。

## 起動

Node.js 22 と npm を使います。開発版は `feat/maze-lab` ブランチにあります。

```sh
git clone --branch feat/maze-lab git@github.com:mikoda-dev/Maze_Simulator.git
cd Maze_Simulator
npm install
npm run dev
```

ターミナルに表示されたローカルURLをブラウザで開きます。ビルドは `npm run build`、ビルドしたアプリの確認は `npm run preview` です。

## 最初の実験

1. 「シミュレーター」を開き、探索アルゴリズムに「幅優先探索」を選びます。開始前の盤面で止まっています。
2. **一手進む**を3回押します。出発点を候補に登録し、キューの先頭を取り出し、隣接セルを判定する順序を「現在のフェーズ」で確認できます。
3. **一手戻る**を押すと、直前の盤面とフェーズに戻ります。「疑似コード」タブでは実行中の行を、「内部状態」タブではその時点の候補を確認できます。
4. 「実験ガイド」から「BFS と Dijkstra」を開き、最後まで実行します。初期条件では BFS が24歩・コスト134、Dijkstra が26歩・コスト98です。経路をたどると、歩数を増やして高コストのセルを避けた箇所が分かります。

## 実験に使える機能

| 画面 | 操作 |
| --- | --- |
| シミュレーター | 再生・一時停止・一手送り・巻き戻し・タイムライン移動、セルをクリックして重みや親セルを確認 |
| 同時比較 | 最大4画面。盤面タイトルをクリックして、解説とインスペクターの対象を切り替え |
| ベンチマーク | 固定条件、サイズ別、ループ率別で反復計測。平均・中央値・標準偏差を比較し、各試行をCSV・JSONで保存 |
| 実験ガイド | DFSとBFS、BFSとDijkstra、DijkstraとA*、DFS生成とPrim、Growing Treeの選択確率、A*のヒューリスティックの6実験 |

「詳細設定」で幅・高さ、出発点・ゴールを変更できます。右上にテーマと音声の設定があります。効果音を有効にすると、前進再生中に Web Audio API で合成した音が鳴ります。

**生成**では Recursive Backtracking、Randomized Prim、Randomized Kruskal、Growing Tree、Wilson、Hunt and Kill、Aldous–Broder、Eller、Sidewinder、Binary Tree、Recursive Division を選べます。

**探索**では DFS、BFS、Dijkstra、A*、Greedy Best-First Search、Bidirectional BFS、IDDFS を選べます。

## テスト

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest で連結性、完全迷路の条件、経路の最適性、境界条件、履歴復元を検証します。Playwright はビルド後のアプリを起動し、一手送り・フェーズ表示・比較・ベンチマークなどを操作します。

盤面の表現、履歴の再生、計測条件については[設計と参考文献](docs/architecture.md)を参照してください。
