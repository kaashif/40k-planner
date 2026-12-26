'use client';

import OnFilm from '../OnFilm';
import {useState} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import boards from './board.json';
import {wingsOf} from '../../planner/sight';
import army from '../../../armies/daemons-2000.json';

import {openingUrl, pair, purge} from '../../planner/openings';
import {votannLayouts} from './layouts';
import {custodesLayouts} from '../daemons-custodes/layouts';
import custodesBoards from '../daemons-custodes/board.json';

const colours:Record<string,string>={home:'#45618b',central:'#226758',expansion:'#856332'};
const names:Record<string,string>={N:'Nurglings',H:'Home Hounds',P:'Plaguebearers',G:'Great Unclean One',B:'Be’lakor',T:'Bloodthirster',F:'Flamers',R:'Mobile Hounds'};

export default function Guide({custodes=false}:{custodes?:boolean}){
 const query=useSearchParams();
 const [which,setWhich]=useState(Math.max(0,['A','B','C'].indexOf(query.get('layout')??'A')));
 const [second,setSecond]=useState(false),[step,setStep]=useState(0),[span,setSpan]=useState(true);
 const [guns,setGuns]=useState(query.get('opening')!=='table');
 const reserveGuo=!custodes && guns;
 const b=(custodes?custodesBoards:boards)[which], letter='ABC'[which];
 const plan=(custodes?custodesLayouts:votannLayouts)[which];
 const opponent=custodes?'Custodes':'Votann';
 const layout=(custodes?purge:pair)+letter.toLowerCase();
 const turnAdvice = custodes
   ? second ? 'Check Calistus before relying on a screen. Deny landing space behind the front rank, and leave the GUO clear of a consolidation.' : 'Take the safest central edge. Leave the second wave behind cover until he commits a walker or Trajann’s unit.'
   : second ? 'Reserve 1CP. At the end of his T2 Movement phase, Rapid Ingress Skarbrand out of sight. He must survive shooting before he can move and threaten a charge on your T2.'
            : 'Your T2 comes first. Keep Skarbrand in reserve and save 1CP for Rapid Ingress at the end of his T2 Movement phase. That sets up your T3. Deep Strike on your T2 only if you need him immediately.';
 const units:Record<string,number[][]>=step===0?b.start:b.end;
 const caption=step===0?plan.setup:step===1?(second?plan.second:plan.first):plan.finish;
 const [tx,ty]=plan.focus;
 return <>
  <div className="kin-switch">
    <div>{['A','B','C'].map((v,i)=><button key={v} aria-pressed={which===i} onClick={()=>setWhich(i)}>Layout {v}</button>)}</div>
    <div>{['Deploy','Turn 1','Turn 2'].map((v,i)=><button key={v} aria-pressed={step===i} onClick={()=>setStep(i)}>{v}</button>)}</div>
    <div>{['You first',opponent+' first'].map((v,i)=><button key={v} aria-pressed={Number(second)===i} onClick={()=>setSecond(!!i)}>{v}</button>)}</div>
    {!custodes&&<div role="group" aria-label="Votann shooting">
      <button aria-pressed={guns} onClick={()=>setGuns(true)}>Heavy fire</button>
      <button aria-pressed={!guns} onClick={()=>setGuns(false)}>Lighter fire</button>
    </div>}
    <label><input type="checkbox" checked={span} onChange={e=>setSpan(e.target.checked)}/> Wing estimates</label>
  </div>
  <section className="kin-study">
    <div className="kin-surface">
      <svg viewBox={`0 0 ${b.width} ${b.height}`} role="img" aria-label={`Layout ${letter} · ${['deployment','first moves','second-turn pressure'][step]}`}>
        <defs>
          <pattern id="squares" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M0 2V0H2" fill="none" stroke="#acc1d3" strokeOpacity=".22" strokeWidth=".07"/></pattern>
          {['#ff957d','#8af1c6'].map((fill,i)=><marker key={fill} id={'tip'+i} markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill={fill}/></marker>)}
        </defs>
        <rect width="100%" height="100%" fill="#161f29"/>
        <polygon points={b.enemy.join(' ')} fill="#49272c"/><polygon points={b.ours.join(' ')} fill="#1d3856"/>
        <rect width="100%" height="100%" fill="url(#squares)"/>
        {b.areas.map((a,i)=><polygon key={i} points={a.points.join(' ')} fill={colours[a.kind]??'#394550'} stroke="#98a7ab" strokeWidth=".074"/>)}
        {b.features.map((a,i)=><polygon key={i} points={a.points.join(' ')} fill={a.kind==='DENSE'?'#10191f':'#b29369'}/>)}
        {!step&&custodes&&custodesLayouts[which].routes.map(([x,y],i)=><line key={i} x1={b.start.G[0][0]} y1={b.start.G[0][1]} x2={x} y2={y} stroke="#8af1c6" strokeDasharray=".55 .35" strokeWidth=".32" markerEnd="url(#tip1)"/>)}
        {!step&&!custodes&&<polygon points={b.exclude.join(' ')} fill="#47d1a510" stroke="#83dfbd" strokeWidth=".13" strokeDasharray=".55 .4"/>}
        {plan.pressure.map(([x,y,u,v],i)=><line key={i} x1={x} y1={y} x2={u} y2={v} stroke="#ff957d" strokeWidth=".27" markerEnd="url(#tip0)"/>)}
        {!custodes&&!guns&&which===2&&<line x1="39.4" y1="11.4" x2="38.21" y2="27.59" stroke="#ff785e" strokeWidth=".22" strokeDasharray=".44 .31"/>}
        {step===2&&<g><circle cx={tx} cy={ty} r="4" fill="#ffdf7b22" stroke="#ffdf7b" strokeWidth=".19" strokeDasharray=".6 .4"/><text x={tx} y={ty+.42} fill="#ffdf7b" textAnchor="middle" fontSize="1.4">T2</text></g>}
        {Object.entries(units).map(([k,models])=>{
          if(reserveGuo&&k==='G')return null;
          const idx=Math.floor(models.length/2), [x,y]=models[idx];
          const [sx,sy]=b.start[k as keyof typeof b.start][idx];
          const preset=army.units.find(u=>u.label===k)?.wings;
          const wings=preset?.profile==='bloodthirster'&&models[idx][2]<models[idx][3]?{...preset,angle:0}:preset;
          return <g key={k}><title>{names[k]}</title>
           {step===1&&Math.hypot(x-sx,y-sy)>1&&<line x1={sx} y1={sy} x2={x} y2={y} strokeWidth=".26" stroke="#8af1c6" markerEnd="url(#tip1)"/>}
           {wings&&span&&wingsOf({x:x/44,y:y/60,wings}).map((p,i)=><polygon key={i} points={p.join(' ')} stroke="#ffcc7c" fill="#e899366c" strokeWidth=".095"/>)}
           {models.map(([u,v,w,h],i)=><ellipse key={i} cx={u} cy={v} rx={w/50.8} ry={h/50.8} fill={k==='F'?'#863678':'#1b599b'} stroke="#e8f4ff" strokeWidth=".092"/>)}
           <text x={x} y={y+.42} fontSize="1.27" stroke="#0d1520" strokeWidth=".28" paintOrder="stroke" fill="white" fontWeight="bold" textAnchor="middle">{k}</text>
          </g>;
        })}
      </svg>
    </div>
    <article aria-live="polite"><small>LAYOUT {letter}　 /　 {step===0?'DEPLOYMENT':'TURN '+step}</small>
      <h2>{plan.name}</h2>
      <p className="kin-reserves"><strong>{reserveGuo?'910':'625'} pts in Deep Strike</strong> · Skarbrand, Skullmaster and six Bloodcrushers{reserveGuo?' plus the GUO.':' · GUO on the table.'}</p>
      <p>{caption}</p>
      {!custodes&&step<2&&<p>{reserveGuo?'Keep the GUO off the board. Hide both sets of wings, then check the firing lanes from the likely gun positions. Hold home and the natural, then use the mobile Hounds to contest their third if it changes the score.':votannLayouts[which].table}</p>}
      <h3>{second?'If '+opponent+' go first':'If you go first'}</h3>
      <p>{turnAdvice}</p>
      {step===2&&reserveGuo&&<p>Bring the GUO down behind the contested flank once the firing lane closes. Check all 130 mm of base and save a separate pocket for Skarbrand. The riders can wait for T3 if space is tight.</p>}
      <h3 className="kin-red">Likely {opponent} moves</h3><p>{plan.enemy}</p>
      <p className="kin-key">{step===0?(custodes?'Dashed green · GUO options within 7″':'Dashed line · 8″ from Nurglings'):step===1?'Green arrows · suggested first moves':'Gold ring · T2 pressure area. Check landing space separately. Bases show T1.'}　 Red arrows · likely pressure. Blue · home. Gold · natural. Green · centre. Grid · 2″.</p>
      <div className="kin-grid">{Object.entries(names).map(([k,v])=>reserveGuo&&k==='G'?null:<span key={k}><b>{k}</b> {v}</span>)}</div>
      <Link className="kin-open" href={openingUrl(layout,reserveGuo)}>Edit layout {letter} and check visibility →</Link>
      <p className="kin-key">The planner restores your saved board. Deploy and T1 replace friendly positions. {custodes?'Use Enemy models to add the Allarus list.':which===2?'The planner shows C in portrait orientation.':''}</p>
      <OnFilm enemy={custodes?'custodes':'votann'} layout={which} step={step}/>
    </article>
  </section>
 </>;
}
