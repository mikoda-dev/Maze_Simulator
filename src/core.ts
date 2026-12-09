export const generators = ['backtrack','prim','kruskal','growing','wilson','hunt','aldous','eller','sidewinder','binary','division'] as const;
export const searches = ['dfs','bfs','dijkstra','astar','greedy','bidirectional','iddfs'] as const;
export type Gen = typeof generators[number];
export type Search = typeof searches[number];
export type Algorithm = Gen | Search;
export type Mode = 'search' | 'generate';
export type Heuristic = 'manhattan' | 'euclidean' | 'zero';
export interface Config {
  width:number; height:number; seed:string; generator:Gen; solver:Search; loop:number;
  weighted:boolean; density:number; maxCost:number; start:number; goal:number;
  strategy:'newest'|'oldest'|'random'|'mixed'; mix:number; heuristic:Heuristic;
}
export const defaults:Config = {width:31,height:23,seed:'42',generator:'backtrack',solver:'bfs',loop:12,
  weighted:false,density:28,maxCost:9,start:0,goal:-1,strategy:'mixed',mix:65,heuristic:'manhattan'};
export interface Maze {cols:number; rows:number; edges:Uint8Array; costs:Uint16Array}
export function blank(c:Config):Maze {
  const cols = (c.width-1)/2, rows = (c.height-1)/2;
  return {cols,rows,edges:new Uint8Array(cols*rows),costs:new Uint16Array(cols*rows).fill(1)};
}
export function random(seed:string) {
  let state = 2166136261;
  for (const ch of seed) state = Math.imul(state ^ ch.charCodeAt(0),16777619);
  return () => {state = (state + 0x6d2b79f5) | 0;
    let v = Math.imul(state ^ (state >>> 15), 1 | state);
    v ^= v + Math.imul(v ^ (v >>> 7), 61 | v);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;};
}
export function neighbors(m:Maze,i:number,passages=false):number[] {
  const {cols,rows,edges}=m, mask=passages?edges[i]:15, result:number[]=[];
  if (i>=cols && (mask&1)) result.push(i-cols);
  if (i%cols<cols-1 && (mask&2)) result.push(i+1);
  if (i<(rows-1)*cols && (mask&4)) result.push(i+cols);
  if (i%cols>0 && (mask&8)) result.push(i-1);
  return result;
}
export function link(m:Maze,a:number,b:number,open=true) {
  const forward = b===a-m.cols?1:b===a+ m.cols?4:b>a?2:8;
  const reverse = ((forward<<2)|(forward>>2))&15;
  if(open){m.edges[a]|=forward;m.edges[b]|=reverse;}
  else {m.edges[a]&=~forward;m.edges[b]&=~reverse;}
}
export function ends(c:Config,m:Maze) {
  const last=m.edges.length-1;
  return [Math.min(last,Math.max(0,c.start)),c.goal<0?last:Math.min(last,Math.max(0,c.goal))];
}
export function estimate(m:Maze,v:number,goal:number,h:Heuristic) {
  const dx=Math.abs(v%m.cols-goal%m.cols),dy=Math.abs(Math.floor(v/m.cols)-Math.floor(goal/m.cols));
  return h==='zero'?0:h==='euclidean'?Math.hypot(dx,dy):dx+dy;
}
export function coord(m:Maze,n:number){return n<0?'—':'('+n%m.cols+', '+Math.floor(n/m.cols)+')';}
export function shuffle<T>(a:T[],rnd:()=>number){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export class Union {
  parent:Int32Array; size:Int32Array;
  constructor(n:number){this.parent=Int32Array.from({length:n},(_,i)=>i);this.size=new Int32Array(n).fill(1);}
  root(i:number){while(i!==this.parent[i]){this.parent[i]=this.parent[this.parent[i]];i=this.parent[i];}return i;}
  join(a:number,b:number){let x=this.root(a),y=this.root(b);if(x===y)return false;
    if(this.size[x]<this.size[y]) [x,y]=[y,x];this.parent[y]=x;this.size[x]+=this.size[y];return true;}
}
// Stable binary min-heap. Insertion order resolves equal priorities.
export class Heap {
  items:{v:number;key:number;order:number;g:number}[]=[]; serial=0;
  before(a:typeof this.items[number], b:typeof this.items[number]){return a.key<b.key || (a.key===b.key && a.order<b.order);}
  push(v:number,key:number,g:number){const entry={v,key,g,order:this.serial++};let i=this.items.length;this.items.push(entry);
    while(i>0){const p=(i-1)>>1;if(!this.before(entry,this.items[p])) break;this.items[i]=this.items[p];i=p;}this.items[i]=entry;}
  pop(){const first=this.items[0],last=this.items.pop()!;if(this.items.length){let i=0;
    while(2*i+1<this.items.length){let j=2*i+1;if(j+1<this.items.length && this.before(this.items[j+1],this.items[j]))j++;
      if(!this.before(this.items[j],last))break;this.items[i]=this.items[j];i=j;}this.items[i]=last;}return first;}
}
