import daemons from '../../armies/daemons-2000.json' with {type:'json'};
import {turn,type PlannerMarker} from './planner-utils.ts';

// Layout C displays the horizontal study rotated a quarter turn left.
// Older plans encoded quarter turns by swapping the two base diameters.
export function kitWings(m:PlannerMarker){
  const u=daemons.units.find(u=>u.id===m.rosterUnitId);
  if(!u?.wings)return;
  const offset=m.heightMm>m.widthMm?90:0;
  return {...u.wings,angle:turn(u.wings.angle,offset+(m.angle??0))};
}

const oldDepth:Record<string,number>={belakor:54,skarbrand:42,bloodthirster:60};
export function updateWingEstimate(m:PlannerMarker,layout:string):PlannerMarker {
  const w=m.wings;
  if(!w||w.profile)return m;
  const kit=kitWings(m);
  if(!kit)return m;
  const oldDefault=layout==='take-and-hold-vs-priority-assets-c' && kit.profile!=='skarbrand'?-90:0;
  const pristine=w.span===kit.span && w.depth===oldDepth[kit.profile] && w.angle===oldDefault && !m.angle;
  const angle=kit.profile==='bloodthirster'?kit.angle:oldDefault;
  return {...m,wings:pristine?{...kit,angle}:{...w,profile:kit.profile}};
}

// A fresh deployment sets facing. Keep the user's span, depth and the way
// their wings are mounted relative to the base when resetting positions.
export function refitWings(fresh:PlannerMarker,previous?:PlannerMarker){
  if(!fresh.wings||!previous?.wings)return fresh.wings;
  const old=kitWings(previous);
  if(!old)return previous.wings;
  const trim=previous.wings.angle-(old.profile==='bloodthirster'?old.angle:previous.angle??0);
  return {...previous.wings,angle:turn(old.profile==='bloodthirster'?fresh.wings.angle:0,trim)};
}
