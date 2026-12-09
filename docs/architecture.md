# 設計と参考文献

## 盤面と乱数

`src/core.ts` は矩形の論理セルを行順の整数IDで表します。各セルの4ビットに北・東・南・西の通行可否を保持し、一つの辺を変更すると両端のビットが更新されます。画面のサイズ表記は外壁を含むブロック数です。31 × 23 ブロックなら論理セルは15列 × 11行です。

生成・追加開通・重みにはシードから決まる乱数列を使います。完全迷路の生成後に残った内部壁を並べ替え、`round(壁の数 × ループ率 / 100)` 本を開きます。探索の初期コストは0で、一歩ごとに移動先の論理セルの重みを足します。

## 生成と探索

`src/generation.ts` と `src/search.ts` は盤面を処理し、必要に応じてコールバックへイベントを渡します。表示や音声を呼び出さないため、同じ実装を対話的な再生とベンチマークの両方で実行できます。比較する探索は同じ生成済み盤面を読みます。生成方式の比較ではシードが同じでも、各方式の乱数の使い方に応じて盤面が変わります。

BFS はキューで最小歩数を、Dijkstra は優先度付きキューで最小コストを求めます。A* は実コストと推定値の和を用います。4方向移動・重み1以上の条件で、マンハッタン距離、ユークリッド距離、ゼロ推定を選べます。IDDFS の展開回数には、深さ制限を増やしたときの再訪も含まれます。

## 一手を再現する流れ

1. Worker がアルゴリズムを実行します。通路の開通、候補の登録、隣接判定などのイベントを8バイトずつ記録します。
2. `Timeline.seek` が目的の手数まで差分を適用します。巻き戻しでは保存済みの途中状態を複製してから再生するため、候補、親セル、集合、統計も復元されます。長い履歴では途中状態をWorkerで準備し、イベント配列のバッファを画面側へ転送します。
3. Canvas が現在の状態を描画します。手数0は開始前で、手数 *n* のフェーズと疑似コードは履歴の *n − 1* 番目のイベントから決まります。同じ手数を見れば、再生・逆方向の操作・シークで同じ説明が得られます。
4. 同時比較では各盤面の実際の手数を使います。早く完了した盤面は完了状態を保ちます。

| 実装 | 担当 |
| --- | --- |
| `src/events.ts`、`src/simulation.ts` | イベントの符号化、状態の更新、チェックポイント、巻き戻し |
| `src/education.ts`、`src/phases.ts` | アルゴリズム解説、疑似コード行、実行フェーズ |
| `src/Board.tsx`、`src/Inspector.tsx` | Canvas描画、セルの詳細と内部状態の表示 |
| `src/worker.ts`、`src/statistics.ts` | 逐次計測、生成後のグラフ解析と集計 |
| `src/audio.ts` | 前進再生に合わせた効果音の合成 |

## 計測の読み方

ベンチマークは各条件をウォームアップし、試行ごとに実行順をずらします。経路探索では迷路生成が終わってから測り始めます。描画、音声、アニメーションの待ち時間は計算時間から除きます。短い処理はブラウザの時計分解能の影響を受けるため、複数回の平均・中央値と、展開回数の両方を確認できます。

通路長の集計は次数2の中間セルをまとめた区間の辺数です。独立閉路数は「辺数 − 頂点数 ＋ 連結成分数」、完全迷路は「連結かつ辺数が頂点数 − 1」です。

## 参考文献

- Jamis Buck, *Maze Generation: Algorithm Recap*。各生成方式に対応する記事と動作例へのリンクがあります。[Algorithm Recap](https://weblog.jamisbuck.org/2011/2/7/maze-generation-algorithm-recap)
- Red Blob Games, *Introduction to the A* Algorithm*。「Breadth First Search」「Movement costs」「Heuristic search」「A* algorithm」で候補の取り出し順を比較できます。[Introduction to A*](https://www.redblobgames.com/pathfinding/a-star/introduction.html)
- Poole & Mackworth, *Artificial Intelligence: Foundations of Computational Agents*。第3章 §3.5 の幅優先、深さ優先、反復深化を参照しています。[Uninformed Search Strategies](https://artint.info/3e/html/ArtInt3e.Ch3.S5.html)
- NetworkX, *Shortest paths in unweighted graphs*。`bidirectional_shortest_path` と `_bidirectional_pred_succ` が両端の層を接続する手順を示しています。[実装と関数解説](https://networkx.org/documentation/stable/_modules/networkx/algorithms/shortest_paths/unweighted.html)
