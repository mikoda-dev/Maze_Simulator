import {blank,link,neighbors,Union} from './core.ts';
import type {Algorithm,Config,Gen,Maze,Mode,Search} from './core.ts';
import {read,recorder} from './events.ts';
import type {Op,Tape} from './events.ts';
import {generate} from './generation.ts';
import {search} from './search.ts';
import {topology} from './statistics.ts';

export function simulate(c:Config,mode:Mode,id:Algorithm,record=true,input?:Maze,optimal?:number|null){
  const {emit,tape}=recorder(record);let cuts=0,walks=0,backs=0;
  const count=(op:Op,v=-1,p=-1,x=0)=>{if(op==='open'||op==='loop')cuts++;if(op==='walk')walks++;if(op==='remove'&&id==='backtrack')backs++;emit(op,v,p,x);};
  let maze:Maze;let result:ReturnType<typeof search>|null=null;let ms:number;
  if(mode==='generate'){const t=performance.now();maze=generate({...c,generator:id as Gen},count);ms=performance.now()-t;}
  else {maze=input??generate(c);const t=performance.now();result=search(maze,c,id as Search,emit);ms=performance.now()-t;}
  const best=result?(optimal===undefined?(id==='dijkstra'||id==='astar'?result.cost:search(maze,c,'dijkstra').cost):optimal):null;
  return {id,c,mode,maze,result,ms,tape,cuts,walks,backs,best,shape:topology(maze)};
}
export type Run=ReturnType<typeof simulate>;
export function makeState(run:Run){
  const m=run.maze,n=m.edges.length, generation=run.mode==='generate',board=generation?blank(run.c):{...m,edges:m.edges.slice()};
  const shown=new Uint8Array(n);
  if(!generation||run.id==='division'){shown.fill(1);if(generation)for(let i=0;i<n;i++)for(const w of neighbors(m,i))if(i<w)link(board,i,w);}
  const uf=new Union(n);
  return {board,shown,uf,visited:new Uint8Array(n),front:new Uint32Array(n),path:new Uint8Array(n),parent:new Int32Array(n).fill(-1),
    reverse:new Int32Array(n).fill(-1),dist:new Int32Array(n).fill(-1),side:new Uint8Array(n),current:-1,
    region:[-1,-1],door:[-1,-1],unique:0,expanded:0,checks:0,added:0,peak:0,pending:0,steps:0,cost:0,pathLength:-1,
    cuts:0,walks:0,backs:0,walls:0,limit:0,order:new Map<number,number>(),serial:0};
}
export type Frame=ReturnType<typeof makeState>;
export function advance(s:Frame,run:Run,index:number){
  const [op,v,p,g]=read(run.tape,index);s.steps=index+1;
  if(v>=0)s.current=v;
  function add(){s.front[v]++;s.order.set(v,++s.serial);s.pending++;s.peak=Math.max(s.peak,s.pending);}
  function remove(){if(s.front[v]){s.front[v]--;s.pending--;if(!s.front[v])s.order.delete(v);}}
  switch(op){
    case 'root':s.shown[v]=1;break;
    case 'open':case 'loop':link(s.board,p,v);s.shown[p]=s.shown[v]=1;s.cuts++;break;
    case 'wall':link(s.board,p,v,false);s.walls++;break;
    case 'region':s.region=[v,p];s.door=[-1,-1];break;
    case 'boundary':s.door=[v,p];break;
    case 'merge':s.uf.join(v,p);break;
    case 'walk':s.walks++;break;
    case 'round':s.limit=p;s.order.clear();s.front.fill(0);s.parent.fill(-1);s.dist.fill(-1);s.pending=0;break;
    case 'active':add();break;
    case 'remove':if(run.id==='backtrack')s.backs++;remove();break;
    case 'run':case 'erase':case 'commitWalk':case 'stale':remove();break;
    case 'push':{
      if(p< -1){s.reverse[v]=-p-3;s.side[v]|=2;}else{s.parent[v]=p;s.side[v]|=1;}
      s.dist[v]=g;add();s.added++;break;
    }
    case 'pop':remove();s.expanded++;if(!s.visited[v])s.unique++;s.visited[v]=1;break;
    case 'check':s.checks++;break;
    case 'path':s.path[v]=1;s.cost=g;s.pathLength++;break;
  }
}
function cloneFrame(s:Frame):Frame{
  const u=new Union(s.uf.parent.length);u.parent=s.uf.parent.slice();u.size=s.uf.size.slice();
  return {...s,board:{...s.board,edges:s.board.edges.slice()},shown:s.shown.slice(),uf:u,visited:s.visited.slice(),front:s.front.slice(),path:s.path.slice(),
    parent:s.parent.slice(),reverse:s.reverse.slice(),dist:s.dist.slice(),side:s.side.slice(),region:[...s.region],door:[...s.door],order:new Map(s.order)};
}
export class Timeline {
  run:Run; state:Frame; checkpoints=new Map<number,Frame>();interval:number;
  constructor(run:Run,checkpoints?:Map<number,Frame>){this.run=run;this.state=makeState(run);this.interval=Math.max(128,Math.ceil(run.tape.length/64));if(checkpoints)this.checkpoints=checkpoints;}
  seek(target:number){const at=Math.max(0,Math.min(this.run.tape.length,Math.floor(target)));
    let k=Math.floor(at/this.interval)*this.interval;
    if(this.state.steps>at||k>this.state.steps){
      while(k>0&&!this.checkpoints.has(k))k-=this.interval;
      if(this.state.steps>at||k>this.state.steps)this.state=k?cloneFrame(this.checkpoints.get(k)!):makeState(this.run);
    }
    while(this.state.steps<at){advance(this.state,this.run,this.state.steps);
      if(this.state.steps%this.interval===0&&!this.checkpoints.has(this.state.steps))this.checkpoints.set(this.state.steps,cloneFrame(this.state));}
    return this.state;
  }
}
