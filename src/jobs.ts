import type {Algorithm,Config,Mode} from './core.ts';
export interface Track {id:Algorithm;options?:Partial<Config>}
export interface Job {type:'simulate'|'benchmark';config:Config;mode:Mode;tracks:Track[];count?:number;sweep?:'none'|'size'|'loop';firstSeed?:number}
export interface Row {algorithm:Algorithm;variant:string;seed:string;width:number;height:number;loop:number;ms:number;unique:number|null;length:number|null;cost:number|null;deadRate:number|null;success:boolean}
