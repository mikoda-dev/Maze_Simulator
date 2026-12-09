import * as React from 'react';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {defaults,generators,searches} from './core.ts';
import type {Config,Mode} from './core.ts';
import {Timeline} from './simulation.ts';
import type {Run} from './simulation.ts';
import {read} from './events.ts';
import {sound,unlock} from './audio.ts';
import {lessons} from './education.ts';
import {describeStep} from './phases.ts';
import {Icon} from './icons.tsx';
import {Board} from './Board.tsx';
import {Inspector,LessonCard} from './Inspector.tsx';
import {Controls,Range} from './Controls.tsx';
import {Experiments} from './Experiments.tsx';
import type {Experiment} from './Experiments.tsx';
import {Benchmark} from './Benchmark.tsx';
import type {Track,Job} from './jobs.ts';
import './style.css';

const pages=[['sim','シミュレーター'],['compare','同時比較'],['chart','ベンチマーク'],['book','実験ガイド']] as const;
type Page=typeof pages[number][0];
const baseline=(m:Mode):Track[]=>m==='search'?[{id:'bfs'},{id:'dfs'},{id:'dijkstra'},{id:'astar'}]:[{id:'backtrack'},{id:'prim'},{id:'kruskal'},{id:'division'}];
function preferences(){try{return JSON.parse(localStorage.getItem('maze-lab-v1')??'{}')??{};}catch{return {};}}
const pref=preferences();
function initialConfig():Config{
 const c={...defaults},saved=pref.config??{};
 for(const key of Object.keys(c) as (keyof Config)[])if(typeof saved[key]===typeof c[key])Object.assign(c,{[key]:saved[key]});
 if(!generators.includes(c.generator))c.generator=defaults.generator;if(!searches.includes(c.solver))c.solver=defaults.solver;
 for(const k of ['width','height'] as const)c[k]=Math.min(101,Math.max(3,Math.round((c[k]-1)/2)*2+1));
 for(const k of ['loop','density','mix'] as const)c[k]=Math.max(0,Math.min(100,Math.round(c[k])));
 c.maxCost=Math.max(2,Math.min(30,Math.round(c.maxCost)));return c;
}
function Tool({name,label,click,disabled=false}:{name:string;label:string;click:()=>void;disabled?:boolean}){return <button className="iconbtn" type="button" aria-label={label} title={label} onClick={click} disabled={disabled}><Icon name={name} size={17}/></button>;}
function App(){
 const [page,go]=useState<Page>('sim'),[mode,setMode]=useState<Mode>('search'),[c,C]=useState<Config>(initialConfig),[tracks,T]=useState<Track[]>(baseline('search'));
 const [theme,Theme]=useState(pref.theme==='dark'?'dark':'light'),[muted,Mute]=useState(pref.muted!==false),[volume,V]=useState<number>(pref.volume??40),[audioMenu,A]=useState(false),[reduced,R]=useState<boolean>(pref.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [speed,Speed]=useState<number>(pref.speed??45),[sidebar,Side]=useState(true),[zoom,Z]=useState(100),[point,Point]=useState('inspect'),[cell,Cell]=useState<number|null>(null);
 const [timelines,Lines]=useState<Timeline[]>([]),[index,I]=useState(0),[playing,Play]=useState(false),[selected,Select]=useState(0),[error,Err]=useState(''),[sync,Sync]=useState('step'),[experiment,Exp]=useState<Experiment|null>(null);
 const slider=useRef<HTMLInputElement>(null);
 const multiple=page==='compare'||page==='chart',isSim=page==='sim'||page==='compare';
 const activeTracks=useMemo(()=>multiple?tracks:[{id:mode==='search'?c.solver:c.generator}],[multiple,tracks,mode,c.solver,c.generator]);
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('maze-lab-v1',JSON.stringify({config:c,theme,muted,volume,reduced,speed}));}catch{}},[c,theme,muted,volume,reduced,speed]);
 useEffect(()=>{
   Play(false);I(0);Lines([]);Select(0);Cell(null);Err('');if(!isSim)return;
   let w:Worker|undefined;const timer=setTimeout(()=>{
    w=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});w.onmessage=e=>{
      if(e.data.type==='error'){Err(e.data.error);return;}
      const ls=(e.data.runs as Run[]).map((r,i)=>new Timeline(r,e.data.snapshots?.[i]));Lines(ls);
    };w.onerror=e=>Err(e.message||'計算を開始できませんでした。');
    w.postMessage({type:'simulate',config:c,tracks:activeTracks,mode} satisfies Job);
   },40);return ()=>{clearTimeout(timer);w?.terminate();};
 },[c,mode,activeTracks,isSim,page]);
 const durations=timelines.map(t=>t.run.tape.length),max=Math.max(0,...durations),maxMs=Math.max(.05,...timelines.map(t=>t.run.ms));
 function trackStep(t:Timeline){if(sync==='step'||page!=='compare')return Math.min(index,t.run.tape.length);
   return Math.min(t.run.tape.length,Math.floor(index/Math.max(1,max)*maxMs/Math.max(.05,t.run.ms)*t.run.tape.length));}
 const frames=timelines.map(t=>t.seek(trackStep(t)));
 useEffect(()=>{if(!playing||!max)return;let token=0,last=performance.now(),carry=0;
   const tick=(now:number)=>{carry+=Math.min(150,now-last)*speed/1000;last=now;
     const step=Math.floor(carry);if(step){carry-=step;I(v=>Math.min(max,v+step));}token=requestAnimationFrame(tick);};
   token=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(token);
 },[playing,max,speed]);
 useEffect(()=>{if(!playing||!timelines.length)return;
   const r=timelines[Math.min(selected,timelines.length-1)],pos=r.state.steps;
   if(!muted&&pos>0)sound(read(r.run.tape,pos-1)[0],volume/100);if(index>=max)Play(false);
 },[index,playing,max,muted,volume,selected,timelines]);
 function seek(n:number){Play(false);I(Math.max(0,Math.min(n,max)));}
 function stepBy(delta: -1 | 1) {
   const proportional = page === 'compare' && sync === 'time';
   const from = proportional ? frames[selected].steps : index;
   if (proportional) Sync('step');
   seek(from + delta);
 }
 function play(){if(!max)return;if(playing){Play(false);return;}if(index>=max)I(0);if(!muted)unlock();Play(true);}
 function switchMode(m:Mode){if(m===mode)return;setMode(m);T(baseline(m));Exp(null);}
 function update(p:Partial<Config>){C(old=>({...old,...p}));Exp(null);}
 function experimentOpen(e:Experiment){C({...defaults,...e.c});setMode(e.mode);T(e.tracks);Exp(e);Sync('step');go('compare');}
 const current=timelines[selected],state=frames[selected],title=pages.find(p=>p[0]===page)![1];
 const observations = timelines.map((timeline, i) => describeStep(timeline.run, frames[i].steps));
 const observation = observations[selected];
 const statuses=!max?'準備中':playing?'再生中':index===max?'完了':index===0?'準備完了':'一時停止';
 return <><header className="top"><div className="brand"><span><Icon name="logo" size={25}/></span>Maze <b>Lab</b></div><nav aria-label="画面">{pages.map(([id,t])=><button className={id===page?'nav-active':''} key={id} onClick={()=>go(id)}><Icon name={id} size={17}/>{t}</button>)}</nav>
 <div className="headtools"><Tool name={theme==='dark'?'moon':'sun'} label="テーマ切り替え" click={()=>Theme(theme==='dark'?'light':'dark')}/><Tool name={muted?'mute':'audio'} label="音声と表示の設定" click={()=>A(!audioMenu)}/>{audioMenu&&<div className="popover panel"><h3>音声と表示</h3><label className="toggle"><span>効果音</span><input type="checkbox" checked={!muted} onChange={e=>{if(e.target.checked)unlock();Mute(!e.target.checked);}}/><i/></label><Range label="音量" value={volume} suffix="%" set={V}/><label className="toggle"><span>動きを抑える</span><input type="checkbox" checked={reduced} onChange={e=>R(e.target.checked)}/><i/></label><button className="subbtn" onClick={()=>A(false)}>閉じる</button></div>}</div></header>
 <main><div className="pagehead"><div><h1>{title}</h1><p>{page==='sim'?'迷路を一手ずつ進めながら、アルゴリズムの選択を観察します。':page==='compare'?'同じ条件の盤面を並べて、探索順と経路の違いを調べます。':page==='chart'?'シードを変えて繰り返し実行し、計算時間と経路の傾向を比べます。':'観察したい違いを選んで、比較実験を始められます。'}</p></div>
 {page!=='book'&&<button className="subbtn panel-toggle" onClick={()=>Side(!sidebar)}><Icon name="panel" size={16}/>{sidebar?'設定を隠す':'設定を表示'}</button>}</div>
 {page==='book'?<Experiments open={experimentOpen}/>:<div className={'workspace '+(!sidebar?'no-side ':'')+(isSim?'':'bench-layout')}>
 {sidebar&&<Controls c={c} update={update} mode={mode} setMode={switchMode} multiple={multiple} tracks={tracks} setTracks={v=>{T(v);Exp(null);}} point={point} setPoint={Point}/>}
 {page==='chart'?<Benchmark config={c} mode={mode} tracks={tracks}/>:<>
 <div className="center">
 {experiment&&page==='compare'&&<div className="experiment-note"><Icon name="flask"/><div><b>{experiment.title}</b><p>{experiment.watch}</p></div></div>}
 <section className="panel arena"><div className="sectionhead"><div className="heading-icon"><span className="squareicon"><Icon name="route" size={19}/></span><div><small>{mode==='search'?'経路探索':'迷路生成'}</small><h2>{page==='compare'?'比較ビュー':lessons[activeTracks[0].id].name}</h2></div></div><span className={'status '+(playing?'running':'')}><i className="dot"/>{statuses}</span></div>
 <div className={'boards '+(page==='compare'?'multi':'')}>{timelines.map((t,i)=><div key={i} className={'boardcard '+(selected===i?'selected':'')}>{page==='compare'&&<button className="boardtitle" onClick={()=>{Select(i);Cell(null);}} aria-pressed={i===selected}>{lessons[t.run.id].name} {Object.values(tracks[i]?.options??{}).join(' / ')}<span>{observations[i].phase} · {frames[i].steps} 手</span></button>}
 <Board run={t.run} frame={frames[i]} zoom={zoom} reduced={reduced} animate={playing} onCell={v=>{Select(i);if(point==='start'||point==='goal'){update({[point]:v});Point('inspect');}else Cell(v);}}/>
 {page==='compare'&&<div className="cardmetrics">{mode==='search'?'展開 '+frames[i].expanded+' ／ 歩数 '+(frames[i].pathLength<0?'—':frames[i].pathLength)+' ／ コスト '+(frames[i].pathLength<0?'—':frames[i].cost):'開通 '+frames[i].cuts+' ／ 行き止まり '+(frames[i].steps===t.run.tape.length?t.run.shape.dead:'—')}</div>}</div>)}
 {!timelines.length&&<div className="placeholder" role="status">{error||'迷路を計算しています…'}</div>}</div>
 <div className="boardfoot"><div className="legend">{[['start','出発'],['goal','ゴール'],['visited',mode==='search'?'探索済み':'通路'],['front','候補'],['path',mode==='search'?'経路':'現在地']].map(([k,v])=><span key={k}><i className={k}/>{v}</span>)}</div><div className="zoom"><Tool name="minus" label="縮小" click={()=>Z(Math.max(100,zoom-25))}/><button title="原寸に戻す" onClick={()=>Z(100)}>{zoom}%</button><Tool name="plus" label="拡大" click={()=>Z(Math.min(250,zoom+25))}/></div></div>
 <div className="transport">
 {observation && current && <section className="step-readout" aria-label="一手の解説" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
   <div><span>現在のフェーズ</span><strong data-testid="phase">{observation.phase}</strong>{page==='compare'&&<small>{lessons[current.run.id].name} · {state.steps} 手目</small>}</div>
   <p>{observation.detail}</p>
 </section>}
 <div className="timeline-head"><b>タイムライン</b><code data-testid="position">{index.toLocaleString()} <em>/ {max.toLocaleString()} ステップ</em></code></div><input ref={slider} aria-label="タイムライン" type="range" min={0} max={max} value={index} onChange={e=>seek(+e.target.value)}/>
 <div className="actions"><button className="primary" onClick={play} disabled={!max}><Icon name={playing?'pause':'play'} size={15}/>{playing?'一時停止':'再生'}</button><Tool name="reset" label="最初から再生" disabled={!max} click={()=>{if(!muted)unlock();I(0);Play(true);}}/><Tool name="stop" label="停止して先頭へ" disabled={!max} click={()=>seek(0)}/><button className="subbtn step-btn" aria-label="1ステップ戻る" disabled={!index} onClick={()=>stepBy(-1)}><Icon name="prev" size={15}/>一手戻る</button><button className="subbtn step-btn" aria-label="1ステップ進む" disabled={!max||index>=max} onClick={()=>stepBy(1)}>一手進む<Icon name="next" size={15}/></button><Tool name="end" label="最後まで即時実行" disabled={!max} click={()=>seek(max)}/><label className="speed">速度<select value={speed} onChange={e=>Speed(+e.target.value)}>{[5,15,45,120,480,1800].map(n=><option key={n} value={n}>{n} 手/秒</option>)}</select></label></div>
 {page==='compare'&&<label className="field sync">同期方法<select value={sync} onChange={e=>{seek(0);Sync(e.target.value);}}><option value="step">同じステップ数</option><option value="time">実測計算時間に比例</option></select><small>一手ずつ操作すると、選択中の盤面を基準にステップ数を揃えます。</small></label>}</div></section>
 {current&&<div className="runmeta"><span><Icon name="grid" size={14}/>{c.width} × {c.height} ブロック</span><span>シード <code>{c.seed||'空文字'}</code></span><span>{current.run.maze.edges.length} 論理セル</span></div>}
 </div>{current&&state&&<Inspector run={current.run} frame={state} cell={cell}/>}</>}</div>}
 {current&&isSim&&<LessonCard id={current.run.id}/>}</main><footer><span><Icon name="logo" size={16}/>Maze Lab</span><span>迷路アルゴリズム実験室</span></footer></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
