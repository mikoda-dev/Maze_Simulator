import {ends,estimate,Heap,neighbors} from './core.ts';
import type {Config,Maze,Search} from './core.ts';
import type {Emit} from './events.ts';

export interface SearchResult {path:number[];cost:number|null;unique:number;expanded:number;checks:number;added:number;peak:number;updates:number}
export function search(m:Maze,c:Config,kind:Search,emit:Emit=()=>{}):SearchResult {
  const [start,goal]=ends(c,m),n=m.edges.length;
  const parent=new Int32Array(n).fill(-1),unique=new Uint8Array(n);
  const result:SearchResult={path:[],cost:null,unique:0,expanded:0,checks:0,added:0,peak:0,updates:0};
  const checked=(v:number,w:number,decision:number)=>{result.checks++;emit('check',v,w,decision);};
  let pending=0;
  function push(v:number,p:number,g:number,back=false){
    pending++;result.added++;result.peak=Math.max(result.peak,pending);emit('push',v,back?-p-3:p,g);
  }
  function pop(v:number,back=false){
    pending--;result.expanded++;if(!unique[v]){unique[v]=1;result.unique++;}emit('pop',v,back?1:0);
  }
  function chain(v:number,parents=parent){const path:number[]=[];while(v!==-1){path.push(v);v=parents[v];}return path;}
  function finish(path:number[]){
    result.path=path;result.cost=path.length?0:null;
    if(path.length){emit('goal',goal);for(let i=0;i<path.length;i++){if(i)result.cost!+=m.costs[path[i]];emit('path',path[i],i?path[i-1]:-1,result.cost!);}}
    emit('done',path.length?goal:-1);return result;
  }
  if(kind==='bidirectional'){
    const other=new Int32Array(n).fill(-1),sides=[new Uint8Array(n),new Uint8Array(n)];
    let layers=[[start],[goal]];sides[0][start]=sides[1][goal]=1;push(start,-1,0);push(goal,-1,0,true);
    if(start===goal){pop(start);return finish([start]);}
    while(layers[0].length&&layers[1].length){
      const side=layers[0].length<=layers[1].length?0:1,back=side===1,next:number[]=[];
      const parents=back?other:parent;
      for(const v of layers[side]){pop(v,back);
        for(const w of neighbors(m,v,true)){checked(v,w,sides[side][w]?2:sides[1-side][w]?6:1);if(sides[side][w])continue;
          sides[side][w]=1;parents[w]=v;next.push(w);push(w,v,0,back);
          if(sides[1-side][w])return finish([...chain(w).reverse(),...chain(w,other).slice(1)]);}
      }layers[side]=next;
    }return finish([]);
  }
  if(kind==='iddfs'){
    // Within each limit a shallower arrival dominates a deeper one.
    for(let limit=0;limit<n;limit++){
      const best=new Int32Array(n).fill(n);pending=0;emit('round',start,limit);
      const stack=[{v:start,depth:0,p:-1}];best[start]=0;push(start,-1,0);let cutoff=false;
      while(stack.length){const {v,depth,p}=stack.pop()!;
        if(depth!==best[v]){pending--;emit('stale',v);continue;}parent[v]=p;pop(v);
        if(v===goal)return finish(chain(goal).reverse());
        const adjacent=neighbors(m,v,true).reverse();
        for(const w of adjacent){checked(v,w,depth+1>=best[w]?2:depth===limit?3:1);if(depth+1>=best[w])continue;
          if(depth===limit){cutoff=true;continue;}best[w]=depth+1;stack.push({v:w,depth:depth+1,p:v});push(w,v,depth+1);}
      }if(!cutoff)break;
    }return finish([]);
  }
  const priority=kind==='dijkstra'||kind==='astar'||kind==='greedy';
  const weighted=kind==='dijkstra'||kind==='astar';
  const heap=new Heap(), work=[start];let head=0;
  const distance=new Float64Array(n).fill(Infinity);distance[start]=0;
  heap.push(start,0,0);push(start,-1,0);
  while(priority?heap.items.length:kind==='dfs'?work.length:head<work.length){
    let v:number;
    if(priority){const e=heap.pop();v=e.v;if(e.g!==distance[v]){pending--;emit('stale',v);continue;}}
    else v=kind==='dfs'?work.pop()!:work[head++];
    pop(v);if(v===goal)return finish(chain(goal).reverse());
    const adjacent=neighbors(m,v,true);
    // A LIFO stack is filled in reverse so its first choice is north as well.
    if(kind==='dfs')adjacent.reverse();
    for(const w of adjacent){const g=distance[v]+m.costs[w];
      const reject=weighted?g>=distance[w]:distance[w]!==Infinity;
      checked(v,w,reject?(weighted?5:2):weighted?4:1);
      if(reject)continue;
      distance[w]=g;parent[w]=v;if(weighted)result.updates++;
      const h=(kind==='astar'||kind==='greedy')?estimate(m,w,goal,c.heuristic):0;
      if(priority)heap.push(w,kind==='greedy'?h:g+h,g);else work.push(w);
      push(w,v,g);
    }
  }return finish([]);
}
