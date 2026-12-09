import { coord, ends, estimate } from './core.ts';
import { lessons, stepOf } from './education.ts';
import { read } from './events.ts';
import type { Op } from './events.ts';
import type { Run } from './simulation.ts';

const names: Record<Op, string> = {
  root: '起点の確定', open: '通路の開通', wall: '仕切り壁の設置',
  active: '候補の追加', remove: '候補の取り出し', walk: 'ランダムウォーク',
  erase: 'ループの消去', scan: '再開地点の走査', region: '分割領域の選択',
  merge: '集合の結合', run: '横区間の終了', round: '深さ制限の設定',
  push: '候補への登録', pop: '探索セルの展開', check: '隣接セルの判定',
  path: '最終経路の描画', done: '完了', loop: 'ループの追加',
  skip: '閉路の判定', goal: 'ゴールの確定', commitWalk: '経路の確定',
  stale: '古い候補の除外', boundary: '通過口の確保', choice: '掘削位置の選択',
};

export const decisions = [
  '', '候補に追加できます。', 'すでに同等以上の条件で発見済みです。',
  '次の一歩が深さ制限を超えます。', 'より安い経路が見つかりました。',
  '新しい経路のコストは既知の値以上です。', '反対側から調べた経路につながります。',
];

function phaseName(run: Run, step: number, op: Op, v: number, arg: number): string {
  if (op === 'push' && arg >= -2 && arg < 0) return '開始候補の登録';
  if (op === 'push' && (run.id === 'dijkstra' || run.id === 'astar')) return '距離の更新';
  if (op === 'pop' && run.id === 'bidirectional') return arg ? 'ゴール側の展開' : 'スタート側の展開';
  if (op === 'remove' && run.id === 'backtrack') return 'バックトラック';
  if (op === 'remove' && run.id === 'growing') return '活動セルの終了';
  if ((op === 'active' || op === 'remove') && run.id === 'prim') return op === 'active' ? '境界の拡張' : '境界セルの選択';
  if (op === 'active' && run.id === 'wilson') return '仮経路の更新';
  if (op === 'open' && run.id === 'wilson') return '経路の確定';
  if (op === 'region' && run.id === 'eller') return '行の処理開始';
  if (op === 'open' && run.id === 'eller') return Math.floor(v / run.maze.cols) === Math.floor(arg / run.maze.cols) ? '行内の接続' : '次の行への接続';
  if (op === 'open' && run.id === 'hunt' && step > 1 && read(run.tape, step - 2)[0] === 'scan') return '再開地点の接続';
  if (op === 'active' && run.id === 'sidewinder') return '横区間の更新';
  if (op === 'choice' && run.id === 'binary') return '掘削方向の選択';
  return names[op];
}

export function describeStep(run: Run, step: number) {
  if (!step) return { phase: '開始前', detail: '「一手進む」で最初の操作を確認できます。' };
  const [op, v, arg, value] = read(run.tape, step - 1);
  const phase = phaseName(run, step, op, v, arg);
  const cell = coord(run.maze, v);
  const lesson = lessons[run.id];
  const line = stepOf(run.id, op);
  let detail = line < 0 ? '' : lesson.steps[line][0];
  if (op === 'check') detail = cell + ' → ' + coord(run.maze, arg) + '　' + decisions[value];
  else if (op === 'round') detail = '探索の深さ制限を ' + arg + ' に設定します。';
  else if (op === 'open') detail = coord(run.maze, arg) + ' と ' + cell + ' の間に通路を開きます。';
  else if (op === 'path') detail = cell + ' までの経路を表示します。累積コストは ' + value + ' です。';
  else if (op === 'push' && arg < 0 && arg >= -2) detail = cell + ' を最初の候補に登録します。';
  else if (op === 'push' && run.id === 'astar') {
    const h = estimate(run.maze, v, ends(run.c, run.maze)[1], run.c.heuristic);
    detail = cell + ' を候補に登録します。g = ' + value + '、h = ' + Number(h.toFixed(2)) + '、f = ' + Number((value + h).toFixed(2)) + ' です。';
  } else if (v >= 0 && op !== 'done') detail = cell + '　' + detail;
  return { phase, detail };
}
