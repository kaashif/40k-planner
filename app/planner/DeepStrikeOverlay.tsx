import {useId} from 'react';
import {screenedUnits,type PlannerMarker} from './planner-utils';
import {threatOutline} from './threat-utils';

type Props={
  markers:PlannerMarker[];
  side:PlannerMarker['side'];
  range:6|8;
  selectedIds:ReadonlySet<number>;
};

export default function DeepStrikeOverlay({markers,side,range,selectedIds}:Props){
  const prefix=useId();
  const whole=prefix+'-whole', current=prefix+'-current', outside=prefix+'-outside';
  const {army,highlighted}=screenedUnits(markers,side,selectedIds);
  const shapes=new Map<string,string>();
  function footprint(m:PlannerMarker){
    const key=[m.widthMm,m.heightMm,m.shape].join('/');
    if(!shapes.has(key))shapes.set(key,threatOutline(m.widthMm,m.heightMm,range,m.shape));
    return <path key={m.id} d={shapes.get(key)} vectorEffect="non-scaling-stroke" strokeLinejoin="round"
      transform={`translate(${m.x*44} ${m.y*60}) rotate(${m.angle??0})`}/>;
  }

  return <svg className={'deep-strike-overlay '+side} viewBox="0 0 44 60"
    aria-label={`${side} ${range}″ Deep Strike protection. ${highlighted.length} models outlined.`}>
    <defs>
      <g id={whole}>{army.map(footprint)}</g>
      <g id={current} data-screen-unit="">{highlighted.map(footprint)}</g>
      {/* Mask the union once so no internal rings cross the unit's screen. */}
      <mask id={outside} maskUnits="userSpaceOnUse" x="0" y="0" width="44" height="60">
        <path d="M0 0H44V60H0Z" fill="white"/>
        <use href={'#'+current} fill="black"/>
      </mask>
    </defs>
    <use href={'#'+whole} opacity={side==='blue'?.34:.30} fill={side==='blue'?'#18a7d9':'#e74a56'}/>
    {highlighted.length>0&&<g mask={`url(#${outside})`} fill="none" data-screen-border="">
      <use href={'#'+current} stroke="#211904" strokeWidth="10"/>
      <use href={'#'+current} stroke="#ffda54" strokeWidth="7"/>
    </g>}
  </svg>;
}
