'use client';

import {useState} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import boards from './board.json';
import {wingsOf} from '../../planner/sight';
import army from '../../../armies/daemons-2000.json';

const layouts=[
  {name:'Inside the diagonal', setup:'Nurglings just above the near triangle. Keep them off the objective. Hounds on home, second pack beside the right barricade. Leave the angled wall for the Bloodthirster and the gap beside home for the Great Unclean One.',
   enemy:'A split five can score on the upper-right expansion. Another can hold the upper triangle. Expect a Carrier coming down the right and fresh troops replacing the first screen on T2.',
   first:'Advance the Great Unclean One 8″ through the gap, then bring Be’lakor up behind it. Advance Plaguebearers just under 6″ onto the left expansion. Three touching bases give 6 OC. Stage the right Hounds off the triangle.',
   second:'If the gap is blocked, keep the monster back. Use Be’lakor and the Flamers to clear the inside corner. Use the mobile Hounds to contest if that wins the third objective. Save 1CP for Warp Surge if charging after advancing in Shadow.',
   finish:'If the right channel is open, land Skarbrand there. Use Hounds to clear the near triangle and commit the axe around the angled wall only when the supporting guns are reachable.',
   pressure:[[32,7,33,14],[18,14,20,22],[34,21,29,31]],focus:[30,28]},
  {name:'Keep the wall between you',setup:'Deny the gap between the left expansion and upper triangle with Nurglings. Put the Plaguebearers near the 42″ line and the Flamers on their right. Hold the mobile pack on the right of home.',
   enemy:'Expect an action on the upper right and a Carrier down the edge. He wants to draw the Great Unclean One around the wall. A T2 plasma drop can punish an abandoned home.',
   first:'Walk the Plaguebearers 4.9″ onto the left expansion. The Great Unclean One needs only 3.8″ to touch the near triangle. Stop at its rear tip. Keep the second Hounds behind it until their OC matters.',
   second:'Five Yaegirs on the triangle tie the monster’s 5 OC. Kill one or add an OC-bearing model. Keep the Flamers outside 8″ of all Yaegir units where possible while bringing their 12″ weapons into range.',
   finish:'If he reinforces the triangle, use the mobile pack through the wall and shoot the flank. If he hangs back, look beside the upper triangle for Skarbrand. Check Plaguebearer sticky control before moving them off.',
   pressure:[[35,14,36,22],[19,13,20,24],[29,19,28.5,32]],focus:[15,27]},
  {name:'Check the right firing lane',setup:'This view rotates the card clockwise. Place Nurglings between the right expansion and triangle. Plaguebearers face the expansion with Flamers behind them. Mobile Hounds start left of home.',
   enemy:'He can do the action on the left and screen both triangles. The dotted red lane is a possible 16.2″ line to your T1 monster from x = 39.4″. Wreathed will not stop that shot. Watch for a second five and Hearthguard on T2.',
   first:'Walk the Plaguebearers up to 4.9″ onto the right expansion. The Great Unclean One needs 9.6″ to reach the right triangle. Go only on a 3+ Advance with the firing lane safe. On a low roll keep two objectives and preserve the threat.',
   second:'If he took the firing lane, hold behind the barricade. Shift the mobile Hounds towards the left triangle. Take a vacant third only if the points justify risking that pack. Avoid handing him an easy 2 VP kill.',
   finish:'If he stacked the right, threaten the left with the mobile pack and Skarbrand. Otherwise use the Flamers on his next screen and send the axe after the supporting guns through the gap left of the right barricade.',
   pressure:[[9,9,11,15],[22,10,25,18],[35,9,33,20]],focus:[20,23]},
];
const colours:Record<string,string>={home:'#45618b',central:'#226758',expansion:'#856332'};
const names:Record<string,string>={N:'Nurglings',H:'Home Hounds',P:'Plaguebearers',G:'Great Unclean One',B:'Be’lakor',T:'Bloodthirster',F:'Flamers',R:'Mobile Hounds'};

