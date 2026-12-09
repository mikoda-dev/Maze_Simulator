import {describe,expect,it} from 'vitest';
import {defaults} from '../../src/core.ts';
import {opNames,pageEvents,read,recorder} from '../../src/events.ts';
import {advance,makeState,simulate,Timeline} from '../../src/simulation.ts';

describe('packed event tape',()=>{
  it('round-trips every operation, maximum cell IDs, signed parents and large costs',()=>{
    const {emit,tape}=recorder(true);
    for(const op of opNames)for(const v of [-1,0,2499])for(const p of [-2502,-2,-1,0,2499])emit(op,v,p,74970);
    let i=0;
    for(const op of opNames)for(const v of [-1,0,2499])for(const p of [-2502,-2,-1,0,2499])expect(read(tape,i++)).toEqual([op,v,p,74970]);
  });
  it('preserves random access across two 8-byte-per-event pages',()=>{
    const {emit,tape}=recorder(true);
    for(let i=0;i<=pageEvents;i++)emit('check',i%2500,-2,i);
    expect(tape.pages).toHaveLength(2);
    expect(tape.pages[0].byteLength).toBe(pageEvents*8);
    for(const i of [0,pageEvents-1,pageEvents])expect(read(tape,i)).toEqual(['check',i%2500,-2,i]);
  });
});
it('restores transferred checkpoints exactly, in either direction',()=>{
  const r=simulate({...defaults,width:31,height:31,loop:100},'search','iddfs');
  const producer=new Timeline(r);producer.seek(r.tape.length);
  const timeline=new Timeline(r,structuredClone(producer.checkpoints));
  const positions=[producer.interval*3+7,1,producer.interval,producer.interval-1,r.tape.length,0];
  for(const end of positions){
    const expected=makeState(r);
    for(let i=0;i<end;i++)advance(expected,r,i);
    expect(structuredClone(timeline.seek(end))).toEqual(structuredClone(expected));
  }
});
it('retains both roots when bidirectional search starts at its goal',()=>{
  const r=simulate({...defaults,start:2,goal:2},'search','bidirectional');
  const s=new Timeline(r).seek(2);
  expect(s.side[2]).toBe(3);
  expect([s.parent[2],s.reverse[2]]).toEqual([-1,-1]);
});
