import {stageGroup} from './staging.ts';
import newyear from '../../plans/opponents/twin.json' with {type:'json'};
import joe from '../../armies/joe-opponents.json' with {type:'json'};
import zak from '../../armies/zak-opponents.json' with {type:'json'};
import type {PlannerMarker} from './planner-utils';
import {custodes} from './custodes.ts';
export type OpponentModel={name:string;count:number;widthMm:number;heightMm:number;move:number;scout:number;shape?:string};
export type OpponentUnit={id:string;name:string;points:number;models:OpponentModel[];source:string;rules:string[];note?:string;hullSource?:string};
export type OpponentList={id:string;name:string;detachments:string;note:string;units:OpponentUnit[]};
export const opponentLists:OpponentList[]=[joe,zak,custodes,newyear];
/** Pack complete coherent groups into free space. Staging ignores terrain/deployment zones. */
export function spawnOpponents(listId:string,units:OpponentUnit[],existing:PlannerMarker[],reserved:PlannerMarker[],nextId:number,side:'blue'|'red'){
 const added:PlannerMarker[]=[];
 for(const unit of units){
  const rosterUnitId=`${listId}:${unit.id}`;
  const specs=unit.models.flatMap(spec=>Array.from({length:spec.count},()=>spec));
  const present=[...existing,...reserved].filter(m=>m.rosterUnitId===rosterUnitId);
  const remaining=specs.filter((spec,index)=>specs.slice(0,index+1).filter(s=>s.name===spec.name).length>present.filter(m=>m.label===spec.name).length);
  if(!remaining.length)continue;
  const group=remaining.map((m,i):PlannerMarker=>({id:nextId+i,x:0,y:0,widthMm:m.widthMm,heightMm:m.heightMm,label:m.name,side,unitId:present[0]?.unitId??rosterUnitId,rosterUnitId,moveInches:m.move,scoutInches:m.scout,shape:m.shape==='hull'?'hull':undefined,ruleTags:unit.rules}));
  const placed=stageGroup(group,[...existing,...added]);
  added.push(...placed);nextId+=placed.length;
 }
 return {added,nextId};
}
