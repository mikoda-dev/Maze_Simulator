import * as React from 'react';
import {useEffect,useRef,useState} from 'react';
import type {Config,Mode} from './core.ts';
import type {Track,Row,Job} from './jobs.ts';
import {lessons} from './education.ts';
import {summarize} from './statistics.ts';
import {Icon} from './icons.tsx';
const fields={ms:'計算時間 (ms)',unique:'探索済みセル',length:'経路長',cost:'総コスト',deadRate:'行き止まり率 (%)'} as const;
type Metric=keyof typeof fields;
function save(rows:Row[],type:'csv'|'json'){
 const keys=Object.keys(rows[0]) as (keyof Row)[];
 const csv=(v:unknown)=>{const s=String(v??'');return '"'+(/^[=+@\-\t\r]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';};
 const body=type==='json'?JSON.stringify(rows,null,2):'\uFEFF'+[keys.join(','),...rows.map(r=>keys.map(k=>csv(r[k])).join(','))].join('\r\n');
 const url=URL.createObjectURL(new Blob([body],{type:type==='json'?'application/json':'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='maze-lab-results.'+type;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
export function Benchmark({config,mode,tracks}:{config:Config;mode:Mode;tracks:Track[]}){
 const [count,C]=useState(10),[sweep,S]=useState<Job['sweep']>('none'),[first,F]=useState(''),[metric,M]=useState<Metric>('ms');
 const [rows,R]=useState<Row[]>([]),[busy,B]=useState(false),[progress,P]=useState(0),[message,E]=useState('');const worker=useRef<Worker|null>(null);
 const key=JSON.stringify([config,tracks,mode,count,sweep,first]);
 useEffect(()=>{R([]);M('ms');B(false);P(0);E('');return ()=>{worker.current?.terminate();worker.current=null;};},[key]);
 function execute(){worker.current?.terminate();const w=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});worker.current=w;B(true);R([]);P(0);E('');
   const finish=()=>{B(false);w.terminate();worker.current=null;};
   w.onmessage=e=>{if(e.data.type==='progress')P(Math.round(e.data.done/e.data.total*100));if(e.data.type==='summary'){R(e.data.rows);P(100);finish();}if(e.data.type==='error'){E(e.data.error);finish();}};
   w.onerror=e=>{E(e.message);finish();};w.postMessage({type:'benchmark',config,mode,tracks,count,sweep,firstSeed:first===''?undefined:Number(first)} satisfies Job);
 }
 const groups=new Map<string,Row[]>();for(const row of rows){const id=lessons[row.algorithm].name+(row.variant?' · '+row.variant:'')+(sweep==='size'?' / '+row.width+' × '+row.height:sweep==='loop'?' / '+row.loop+'%':'');if(!groups.has(id))groups.set(id,[]);groups.get(id)!.push(row);}
 const data=Array.from(groups,([name,rr])=>({name,stats:summarize(rr.flatMap(r=>r[metric]===null?[]:[r[metric] as number])),success:100*rr.filter(r=>r.success).length/rr.length}));
 const max=Math.max(0.001,...data.map(x=>x.stats?.mean??0)),keys:Metric[]=mode==='search'?['ms','unique','length','cost']:['ms','deadRate'];
 return <section className="panel benchmark"><div className="sectionhead"><div className="heading-icon"><Icon name="chart"/><h2>反復計測</h2></div><span className="tag">Web Worker</span></div><p>同一条件でウォームアップを行い、試行ごとに順番をずらして逐次計測します。</p>
 <div className="bench-fields"><label className="field">試行回数<input aria-label="試行回数" type="number" min="1" max="10000" list="counts" value={count||''} onChange={e=>C(Math.min(10000,Math.max(0,Math.floor(+e.target.value))))}/><datalist id="counts">{[10,100,1000].map(n=><option key={n} value={n}/>)}</datalist></label>
 <label className="field">条件の変化<select value={sweep} onChange={e=>S(e.target.value as Job['sweep'])}><option value="none">固定</option><option value="size">迷路サイズ 4 段階</option><option value="loop">ループ率 5 段階</option></select></label>
 <label className="field">連番の開始シード<input type="number" placeholder="設定シードを使用" value={first} onChange={e=>F(e.target.value)}/></label></div>
 <div className="row"><button className="primary" disabled={!busy&&count<1} onClick={()=>{if(busy){worker.current?.terminate();worker.current=null;B(false);E('計測を中断しました。');}else execute();}}><Icon name={busy?'stop':'play'} size={15}/>{busy?'計測を中断':'計測を開始'}</button><span role="status">{busy?'計測中 '+progress+'%':message||(!rows.length?'':rows.length+' 件の計測が完了')}</span></div>
 {rows.length>0&&<><div className="sectionhead"><h3>計測結果</h3><div className="row">{(['csv','json'] as const).map(t=><button key={t} className="subbtn" onClick={()=>save(rows,t)}><Icon name="download" size={14}/>{t.toUpperCase()}</button>)}</div></div>
 <label className="field">比較する指標<select value={metric} onChange={e=>M(e.target.value as Metric)}>{keys.map(k=><option value={k} key={k}>{fields[k]}</option>)}</select></label>
 <div className="bars">{data.map(({name,stats})=><div key={name}><span>{name}</span><i style={{width:Math.min(100,(stats?.mean??0)/max*100)+'%'}}/><b>{stats?.mean.toFixed(3)??'—'}</b></div>)}</div>
 <div className="tablewrap"><table><caption>{fields[metric]} の試行別集計</caption><thead><tr>{['条件','平均','中央値','最小','最大','標準偏差','成功率'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{data.map(({name,stats,success})=><tr key={name}><th>{name}</th>{(['mean','median','min','max','sd'] as const).map(k=><td key={k}>{stats?.[k].toFixed(3)??'—'}</td>)}<td>{success.toFixed(1)}%</td></tr>)}</tbody></table></div></>}
 </section>;
}
