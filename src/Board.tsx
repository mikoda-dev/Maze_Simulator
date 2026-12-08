import * as React from 'react';
import {useLayoutEffect,useRef,useState} from 'react';
import {ends} from './core.ts';
import {read} from './events.ts';
import type {Frame,Run} from './simulation.ts';
interface Props {run:Run;frame:Frame;zoom:number;reduced:boolean;animate:boolean;onCell?:(v:number)=>void}
export function Board({run,frame:s,zoom,reduced,animate,onCell}:Props){
  const box=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),[bounds,size]=useState([650,360]);
  const geometry=useRef({x:0,y:0,d:1});
  useLayoutEffect(()=>{if(!box.current)return;const ob=new ResizeObserver(([entry])=>size([entry.contentRect.width,entry.contentRect.height]));ob.observe(box.current);return ()=>ob.disconnect();},[]);
  const step=s.steps;
  useLayoutEffect(()=>{
    const el=canvas.current,g=el?.getContext('2d');if(!el||!g)return;
    const [W,H]=bounds;if(!W||!H)return;
    const ratio=Math.min(window.devicePixelRatio||1,2);el.width=Math.round(W*ratio);el.height=Math.round(H*ratio);
    const m=s.board,n=m.edges.length;
    const d=Math.min((W-36)/m.cols,(H-38)/m.rows),x=(W-d*m.cols)/2,y=(H-d*m.rows)/2;
    geometry.current={x,y,d};const xy=(v:number)=>[x+(v%m.cols+.5)*d,y+(Math.floor(v/m.cols)+.5)*d];
    const [start,goal]=ends(run.c,m), gen=run.mode==='generate', last=step?read(run.tape,step-1):null;
    const t0=performance.now();let raf=0;
    function draw(now:number){
      if(!g)return;const age=Math.min(1,(now-t0)/210);
      g.setTransform(ratio,0,0,ratio,0,0);g.fillStyle='#101e29';g.fillRect(0,0,W,H);
      g.fillStyle='#2b3944';for(let i=6;i<W;i+=12)for(let j=6;j<H;j+=12)g.fillRect(i,j,1,1);
      g.fillStyle='#152632';g.fillRect(x,y,d*m.cols,d*m.rows);
      for(let v=0;v<n;v++){
        const [cx,cy]=xy(v),left=cx-d/2,top=cy-d/2;let fill=s.shown[v]?'#203440':'#111e29';
        if(gen&&(run.id==='kruskal'||run.id==='eller'))fill='hsl('+((s.uf.root(v)*137.508)%360)+' 34% 25%)';
        if(!gen&&s.visited[v])fill=s.side[v]===2?'#384260':'#214b4e';
        if(s.front[v])fill='#4c4935';if(s.path[v])fill='#22625c';
        g.fillStyle=fill;g.fillRect(left,top,d+.25,d+.25);
        if(s.front[v]&&d>7){g.fillStyle='#e0bd70';g.fillRect(cx-1.5,cy-1.5,3,3);}
        else if(s.visited[v]&&d>10){g.fillStyle='#558c87';g.fillRect(cx-.8,cy-.8,1.6,1.6);}
        if(run.c.weighted&&!gen&&m.costs[v]>1){g.fillStyle='rgba(238,157,88,'+(0.10+0.2*m.costs[v]/run.c.maxCost)+')';g.fillRect(left+1,top+1,d-2,d-2);}
      }
      g.lineCap='square';g.lineWidth=Math.max(1,Math.min(2.5,d*.09));g.strokeStyle='#9aaeb3';g.beginPath();
      for(let v=0;v<n;v++){const left=x+(v%m.cols)*d,top=y+Math.floor(v/m.cols)*d,mask=m.edges[v];
        if(!(mask&1)){g.moveTo(left,top);g.lineTo(left+d,top);}
        if(!(mask&8)){g.moveTo(left,top);g.lineTo(left,top+d);}
        if(v%m.cols===m.cols-1){g.moveTo(left+d,top);g.lineTo(left+d,top+d);}
        if(v>=n-m.cols){g.moveTo(left,top+d);g.lineTo(left+d,top+d);}}
      g.stroke();
      if(gen&&s.region[0]>=0){const [ax,ay]=xy(s.region[0]),[bx,by]=xy(s.region[1]);g.strokeStyle='#edb75d';g.lineWidth=1.5;g.setLineDash([3,3]);g.strokeRect(ax-d/2+2,ay-d/2+2,bx-ax+d-4,by-ay+d-4);g.setLineDash([]);}
      if(gen&&s.door[0]>=0){const [ax,ay]=xy(s.door[0]),[bx,by]=xy(s.door[1]);g.fillStyle='#f6c76e';g.beginPath();g.arc((ax+bx)/2,(ay+by)/2,Math.max(2,d*.14),0,Math.PI*2);g.fill();}
      if(run.result&&s.pathLength>=0){g.lineCap='round';g.lineJoin='round';g.strokeStyle='#7ae1c1';g.lineWidth=Math.max(2,d*.20);g.beginPath();
        run.result.path.slice(0,s.pathLength+1).forEach((v,i)=>{const [a,b]=xy(v);if(i)g.lineTo(a,b);else g.moveTo(a,b);});g.stroke();}
      if(run.c.weighted&&!gen&&d>=12){g.font='bold '+Math.min(12,d*.44)+'px monospace';g.textAlign='right';g.textBaseline='top';g.fillStyle='#ffdaae';
        for(let v=0;v<n;v++)if(m.costs[v]>1){const [cx,cy]=xy(v);g.fillText(String(m.costs[v]),cx+d*.45,cy-d*.45);}}
      for(const [v,label,color] of [[start,'S','#72e1bd'],[goal,'G','#f2bc66']] as const){const [cx,cy]=xy(v);const r=Math.max(3,Math.min(11,d*.39));
        g.fillStyle=color;g.beginPath();if(label==='S')g.arc(cx,cy,r,0,Math.PI*2);else {g.moveTo(cx,cy-r*1.12);g.lineTo(cx+r*1.12,cy);g.lineTo(cx,cy+r*1.12);g.lineTo(cx-r*1.12,cy);g.closePath();}g.fill();
        if(r>5){g.textAlign='center';g.textBaseline='middle';g.fillStyle='#142b2b';g.font='bold '+r*1.28+'px monospace';g.fillText(label,cx,cy+.5);}}
      if(s.current>=0&&last?.[0]!=='done'){const [cx,cy]=xy(s.current);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(cx,cy,d*.31,0,Math.PI*2);g.stroke();}
      if(animate&&!reduced&&last&&age<1){const [op,v,p]=last;
        if((op==='open'||op==='loop'||op==='wall')&&p>=0){const [a,b]=xy(v),[c,e]=xy(p);g.fillStyle='rgba(125,235,201,'+(.65*(1-age))+')';const r=d*(op==='wall'?age:1-age)*.5;g.fillRect((a+c)/2-r,(b+e)/2-r,2*r,2*r);}
        if((op==='remove'||op==='done'||op==='pop')&&(v>=0||op==='done')){const [a,b]=xy(v<0?goal:v);g.strokeStyle='rgba(149,232,207,'+(1-age)+')';g.beginPath();g.arc(a,b,d*(.25+age*.7),0,Math.PI*2);g.stroke();}
        raf=requestAnimationFrame(draw);}
    }draw(t0);return ()=>cancelAnimationFrame(raf);
  },[run,s,step,bounds,zoom,reduced,animate]);
  return <div className="board-scroll"><div className="board-plane" ref={box} style={{width:zoom+'%',height:zoom+'%'}}><canvas ref={canvas} aria-label={lessLabel(run)} onClick={e=>{
    const r=e.currentTarget.getBoundingClientRect(),{x,y,d}=geometry.current,a=Math.floor((e.clientX-r.left-x)/d),b=Math.floor((e.clientY-r.top-y)/d);
    if(a>=0&&a<run.maze.cols&&b>=0&&b<run.maze.rows)onCell?.(b*run.maze.cols+a);}}/></div></div>;
}
function lessLabel(r:Run){return (r.mode==='generate'?'生成':'探索')+'の迷路・'+r.maze.cols+'列 '+r.maze.rows+'行';}
