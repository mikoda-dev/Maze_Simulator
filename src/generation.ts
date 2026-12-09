import {blank,link,neighbors,random,shuffle,Union} from './core.ts';
import type {Config,Maze} from './core.ts';
import type {Emit} from './events.ts';

export function generate(cfg:Config,emit:Emit=()=>{}):Maze {
  const maze=blank(cfg), {cols,rows}=maze, n=cols*rows;
  const rng=random(cfg.seed), pick=<T,>(a:T[])=>a[Math.floor(rng()*a.length)];
  const seen=new Uint8Array(n);
  const root=(v:number)=>{seen[v]=1;emit('root',v);};
  const carve=(a:number,b:number)=>{link(maze,a,b);seen[a]=seen[b]=1;emit('open',b,a);};
  const fresh=(v:number)=>neighbors(maze,v).filter(w=>!seen[w]);
  const edges: [number,number][]=[];
  for(let v=0;v<n;v++) for(const w of neighbors(maze,v))if(v<w)edges.push([v,w]);
  const start=Math.floor(rng()*n);
  switch(cfg.generator){
    case 'backtrack':
    case 'growing':{
      const active=[start];root(start);emit('active',start);
      while(active.length){
        const mode=cfg.generator==='backtrack'?'newest':cfg.strategy;
        const i=mode==='newest'||(mode==='mixed'&&rng()*100<cfg.mix)?active.length-1:mode==='oldest'?0:Math.floor(rng()*active.length);
        const v=active[i],next=fresh(v);emit('choice',v);
        if(next.length){const w=pick(next);carve(v,w);active.push(w);emit('active',w);}
        else {active.splice(i,1);emit('remove',v);}
      }break;
    }
    case 'prim':{
      const boundary:number[]=[],queued=new Uint8Array(n);
      function extend(v:number){for(const w of fresh(v))if(!queued[w]){queued[w]=1;boundary.push(w);emit('active',w);}}
      root(start);extend(start);
      while(boundary.length){const i=Math.floor(rng()*boundary.length),w=boundary[i];boundary[i]=boundary[boundary.length-1];boundary.pop();emit('remove',w);
        carve(pick(neighbors(maze,w).filter(v=>seen[v])),w);extend(w);}
      break;
    }
    case 'kruskal':{
      const uf=new Union(n);for(const [a,b] of shuffle(edges.slice(),rng)){
        if(uf.join(a,b)){carve(a,b);emit('merge',a,b);}else emit('skip',a,b);}
      break;
    }
    case 'wilson':{
      root(start);const pos=new Int32Array(n).fill(-1);
      for(let v=0;v<n;v++){if(seen[v])continue;
        const trail=[v];pos[v]=0;emit('active',v);
        while(!seen[trail[trail.length-1]]){
          const a=trail[trail.length-1],b=pick(neighbors(maze,a));emit('walk',b,a);
          if(pos[b]>=0){while(trail.length>pos[b]+1){const drop=trail.pop()!;pos[drop]=-1;emit('erase',drop,b);}}
          else {pos[b]=trail.length;trail.push(b);emit('active',b);}
        }
        for(let j=0;j<trail.length;j++){const a=trail[j];if(j+1<trail.length)carve(a,trail[j+1]);pos[a]=-1;emit('commitWalk',a);}
      }break;
    }
    case 'hunt':{
      let v=start;root(v);
      while(true){const next=fresh(v);
        if(next.length){const w=pick(next);carve(v,w);v=w;continue;}
        let found=-1;
        for(let w=0;w<n;w++){if(seen[w])continue;emit('scan',w);
          const old=neighbors(maze,w).filter(x=>seen[x]);if(old.length){carve(pick(old),w);found=w;break;}}
        if(found<0)break;v=found;
      }break;
    }
    case 'aldous':{
      let v=start,left=n-1;root(v);
      while(left){const w=pick(neighbors(maze,v));emit('walk',w,v);
        if(!seen[w]){carve(v,w);left--;}v=w;}
      break;
    }
    case 'eller':{
      const uf=new Union(n);
      const join=(a:number,b:number)=>{uf.join(a,b);carve(a,b);emit('merge',a,b);};
      for(let y=0;y<rows;y++){const first=y*cols;emit('region',first,first+cols-1);
        for(let x=0;x<cols-1;x++){const v=first+x;
          if(uf.root(v)!==uf.root(v+1)&&(y===rows-1||rng()<0.5))join(v,v+1);}
        if(y===rows-1)break;
        const groups=new Map<number,number[]>();
        for(let x=0;x<cols;x++){const v=first+x,k=uf.root(v);if(!groups.has(k))groups.set(k,[]);groups.get(k)!.push(v);}
        for(const group of groups.values()){const required=pick(group);for(const v of group)if(v===required||rng()<0.4)join(v,v+cols);}
      }break;
    }
    case 'sidewinder':{
      for(let y=0;y<rows;y++){let run:number[]=[];
        for(let x=0;x<cols;x++){const v=y*cols+x;run.push(v);emit('active',v);
          if(x<cols-1&&(y===0||rng()<0.5))carve(v,v+1);
          else {if(y>0){const w=pick(run);carve(w,w-cols);}for(const w of run)emit('run',w);run=[];}
        }}break;
    }
    case 'binary':{
      for(let v=0;v<n;v++){const choices:number[]=[];if(v>=cols)choices.push(v-cols);if(v%cols<cols-1)choices.push(v+1);
        if(choices.length){const w=pick(choices);emit('choice',v,w);carve(v,w);}else root(v);}
      break;
    }
    case 'division':{
      for(const [a,b] of edges)link(maze,a,b);
      function divide(x:number,y:number,w:number,h:number){
        if(w<2||h<2)return;
        emit('region',y*cols+x,(y+h-1)*cols+x+w-1);
        const horizontal=h>w||(w===h&&rng()<0.5);
        const span=horizontal?w:h,cut=1+Math.floor(rng()*((horizontal?h:w)-1)),door=Math.floor(rng()*span);
        for(let j=0;j<span;j++){const a=horizontal?(y+cut-1)*cols+x+j:(y+j)*cols+x+cut-1;
          const b=a+(horizontal?cols:1);if(j===door){emit('boundary',a,b);continue;}link(maze,a,b,false);emit('wall',a,b);}
        if(horizontal){divide(x,y,w,cut);divide(x,y+cut,w,h-cut);}
        else {divide(x,y,cut,h);divide(x+cut,y,w-cut,h);}
      }divide(0,0,cols,rows);break;
    }
  }
  if(n===1&&!seen[0])root(0);
  const extra=random(cfg.seed+'|loops'),closed=edges.filter(([a,b])=>!neighbors(maze,a,true).includes(b));
  shuffle(closed,extra);
  for(let i=0;i<Math.round(closed.length*cfg.loop/100);i++){const [a,b]=closed[i];link(maze,a,b);emit('loop',a,b);}
  if(cfg.weighted){const weight=random(cfg.seed+'|costs');for(let i=0;i<n;i++)if(weight()*100<cfg.density)maze.costs[i]=2+Math.floor(weight()*(Math.max(2,cfg.maxCost)-1));}
  emit('done');return maze;
}