export default function Guide(){
 const query=useSearchParams();
 const [which,setWhich]=useState(Math.max(0,['A','B','C'].indexOf(query.get('layout')??'A')));
 const [second,setSecond]=useState(false),[step,setStep]=useState(0),[span,setSpan]=useState(true);
 const b=boards[which], plan=layouts[which],letter='ABC'[which];
 const units:Record<string,number[][]>=step===0?b.start:b.end;
 const caption=step===0?plan.setup:step===1?(second?plan.second:plan.first):plan.finish;
 const [tx,ty]=plan.focus;
 return <>
  <div className="kin-switch">
    <div>{['A','B','C'].map((v,i)=><button key={v} aria-pressed={which===i} onClick={()=>setWhich(i)}>Layout {v}</button>)}</div>
    <div>{['Deploy','Turn 1','Turn 2'].map((v,i)=><button key={v} aria-pressed={step===i} onClick={()=>setStep(i)}>{v}</button>)}</div>
    <div>{['You first','Votann first'].map((v,i)=><button key={v} aria-pressed={Number(second)===i} onClick={()=>setSecond(!!i)}>{v}</button>)}</div>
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
        {!step&&<polygon points={b.exclude.join(' ')} fill="#47d1a510" stroke="#83dfbd" strokeWidth=".13" strokeDasharray=".55 .4"/>}
        {plan.pressure.map(([x,y,u,v],i)=><line key={i} x1={x} y1={y} x2={u} y2={v} stroke="#ff957d" strokeWidth=".27" markerEnd="url(#tip0)"/>)}
        {which===2&&<line x1="39.4" y1="11.4" x2="38.21" y2="27.59" stroke="#ff785e" strokeWidth=".22" strokeDasharray=".44 .31"/>}
        {step===2&&<g><circle cx={tx} cy={ty} r="4" fill="#ffdf7b22" stroke="#ffdf7b" strokeWidth=".19" strokeDasharray=".6 .4"/><text x={tx} y={ty+.42} fill="#ffdf7b" textAnchor="middle" fontSize="1.4">T2</text></g>}
        {Object.entries(units).map(([k,models])=>{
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
      <h2>{plan.name}</h2><p>{caption}</p>
      <h3>{second?'If Votann go first':'If you go first'}</h3>
      <p>{step===1?(second?'Count OC after his first move. Spend the mobile pack only if it flips the point.':'Stop a base short of his 8″ reaction when possible. Recheck the landing space after each move.'):step===0?(second?'The first turn roll follows deployment. Block the forward Scout before play. Screen the gun lane if he has the first shot.':'Get three objectives without exposing the axe. Keep the Hounds off the central footprint unless they flip it.'):(second?'Consider Rapid Ingress at the end of his T2 Movement phase behind cover. Leave room to walk around the wall.':'Place reserves before shooting. Keep all seven cavalry bases together. If they will not fit, land Skarbrand first and wait until T3 for the riders.')}</p>
      <h3 className="kin-red">Likely Votann moves</h3><p>{plan.enemy}</p>
      <p className="kin-key">{step===0?'Dashed line · 8″ from Nurglings':step===1?'Green arrows · suggested first moves':'Gold ring · pressure area, not a guaranteed landing. Bases show T1.'}　 Red arrows · likely pressure. Blue · home. Gold · expansion. Green · central. Grid · 2″.</p>
      <div className="kin-grid">{Object.entries(names).map(([k,v])=><span key={k}><b>{k}</b> {v}</span>)}</div>
      <Link className="kin-open" href={'/planner/?army=daemons&layout=take-and-hold-vs-priority-assets-'+letter.toLowerCase()}>Edit layout {letter} and check visibility →</Link>
      <p className="kin-key">The planner restores your saved board. Deploy and T1 replace friendly positions. On C the planner shows the official portrait orientation.</p>
    </article>
  </section>
 </>;
}
