import {neighbors} from './core.ts';
import type {Maze} from './core.ts';
export function topology(m:Maze){
  const n=m.edges.length,adj=Array.from({length:n},(_,i)=>neighbors(m,i,true));
  const edges=adj.reduce((s,a)=>s+a.length,0)/2,dead=adj.filter(a=>a.length===1).length,branches=adj.filter(a=>a.length>=3).length;
  const visited=new Uint8Array(n);let components=0;
  for(let v=0;v<n;v++){if(visited[v])continue;components++;const todo=[v];visited[v]=1;
    while(todo.length)for(const w of adj[todo.pop()!])if(!visited[w]){visited[w]=1;todo.push(w);}}
  const used=new Set<number>(),lengths:number[]=[];
  const edge=(a:number,b:number)=>Math.min(a,b)*n+Math.max(a,b);
  function walk(v:number,w:number){let len=0;
    while(!used.has(edge(v,w))){used.add(edge(v,w));len++;if(adj[w].length!==2)break;
      const next=adj[w][0]===v?adj[w][1]:adj[w][0];v=w;w=next;}
    if(len)lengths.push(len);
  }
  for(let v=0;v<n;v++)if(adj[v].length!==2)for(const w of adj[v])walk(v,w);
  for(let v=0;v<n;v++)for(const w of adj[v])walk(v,w);
  return {edges,dead,deadRate:100*dead/n,branches,corridorMean:lengths.length?edges/lengths.length:0,corridorMax:Math.max(0,...lengths),
    cells:n,passages:n+edges,wallRate:100*(1-(n+edges)/((m.cols*2+1)*(m.rows*2+1))),
    cycles:edges-n+components,connected:components===1,perfect:components===1&&edges===n-1};
}
export function summarize(values:number[]){
  const sorted=[...values].sort((a,b)=>a-b),n=sorted.length;
  if(!n)return null;
  const mean=sorted.reduce((s,x)=>s+x,0)/n;
  return {mean,median:(sorted[(n-1)>>1]+sorted[n>>1])/2,min:sorted[0],max:sorted[n-1],sd:Math.sqrt(sorted.reduce((s,x)=>s+(x-mean)**2,0)/n)};
}
