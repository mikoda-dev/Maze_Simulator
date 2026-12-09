import * as React from 'react';
import {useState} from 'react';
import {coord,ends,estimate} from './core.ts';
import type {Run,Frame} from './simulation.ts';
import {lessons,stepOf} from './education.ts';
import {read} from './events.ts';
import {Icon} from './icons.tsx';
const fmt=(n:number)=>Number.isInteger(n)?String(n):n.toLocaleString('ja-JP',{maximumFractionDigits:2});
const decisions=['','未発見、またはより浅く到達できます。次の候補に加えます。','この方向からはすでに同等以上の条件で発見済みです。','次の一歩が深さ制限を超えます。','既知の経路より安く到達できます。累積コストを更新します。','新しい経路のコストは既知の値以上です。','反対側の探索が到達済みです。二つの経路がつながります。'];
export function Inspector({run,frame:s,cell}:{run:Run;frame:Frame;cell:number|null}){
  const [tab,select]=useState('統計');const lesson=lessons[run.id],m=run.maze,gen=run.mode==='generate',end=s.steps===run.tape.length;
  const e=s.steps?read(run.tape,s.steps-1):null,line=stepOf(run.id,e?.[0]);
  const stats:[string,string,string][]=[];
  function add(label:string,n:string|number|null,definition:string){stats.push([label,n===null?'対象外':typeof n==='number'?fmt(n):n,definition]);}
  add('処理ステップ',s.steps,'再生したイベントの累積件数です。');
  add('計算時間',end?run.ms.toFixed(3)+' ms':'完了時','同一条件を記録なしで再計算した時間です。描画や待機を含みません。');
  if(!gen){
    add('ユニーク探索数',s.unique,'一度以上展開した論理セルの種類数です。');add('展開回数',s.expanded,'重複を含むセル展開数です。');add('隣接判定',s.checks,'通行できる隣への判定回数です。');
    add('候補への追加',s.added,'初期候補も含む登録数です。');add('最大候補数',s.peak,'候補データ構造に同時に保持した最大件数です。');
    add('距離更新',run.id==='astar'||run.id==='dijkstra'?Math.max(0,s.added-1):null,'開始点を除く累積コストの改善回数です。');
    add('探索領域',(100*s.unique/m.edges.length).toFixed(1)+'%','ユニーク探索数 ÷ 論理セル数です。');
    add('経路長',s.pathLength<0?'—':s.pathLength,'描画済みの経路の辺数です。');add('総移動コスト',s.pathLength<0?'—':s.cost,'移動先のセルの重みを合計します。出発点は0です。');
    add('最適コストとの差',end&&run.result?.cost!=null&&run.best!=null?run.result.cost-run.best:'—','最終コストから Dijkstra の最小コストを引きます。');
    add('探索結果',end?(run.result?.path.length?'到達':'到達不可'):'探索中','ゴールへの有効な経路の有無です。');
  }else{
    add('掘削回数',run.id==='division'&&run.c.loop===0?null:s.cuts,'通常の開通とループ追加で取り除いた壁の数です。');
    add('ランダムウォーク',['aldous','wilson'].includes(run.id)?s.walks:null,'ランダムに隣へ移動した回数です。');
    add('バックトラック',run.id==='backtrack'?s.backs:null,'伸ばせないスタック要素を取り除いた回数です。');
    const t=run.shape;
    for(const [name,val,def] of [['行き止まり',t.dead,'次数1のセル数'],['行き止まり率',t.deadRate.toFixed(1)+'%','行き止まり数 ÷ 論理セル数'],['分岐点',t.branches,'次数3以上のセル数'],['平均通路長',t.corridorMean,'次数2の中間点をまとめた区間の平均辺数'],['最長通路長',t.corridorMax,'同じ区間の最大辺数'],['通路ブロック',t.passages,'論理セルと開通した辺の合計'],['壁の割合',t.wallRate.toFixed(1)+'%','描画ブロック全体に占める壁の割合'],['独立閉路',t.cycles,'辺数 − 頂点数 ＋ 連結成分数'],['連結',t.connected?'はい':'いいえ','全セルを訪問できるか'],['完全迷路',t.perfect?'はい':'いいえ','連結かつ辺数 = 頂点数 − 1']] as const)add(name,end?val:'完了時',def);
  }
  const cellId=cell??s.current,goal=ends(run.c,m)[1],h=cellId>=0?estimate(m,cellId,goal,run.c.heuristic):0,g=s.dist[cellId];
  let candidates=Array.from(s.order.keys());
  if(run.id==='dfs'||run.id==='backtrack'||run.id==='iddfs')candidates.reverse();
  if(['astar','greedy','dijkstra'].includes(run.id)){
    const key=(v:number)=>(run.id==='greedy'?0:s.dist[v])+(run.id==='dijkstra'?0:estimate(m,v,goal,run.c.heuristic));
    candidates.sort((a,b)=>key(a)-key(b));}
  return <aside className="panel inspector"><h2><Icon name="cpu"/>インスペクター</h2><div className="tabstrip">{['統計','疑似コード','内部状態'].map(t=><button className={t===tab?'active':''} onClick={()=>select(t)} key={t}>{t}</button>)}</div>
    {tab==='統計'?<><div className="bigstat"><div>{gen?'開通した壁':'探索済みセル'}</div><strong>{gen?s.cuts:s.unique}</strong><span>{gen?'本':'/ '+m.edges.length+' セル'}</span><div className="meter"><i style={{width:Math.min(100,(gen?s.cuts:s.unique)/m.edges.length*100)+'%'}}/></div></div><div className="statlist">{stats.slice(0,6).map(([k,v,d])=><div key={k} title={d}><span>{k}</span><b>{v}</b></div>)}</div><details><summary>統計の詳細と定義</summary>{stats.map(([k,v,d])=><p key={k}><b>{k}　{v}</b><br/>{d}</p>)}</details></>
    :tab==='疑似コード'?<><h3>{lesson.en}</h3><ol className="code">{lesson.steps.map(([str],i)=><li key={i} className={line===i?'on':''} aria-current={line===i?'step':undefined}><code>{str}</code></li>)}</ol><p className="hint">タイムラインで実行中の行を追えます。</p></>
    :<><h3>{lesson.structure}</h3><p className="hint">候補セル {candidates.length} 種類・保持 {s.pending} 件</p><div className="chips">{candidates.slice(0,32).map(v=><code key={v}>{coord(m,v)}{s.front[v]>1?' ×'+s.front[v]:''}</code>)}{!candidates.length&&'空です'}{candidates.length>32&&'…'}</div>
    {run.id==='iddfs'&&<p>深さ制限　{s.limit}</p>}</>}
    <div className="observation"><small><i className="dot"/>現在の操作</small><p>{line>=0?lesson.steps[line][0]:'開始前の盤面です。'}</p>{e&&e[1]>=0&&<code>{coord(m,e[1])}{e[2]>=0&&['open','check','wall','walk','merge','loop','skip'].includes(e[0])?' → '+coord(m,e[2]):''}</code>}{e?.[0]==='check'&&<p>{decisions[e[3]]}</p>}</div>
    <details open={cell!==null||undefined}><summary>セルの詳細 {cellId>=0?coord(m,cellId):''}</summary>{cellId>=0?<div className="cellinfo"><p>重み {m.costs[cellId]}　訪問 {s.visited[cellId]?'済':'前'}</p>
    <p>親 {coord(m,s.parent[cellId])}{run.id==='bidirectional'&&' ／ 逆方向 '+coord(m,s.reverse[cellId])}</p>
    {['astar','greedy','dijkstra'].includes(run.id)&&<p>g = {g<0?'—':g}　h = {run.id==='dijkstra'?0:fmt(h)}　f = {g<0?'—':fmt(g+(run.id==='dijkstra'?0:h))}</p>}
    {['kruskal','eller'].includes(run.id)&&<p>集合の代表 {coord(m,s.uf.root(cellId))}</p>}</div>:<p>盤面をクリックして調べられます。</p>}</details></aside>;
}
export function LessonCard({id}:{id:Run['id']}){
  const [level,L]=useState(false),l=lessons[id];
  return <section className="panel lesson"><div className="sectionhead"><div className="heading-icon"><Icon name="book"/><h2>アルゴリズム解説</h2></div><div className="seg small"><button className={!level?'sel':''} onClick={()=>L(false)}>入門</button><button className={level?'sel':''} onClick={()=>L(true)}>詳細</button></div></div>
    <div className="lesson-body"><div><small>{l.en}</small><h3>{l.name}</h3><p>{l.idea}</p><p>{level?l.guarantee:l.analogy}</p></div>
    <div><h4>{level?'データ構造と計算量':'動きを追う'}</h4>{level?<><p>{l.structure}　時間 {l.time} ／ 空間 {l.space}</p><p>V は論理セル数、E は辺数、d は解の深さです。盤面と作業領域を含み、再生履歴を除きます。</p></>:<ol className="steps">{l.steps.slice(0,3).map(([s])=><li key={s}>{s}</li>)}</ol>}</div></div>
    <details><summary>利点・制約・関連アルゴリズム・出典</summary><div className="more">{[['利点と適した場面',l.strength],['制約と苦手な場面',l.weakness],['関連する手法',l.related],['形状の傾向',l.shape],['保証条件',l.guarantee]].filter(v=>v[1]).map(([k,v])=><p key={k}><b>{k}</b>　{v}</p>)}<a href={l.source} target="_blank" rel="noreferrer">{l.section} ↗</a></div></details></section>;
}
