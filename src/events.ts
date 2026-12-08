// Four signed integers per event. IDs and arguments are local to a run.
export const opNames=['root','open','wall','active','remove','walk','erase','scan','region','merge','run','round','push','pop','check','path','done','loop','skip','goal','commitWalk','stale','boundary','choice'] as const;
export type Op=typeof opNames[number];
export const code=Object.fromEntries(opNames.map((v,i)=>[v,i])) as Record<Op,number>;
export type Emit=(op:Op,v?:number,arg?:number,value?:number)=>void;
export const pageEvents=16384;
export interface Tape {pages:Int32Array[]; length:number}
export function recorder(record:boolean) {
  const tape:Tape={pages:[],length:0};
  const emit:Emit=(op,v=-1,arg=-1,value=0)=>{
    const i=tape.length++;if(!record)return;
    const pos=(i%pageEvents)*4;
    if(!pos)tape.pages.push(new Int32Array(pageEvents*4));
    tape.pages[tape.pages.length-1].set([code[op],v,arg,value],pos);
  };
  return {tape,emit};
}
export function read(t:Tape,index:number):[Op,number,number,number] {
  const p=t.pages[Math.floor(index/pageEvents)],j=(index%pageEvents)*4;
  return [opNames[p[j]],p[j+1],p[j+2],p[j+3]];
}
