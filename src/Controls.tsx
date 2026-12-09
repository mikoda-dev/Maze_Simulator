import * as React from 'react';
import {generators,searches} from './core.ts';
import type {Algorithm,Config,Mode} from './core.ts';
import type {Track} from './jobs.ts';
import {lessons} from './education.ts';
import {Icon} from './icons.tsx';
export function AlgorithmSelect({ids,value,onChange,label}:{ids:readonly Algorithm[];value:Algorithm;onChange:(id:Algorithm)=>void;label:string}){
 return <label className="field">{label}<select aria-label={label} value={value} onChange={e=>onChange(e.target.value as Algorithm)}>{ids.map(i=><option value={i} key={i}>{lessons[i].name} · {i==='astar'?'A*':i==='bfs'||i==='dfs'||i==='iddfs'?i.toUpperCase():lessons[i].en}</option>)}</select></label>;
}
export function Range({label,value,min=0,max=100,suffix='',set}:{label:string;value:number;min?:number;max?:number;suffix?:string;set:(n:number)=>void}){
 return <label className="field range"><span>{label}<b>{value}{suffix}</b></span><input type="range" min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/></label>;
}
const normalize=(n:number)=>Math.min(101,Math.max(3,Math.round((n-1)/2)*2+1));
export function Controls({c,update,mode,setMode,multiple,tracks,setTracks,point,setPoint}:{c:Config;update:(p:Partial<Config>)=>void;mode:Mode;setMode:(m:Mode)=>void;multiple:boolean;tracks:Track[];setTracks:(t:Track[])=>void;point:string;setPoint:(x:string)=>void}){
  const ids=mode==='search'?searches:generators;
  return <aside className="panel controls"><h2><Icon name="sliders"/>実験設定</h2><div className="controlbody"><div className="seg"><button className={mode==='search'?'sel':''} onClick={()=>setMode('search')}><Icon name="route" size={15}/>探索</button><button className={mode==='generate'?'sel':''} onClick={()=>setMode('generate')}><Icon name="grid" size={15}/>生成</button></div>
    {multiple?<><h3>比較アルゴリズム</h3>{tracks.map((t,i)=><div className="trackline" key={i}><AlgorithmSelect label={'画面 '+(i+1)} value={t.id} ids={ids} onChange={id=>setTracks(tracks.map((x,j)=>i===j?{id}:x))}/>{tracks.length>1&&<button className="iconbtn" title={'画面 '+(i+1)+' を外す'} onClick={()=>setTracks(tracks.filter((_,j)=>i!==j))}><Icon name="minus" size={14}/></button>}{t.options&&<small>{t.options.strategy??t.options.heuristic} {t.options.mix??''}</small>}</div>)}{tracks.length<4&&<button className="subbtn" onClick={()=>setTracks([...tracks,{id:ids.find(id=>!tracks.some(t=>t.id===id))??ids[0]}])}><Icon name="plus" size={14}/>比較を追加</button>}</>:
    <AlgorithmSelect label={mode==='search'?'探索アルゴリズム':'生成アルゴリズム'} ids={ids} value={mode==='search'?c.solver:c.generator} onChange={id=>update(mode==='search'?{solver:id as Config['solver']}:{generator:id as Config['generator']})}/>}
    {mode==='search'&&<AlgorithmSelect label="迷路の生成方法" ids={generators} value={c.generator} onChange={id=>update({generator:id as Config['generator']})}/>}
    <hr/><h3><Icon name="grid" size={15}/>迷路</h3>
    <label className="field">サイズ<select value={c.width===c.height&&[15,31,61,101].includes(c.width)?c.width:'custom'} onChange={e=>{if(e.target.value!=='custom')update({width:+e.target.value,height:+e.target.value,start:0,goal:-1});}}><option value="custom">カスタム · {c.width} × {c.height}</option>{[15,31,61,101].map((n,i)=><option value={n} key={n}>{['小','中','大','特大'][i]} · {n} × {n}</option>)}</select></label>
    <div className="field">乱数シード<div className="seedbox"><input aria-label="乱数シード" value={c.seed} onChange={e=>update({seed:e.target.value})}/><button className="iconbtn" title="新しいシード" onClick={()=>update({seed:String(crypto.getRandomValues(new Uint32Array(1))[0])})}><Icon name="dice" size={17}/></button></div></div>
    <Range label="ループ率" value={c.loop} suffix="%" set={loop=>update({loop})}/>
    <label className="toggle"><span>重み付き迷路</span><input type="checkbox" checked={c.weighted} onChange={e=>update({weighted:e.target.checked})}/><i/></label>
    {c.weighted&&<><Range label="重みの出現率" value={c.density} suffix="%" set={density=>update({density})}/><Range label="最大コスト" min={2} max={30} value={c.maxCost} set={maxCost=>update({maxCost})}/></>}
    <details><summary>詳細設定</summary><div className="pair">{(['width','height'] as const).map((k,i)=><label className="field" key={k}>{i?'高さ':'幅'}<input type="number" min="3" max="101" step="2" key={c[k]} defaultValue={c[k]} onBlur={e=>{const v=normalize(Number(e.target.value)||3);e.target.value=String(v);if(c[k]!==v)update({[k]:v,start:0,goal:-1});}}/></label>)}</div>
    <p className="hint">サイズは壁を含むブロック数です。盤面をクリックして位置を指定できます。</p><label className="field">クリック操作<select value={point} onChange={e=>setPoint(e.target.value)}><option value="inspect">セルを調べる</option><option value="start">スタートを置く</option><option value="goal">ゴールを置く</option></select></label></details>
    {(c.generator==='growing'||(mode==='generate'&&tracks.some(t=>t.id==='growing')))&&<><label className="field">活動セルの選択<select value={c.strategy} onChange={e=>update({strategy:e.target.value as Config['strategy']})}><option value="newest">最新</option><option value="oldest">最古</option><option value="random">ランダム</option><option value="mixed">最新とランダムを混合</option></select></label>{c.strategy==='mixed'&&<Range label="最新を選ぶ確率" value={c.mix} suffix="%" set={mix=>update({mix})}/>}</>}
    {mode==='search'&&(multiple?tracks.some(t=>t.id==='astar'||t.id==='greedy'):c.solver==='astar'||c.solver==='greedy')&&<label className="field">ヒューリスティック<select value={c.heuristic} onChange={e=>update({heuristic:e.target.value as Config['heuristic']})}><option value="manhattan">マンハッタン距離</option><option value="euclidean">ユークリッド距離</option><option value="zero">ゼロ</option></select></label>}
  </div></aside>;
}
