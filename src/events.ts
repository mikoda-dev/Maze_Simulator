// A 101 × 101 block board has at most 2500 logical cells. Store the
// operation, cell+1 and signed neighbor in one word, the payload in another.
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
    const pos=(i%pageEvents)*2;
    if(!pos)tape.pages.push(new Int32Array(pageEvents*2));
    const page=tape.pages[tape.pages.length-1];
    page[pos]=code[op]|((v+1)<<5)|((arg&8191)<<17);
    page[pos+1]=value;
  };
  return {tape,emit};
}
export function read(t:Tape,index:number):[Op,number,number,number] {
  const p=t.pages[Math.floor(index/pageEvents)],j=(index%pageEvents)*2,word=p[j];
  return [opNames[word&31],((word>>>5)&4095)-1,(word<<2)>>19,p[j+1]];
}
