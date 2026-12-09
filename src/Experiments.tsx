import * as React from 'react';
import type {Config,Mode} from './core.ts';
import type {Track} from './jobs.ts';
import {Icon} from './icons.tsx';
export interface Experiment {title:string;goal:string;mode:Mode;c:Partial<Config>;tracks:Track[];watch:string;why:string}
export const experiments:Experiment[]=[
  {title:'DFS と BFS',goal:'深く進む探索と、層で広がる探索を比べます。',mode:'search',c:{loop:22},tracks:[{id:'dfs'},{id:'bfs'}],watch:'最初の分岐でどのセルを取り出すか、一手ずつ見てください。',why:'Stack は最後、Queue は最初に入れた候補を展開します。'},
  {title:'BFS と Dijkstra',goal:'歩数と移動コストの違いを確かめます。',mode:'search',c:{weighted:true,loop:45,density:65,maxCost:12,seed:'42'},tracks:[{id:'bfs'},{id:'dijkstra'}],watch:'最終経路の歩数と総コストをそれぞれ比べてください。',why:'BFS は一歩を同じ長さとして数え、Dijkstra は移動先の重みを合計します。'},
  {title:'Dijkstra と A*',goal:'推定値で探索範囲が変わる様子を調べます。',mode:'search',c:{loop:40},tracks:[{id:'dijkstra'},{id:'astar'}],watch:'最適コストが一致したとき、探索済みセル数はどう変わりますか。',why:'一貫性のある推定は最適コストを保ちながら探索順を変えます。'},
  {title:'DFS 生成と Prim',goal:'一本道と分岐の生まれ方を比較します。',mode:'generate',c:{loop:0},tracks:[{id:'backtrack'},{id:'prim'}],watch:'完成時の行き止まり率と最長通路長を比べてください。',why:'DFS は現在の枝を伸ばし、Prim は領域全体の境界から選びます。'},
  {title:'Growing Tree の選択確率',goal:'最新セルを選ぶ割合で枝の形がどう変わるか調べます。',mode:'generate',c:{loop:0},tracks:[{id:'growing',options:{strategy:'mixed',mix:0}},{id:'growing',options:{strategy:'mixed',mix:50}},{id:'growing',options:{strategy:'mixed',mix:100}}],watch:'同じシードで、長く続く通路と枝分かれを探してください。',why:'最新セルほど直前に伸ばした枝を継続します。'},
  {title:'A* のヒューリスティック',goal:'推定距離の式だけを変えて比較します。',mode:'search',c:{loop:35},tracks:[{id:'astar',options:{heuristic:'manhattan'}},{id:'astar',options:{heuristic:'euclidean'}},{id:'astar',options:{heuristic:'zero'}}],watch:'同じセルの h と、完了時の展開回数を比べてください。',why:'ゼロ推定では Dijkstra と同じ優先順位になります。'}
];
export function Experiments({open}:{open:(x:Experiment)=>void}){return <div className="guides">{experiments.map((e,i)=><article key={e.title} className="panel guide"><div className="guide-icon"><Icon name={e.mode==='search'?'route':'layers'}/></div><small>実験 {String(i+1).padStart(2,'0')}</small><h2>{e.title}</h2><p>{e.goal}</p><details><summary>観察ポイントと考察</summary><p>{e.watch}</p><p>{e.why}</p></details><button className="subbtn" onClick={()=>open(e)}>実験を開く <Icon name="arrow" size={15}/></button></article>)}</div>;}
