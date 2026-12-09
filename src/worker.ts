import {generate} from './generation.ts';
import {simulate,Timeline} from './simulation.ts';
import {search} from './search.ts';
import type {Job,Row} from './jobs.ts';
import type {Config,Search,Gen} from './core.ts';
import {topology} from './statistics.ts';
self.onmessage=(message:MessageEvent<Job>)=>{
  const job=message.data;
  try{
    if(job.type==='simulate'){
      const base=job.mode==='search'?generate(job.config):undefined;
      const optimum=base?search(base,job.config,'dijkstra').cost:null;
      const cache=new Map<string,ReturnType<typeof simulate>>();
      const runs=job.tracks.map(({id,options})=>{
        const key=JSON.stringify([id,options]);const cached=cache.get(key);if(cached)return cached;
        const c={...job.config,...options};const r=simulate(c,job.mode,id,true,base,optimum);
        const start=performance.now();
        if(base)search(base,c,id as Search);else generate({...c,generator:id as Gen});
        r.ms=performance.now()-start;cache.set(key,r);return r;});
      const checkpoints=new Map<ReturnType<typeof simulate>,Timeline['checkpoints']>();
      for(const r of cache.values())if(r.tape.length>65536){const t=new Timeline(r);t.seek(r.tape.length);checkpoints.set(r,t.checkpoints);}
      const payload={type:'runs',runs,snapshots:runs.map(r=>checkpoints.get(r))};
      const port=self as unknown as {postMessage:(payload:unknown,transfer:ArrayBuffer[])=>void};
      port.postMessage(payload,Array.from(cache.values()).flatMap(r=>r.tape.pages.map(p=>p.buffer as ArrayBuffer)));return;
    }
    const count=job.count??10,rows:Row[]=[],sweep=job.sweep??'none';
    const scenarios=sweep==='size'?[15,31,61,101]:sweep==='loop'?[0,10,30,60,100]:[0];
    const total=count*scenarios.length*job.tracks.length;let done=0,last=0;
    for(const value of scenarios){
      for(let rep=-1;rep<count;rep++){
        const seed=job.firstSeed!==undefined?String(job.firstSeed+Math.max(0,rep)):rep<1?job.config.seed:job.config.seed+'/'+rep;
        const c:Config={...job.config,seed,...(sweep==='size'?{width:value,height:value}:sweep==='loop'?{loop:value}:{})};
        const base=job.mode==='search'?generate(c):undefined;
        for(let i=0;i<job.tracks.length;i++){
          const track=job.tracks[(i+Math.max(0,rep))%job.tracks.length],cfg={...c,...track.options};
          const variant=track.options?Object.values(track.options).join(' / '):'';
          const row:Row={algorithm:track.id,variant,seed,width:c.width,height:c.height,loop:c.loop,ms:0,unique:null,length:null,cost:null,deadRate:null,success:false};
          if(base){const t=performance.now(),s=search(base,cfg,track.id as Search);row.ms=performance.now()-t;
            row.unique=s.unique;row.length=s.path.length?s.path.length-1:null;row.cost=s.cost;row.success=s.cost!==null;}
          else{const t=performance.now(),m=generate({...cfg,generator:track.id as Gen});row.ms=performance.now()-t;
            const shape=topology(m);row.deadRate=shape.deadRate;row.success=shape.connected;}
          if(rep>=0){rows.push(row);done++;if(performance.now()-last>90){self.postMessage({type:'progress',done,total});last=performance.now();}}
        }
      }
    }self.postMessage({type:'summary',rows});
  }catch(e){self.postMessage({type:'error',error:e instanceof Error?e.message:String(e)});}
};
