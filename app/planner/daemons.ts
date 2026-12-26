import {kitWings} from './wing-defaults.ts';
import {openingFor, pair, purge} from './openings.ts';
import custodes from '../matchups/daemons-custodes/board.json' with {type:'json'};
import boards from '../matchups/daemons-votann/board.json' with {type:'json'};
import { stageArmy, type Army } from './army-utils.ts';
import type { PlannerMarker } from './planner-utils';

export const defaultBoard = pair + 'a';
export function deployment(army: Army, layout: string, turnOne = false, reserveGuo = false) {
  const formation = stageArmy(army);
  const opponent = openingFor(layout);
  if (!opponent) return formation;
  const vsVotann = opponent === 'votann';
  const index = ['a','b','c'].findIndex(s => layout === (vsVotann ? pair : purge) + s);
  if (index < 0) return formation;
  const board = (vsVotann ? boards : custodes)[index];
  if (vsVotann && reserveGuo) {
    const guo = army.units.find(u => u.label === 'G')!.id;
    formation.deepStrikeMarkers.push(...formation.markers.filter(m => m.rosterUnitId === guo));
    formation.markers = formation.markers.filter(m => m.rosterUnitId !== guo);
  }
  const table: Record<string, number[][]> = turnOne ? board.end : board.start;
  const counts: Record<string, number> = {};
  const markers = formation.markers.map((m): PlannerMarker => {
    const key = army.units.find(u => u.id === m.rosterUnitId)!.label;
    const nth = counts[key] ?? 0;
    counts[key] = nth + 1;
    const [x,y,w,h] = table[key][nth];
    // The study turns the long edge of C towards the player.
    const placed = vsVotann && index === 2
      ? {...m, x: y/44, y: (60-x)/60, widthMm:h, heightMm:w, ...(m.wings && { wings:{...m.wings, angle:m.wings.angle-90} })}
      : {...m, x:x/44, y:y/60, widthMm:w, heightMm:h};
    if(m.wings?.profile==='bloodthirster')placed.wings=kitWings(placed);
    return placed;
  });
  return {markers, deepStrikeMarkers:formation.deepStrikeMarkers};
}
