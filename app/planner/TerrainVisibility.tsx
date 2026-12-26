'use client';
import {useEffect,useRef,type RefObject} from 'react';
import {turn,type PlannerMarker,type Wings} from './planner-utils';
import {kitWings} from './wing-defaults';
import {footprints,fan,samples,occupied,onBoard,sightLine,wingsOf,type BoardMask} from './sight';

const cache=new Map<string,Promise<BoardMask>>();
function load(url:string){
  let result=cache.get(url);
  if(!result){
    result=new Promise<BoardMask>((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>{
        const canvas=document.createElement('canvas');
        const w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight;
        const ctx=canvas.getContext('2d');
        if(!ctx)return reject();
        ctx.drawImage(img,0,0);
        resolve(footprints(w,h,ctx.getImageData(0,0,w,h).data));
      };
      img.onerror=()=>reject();
      img.src=url;
    });
    cache.set(url,result);
  }
  return result;
}

export function WingOutlines({markers}:{markers:PlannerMarker[]}){
  return <svg className="wing-projections" viewBox="0 0 44 60" aria-label="Estimated wing outlines">
    {markers.filter(m=>m.wings).map(m=><g key={m.id} data-model={m.label}>
      {wingsOf(m).map((points,i)=><polygon key={i} points={points.join(' ')}/>)}
    </g>)}
  </svg>;
}

export function WingControls({marker,onChange}:{marker:PlannerMarker;onChange:(w:Wings)=>void}){
  const w=marker.wings;
  if(!w)return null;
  const kit=kitWings(marker);
  const hangsOver=wingsOf(marker).flat().some(p=>!onBoard(p));
  const acrossShort=kit?.profile==='bloodthirster'?kit.angle:undefined;
  const aligned=(angle:number)=>turn(w.angle,-angle)%180===0;
  return <div className="wing-controls">
    <strong>Estimated wings</strong>
    {kit&&<div className="kit-actions">
      {acrossShort!==undefined&&<>
        <button type="button" aria-pressed={aligned(acrossShort)}
          title="Face a narrow end of the oval" onClick={()=>onChange({...w,angle:acrossShort})}>Across 92 mm</button>
        <button type="button" aria-pressed={aligned(acrossShort+90)}
          title="Mount the wings along the long axis" onClick={()=>onChange({...w,angle:turn(acrossShort,90)})}>Across 120 mm</button>
      </>}
      <button type="button" onClick={()=>onChange(kit)}>Reset wings</button>
    </div>}
    {(['span','depth','angle'] as const).map(key=><label key={key}>
      {key==='angle'?'Angle':key==='span'?'Span':'Depth'}
      <input type="range" min={key==='angle'?-180:1} max={key==='angle'?180:key==='depth'?300:600}
        value={w[key]} aria-label={'Wing '+key} onChange={e=>onChange({...w,[key]:Number(e.target.value)})}/>
      <output>{w[key]}{key==='angle'?'°':' mm'}</output>
    </label>)}
    <span>Use the rotation arrows to turn the whole model. These controls adjust only the wings. Check height at the table.</span>
    {hangsOver&&<span className="edge-warning" role="status">A wing extends beyond the table. Check placement.</span>}
  </div>;
}

export default function TerrainVisibility({maskUrl,selected,markers,note}:{
  note:RefObject<HTMLOutputElement|null>;
  maskUrl:string;selected:PlannerMarker;markers:PlannerMarker[]
}){
  const canvasRef=useRef<HTMLCanvasElement>(null);

  useEffect(()=>{
    const canvas=canvasRef.current,legend=note.current;
    if(!canvas||!legend)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    let cancelled=false;
    if(!legend.textContent)legend.textContent='Checking angles…';
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const timer=window.setTimeout(async()=>{
      try {
        const mask=await load(maskUrl);
        if(cancelled)return;
        canvas.width=mask.w;canvas.height=mask.h;
        const ignore=occupied(mask,selected);
        const base=new Path2D(),wings=new Path2D();
        for(const sample of samples(selected)){
          if(onBoard(sample.p))fan(mask,sample.p,ignore,sample.wing?wings:base);
        }
        ctx.fillStyle='rgba(246,168,17,.65)';ctx.fill(wings);
        ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#fff';ctx.fill(base);
        ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(228,16,50,.34)';ctx.fill(base);
        const results=new Map<string,string>();
        const wingHits=new Set<string>();
        for(const other of markers){
          if(other.side===selected.side)continue;
          const key=other.unitId??String(other.id);
          const hit=sightLine(mask,selected,other);
          if(!hit)continue;
          if(!hit.wing){results.set(key,other.label);continue;}
          wingHits.add(other.label);
          ctx.beginPath();ctx.moveTo(hit.from[0]*mask.w/44,hit.from[1]*mask.h/60);
          ctx.lineTo(hit.to[0]*mask.w/44,hit.to[1]*mask.h/60);
          ctx.strokeStyle='#ffbb00';ctx.lineWidth=2.5;ctx.stroke();
        }
        const hits=Array.from(wingHits);
        legend.textContent='Red · base view'+(selected.wings?'   /   Amber · wing only':'')
          +(hits.length?'   /   Wing angle to '+hits.join(', '):'')
          +(results.size?'   /   Base angle to '+Array.from(new Set(results.values())).join(', '):'')
          +(!hits.length&&!results.size&&markers.some(m=>m.side!==selected.side)?'   /   No sampled enemy line':'');
        canvas.dataset.ready='true';
      } catch { if(!cancelled){cache.delete(maskUrl);legend.textContent='Terrain unavailable. Reload to check visibility.';} }
    },55);
    return ()=>{cancelled=true;window.clearTimeout(timer);delete canvas.dataset.ready;};
  },[maskUrl,selected,markers,note]);
  return <>
    <canvas ref={canvasRef} className="visibility-overlay" aria-hidden="true"/>

  </>;
}
