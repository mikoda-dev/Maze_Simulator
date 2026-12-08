import {describe,it,expect} from 'vitest';
import {blank,defaults,ends,generators,link,neighbors,searches} from '../../src/core.ts';
import {generate} from '../../src/generation.ts';
import {search} from '../../src/search.ts';
import {topology,summarize} from '../../src/statistics.ts';
import {read} from '../../src/events.ts';
import {stepOf} from '../../src/education.ts';
import {simulate,Timeline} from '../../src/simulation.ts';
import type {Maze} from '../../src/core.ts';
// Independent dynamic relaxation reference, including nonuniform entry costs.
function oracle(m:Maze,start:number,weighted:boolean){
 const d=new Array<number>(m.edges.length).fill(Infinity);d[start]=0;
 for(let i=1;i<d.length;i++){let change=false;
  for(let v=0;v<d.length;v++)for(const w of neighbors(m,v,true)){const cost=d[v]+(weighted?m.costs[w]:1);
   if(cost<d[w]){d[w]=cost;change=true;}}
  if(!change)break;}return d;
}
describe.each(generators)('生成 %s',id=>{
 it('連結性、辺数、外周、対称性、シード再現性を満たす',()=>{
  for(const [width,height] of [[3,3],[3,17],[15,3],[17,13],[31,31]])for(const seed of ['42','a','b']){
   const c={...defaults,generator:id,width,height,seed,loop:0},m=generate(c),t=topology(m);
   expect(t.perfect).toBe(true);expect(t.edges).toBe(m.edges.length-1);
   expect(generate(c).edges).toEqual(m.edges);
   for(let v=0;v<m.edges.length;v++){const mask=m.edges[v];if(v<m.cols)expect(mask&1).toBe(0);
    if(v%m.cols===m.cols-1)expect(mask&2).toBe(0);if(v>=m.edges.length-m.cols)expect(mask&4).toBe(0);if(v%m.cols===0)expect(mask&8).toBe(0);
    for(const w of neighbors(m,v,true))expect(neighbors(m,w,true)).toContain(v);}
   const candidates=(m.cols-1)*(m.rows-1);
   for(const loop of [25,100]){const extra=generate({...c,loop,weighted:true});expect(topology(extra).cycles).toBe(Math.round(candidates*loop/100));expect(topology(extra).connected).toBe(true);}
  }
 });
});
describe.each(searches)('探索 %s',id=>{
 it('各種迷路で実在する経路を返し、保証条件を満たす',()=>{
  for(const generator of generators)for(const seed of ['0','1','2']){
   const c={...defaults,width:13,height:11,generator,seed,weighted:true,loop:40,start:3,goal:8},m=generate(c),[s,g]=ends(c,m);
   for(const heuristic of ['manhattan','euclidean','zero'] as const){
    const r=search(m,{...c,heuristic},id);expect(r.path[0]).toBe(s);expect(r.path.at(-1)).toBe(g);
    for(let i=1;i<r.path.length;i++)expect(neighbors(m,r.path[i-1],true)).toContain(r.path[i]);
    expect(r.cost).toBe(r.path.slice(1).reduce((n,v)=>n+m.costs[v],0));
    if(id==='dijkstra'||id==='astar')expect(r.cost).toBe(oracle(m,s,true)[g]);
    if(['bfs','bidirectional','iddfs'].includes(id))expect(r.path.length-1).toBe(oracle(m,s,false)[g]);
    if(id!=='astar'&&id!=='greedy')break;
   }
  }
 });
 it('到達不能と同一端点に対応する',()=>{
  const c={...defaults,width:7,height:5},m=blank(c);link(m,0,1);
  expect(search(m,c,id).cost).toBeNull();expect(search(m,{...c,goal:0},id).path).toEqual([0]);expect(search(m,{...c,goal:0},id).cost).toBe(0);
 });
});
describe.each([...generators,...searches])('再生 %s',id=>{
 it('疑似コード・盤面・内部状態・統計を復元する',()=>{
  const mode=(generators as readonly string[]).includes(id)?'generate':'search';
  const r=simulate({...defaults,width:15,height:13,weighted:true},mode,id);
  const timeline=new Timeline(r);for(let i=0;i<r.tape.length;i++)expect(stepOf(id,read(r.tape,i)[0])).toBeGreaterThanOrEqual(0);
  const at=Math.round(r.tape.length*.48),frame=structuredClone(timeline.seek(at));
  const end=timeline.seek(r.tape.length);expect(end.board.edges).toEqual(r.maze.edges);
  if(r.result){expect(end.expanded).toBe(r.result.expanded);expect(end.unique).toBe(r.result.unique);expect(end.cost).toBe(r.result.cost);expect(end.peak).toBe(r.result.peak);}
  expect(structuredClone(timeline.seek(at))).toEqual(frame);expect(timeline.seek(0).steps).toBe(0);
 });
});
it('集計値を既知のデータで検算する',()=>{expect(summarize([])).toBeNull();expect(summarize([1,1,3,3])).toEqual({mean:2,median:2,min:1,max:3,sd:1});});
