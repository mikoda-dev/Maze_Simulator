import type {Op} from './events.ts';
let ctx:AudioContext|undefined,last=-1;
export function unlock(){try{ctx??=new AudioContext();void ctx.resume().catch(()=>{});}catch{/* Audio may be unavailable in a restricted browser. */}}
export function sound(op:Op,volume:number){
  if(!ctx||ctx.state!=='running'||volume<=0)return;
  const now=ctx.currentTime;if(now-last<0.075&&op!=='done')return;
  const notes:Partial<Record<Op,number[]>>={open:[290],loop:[350],push:[310],pop:[255],merge:[310,385],remove:[175],erase:[190],wall:[215],walk:[235],goal:[380,480],path:[425],done:[290,365,435],active:[320]};
  const tones=notes[op];if(!tones)return;last=now;
  tones.forEach((hz,i)=>{const osc=ctx!.createOscillator(),gain=ctx!.createGain(),t=now+i*0.022;
    osc.type='sine';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*(op==='path'?1.12:0.8),t+0.09);
    gain.gain.setValueAtTime(0.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(0.0002,volume*0.055/tones.length),t+0.009);gain.gain.exponentialRampToValueAtTime(0.0001,t+0.15);
    osc.connect(gain).connect(ctx!.destination);osc.start(t);osc.stop(t+0.16);osc.onended=()=>{osc.disconnect();gain.disconnect();};});
}
