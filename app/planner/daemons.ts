import {kitWings} from './wing-defaults';
import boards from '../matchups/daemons-votann/board.json';
import { stageArmy, type Army } from './army-utils';
import type { PlannerMarker } from './planner-utils';

export const pair = 'take-and-hold-vs-priority-assets-';
export const defaultBoard = pair + 'a';
export function deployment(army: Army, layout: string, turnOne = false) {
  const formation = stageArmy(army);
  const index = ['a','b','c'].findIndex(s => layout === pair + s);
  if (index < 0) return formation;
  const board = boards[index];
  const table: Record<string, number[][]> = turnOne ? board.end : board.start;
  const counts: Record<string, number> = {};
  const markers = formation.markers.map((m): PlannerMarker => {
    const key = army.units.find(u => u.id === m.rosterUnitId)!.label;
    const nth = counts[key] ?? 0;
    counts[key] = nth + 1;
    const [x,y,w,h] = table[key][nth];
    // The study turns the long edge of C towards the player.
    const placed = index === 2
      ? {...m, x: y/44, y: (60-x)/60, widthMm:h, heightMm:w, ...(m.wings && { wings:{...m.wings, angle:m.wings.angle-90} })}
      : {...m, x:x/44, y:y/60, widthMm:w, heightMm:h};
    if(m.wings?.profile==='bloodthirster')placed.wings=kitWings(placed);
    return placed;
  });
  return {markers, deepStrikeMarkers:formation.deepStrikeMarkers};
}
