export const TABLE_WIDTH = 44;
export const TABLE_HEIGHT = 60;
export const MM_PER_INCH = 25.4;

export type Wings = { profile?:string; span: number; depth: number; angle: number };
export type PlannerMarker = {
  /** Clockwise from the deployed base, independent of custom wing trim. */
  angle?: number;
  wings?: Wings;
  id: number;
  x: number;
  y: number;
  widthMm: number;
  heightMm: number;
  label: string;
  side: 'blue' | 'red';
  unitId?: string;
  rosterUnitId?: string;
  moveInches?: number;
  scoutInches?: number;
  shape?: 'hull';
  ruleTags?: string[];
};

// The board is rectangular. Rotate in physical units, never percentages.
export function rotateVector(x:number, y:number, degrees:number) {
  const rad=degrees*Math.PI/180;
  const c=Math.cos(rad), s=Math.sin(rad);
  return {x:x*c-y*s, y:x*s+y*c};
}

export function projectedSize(m:PlannerMarker) {
  const {widthMm:w,heightMm:h}=m;
  if (!m.angle || (w===h && m.shape!=='hull')) return {widthMm:w,heightMm:h};
  const rad=m.angle*Math.PI/180, c=Math.abs(Math.cos(rad)), s=Math.abs(Math.sin(rad));
  return m.shape==='hull'
    ? {widthMm:w*c+h*s,heightMm:w*s+h*c}
    : {widthMm:Math.hypot(w*c,h*s),heightMm:Math.hypot(w*s,h*c)};
}

export function turn(angle:number, delta:number){
  return ((angle+delta+180)%360+360)%360-180;
}

export function rotateSelection(markers:PlannerMarker[], ids:ReadonlySet<number>, degrees:number) {
  const group=markers.filter(m=>ids.has(m.id));
  if(!group.length)return markers;
  const cx=group.reduce((sum,m)=>sum+m.x,0)/group.length;
  const cy=group.reduce((sum,m)=>sum+m.y,0)/group.length;
  const rotated=new Map<number,PlannerMarker>();
  let minX=-Infinity,minY=-Infinity,maxX=Infinity,maxY=Infinity;
  for(const m of group){
    const offset=rotateVector((m.x-cx)*TABLE_WIDTH,(m.y-cy)*TABLE_HEIGHT,degrees);
    const next:PlannerMarker={
      ...m, x:cx+offset.x/TABLE_WIDTH, y:cy+offset.y/TABLE_HEIGHT,
      angle:turn(m.angle??0,degrees),
      ...(m.wings && {wings:{...m.wings,angle:turn(m.wings.angle,degrees)}})
    };
    const size=projectedSize(next);
    const rx=size.widthMm/(2*MM_PER_INCH*TABLE_WIDTH);
    const ry=size.heightMm/(2*MM_PER_INCH*TABLE_HEIGHT);
    minX=Math.max(minX,rx-next.x);
    maxX=Math.min(maxX,1-rx-next.x);
    minY=Math.max(minY,ry-next.y);
    maxY=Math.min(maxY,1-ry-next.y);
    rotated.set(m.id,next);
  }
  // Apply a single translation at an edge so the formation stays intact.
  if(minX>maxX+1e-10 || minY>maxY+1e-10)return null;
  const dx=Math.max(minX,Math.min(0,maxX)),dy=Math.max(minY,Math.min(0,maxY));
  return markers.map(m=>{
    const next=rotated.get(m.id);
    return next?{...next,x:next.x+dx,y:next.y+dy}:m;
  });
}

function unitGroupKey(marker: PlannerMarker) {
  return marker.unitId ?? `model-${marker.id}`;
}

export function screenedUnits(markers:PlannerMarker[],side:PlannerMarker['side'],selected:ReadonlySet<number>){
  const army=markers.filter(m=>m.side===side);
  const groups=new Set(army.filter(m=>selected.has(m.id)).map(unitGroupKey));
  return {army,highlighted:army.filter(m=>groups.has(unitGroupKey(m)))};
}

export function moveSelectedUnitsToDeepStrike(markers: PlannerMarker[], deepStrikeMarkers: PlannerMarker[], selectedIds: number[]) {
  const selected = new Set(selectedIds);
  const unitGroups = new Set(markers.filter((marker) => selected.has(marker.id)).map(unitGroupKey));
  const moved = markers.filter((marker) => unitGroups.has(unitGroupKey(marker)));
  return {
    markers: markers.filter((marker) => !unitGroups.has(unitGroupKey(marker))),
    deepStrikeMarkers: [...deepStrikeMarkers.filter((marker) => !unitGroups.has(unitGroupKey(marker))), ...moved],
  };
}

function directionalRadius(marker: PlannerMarker, dx: number, dy: number) {
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return 0;
  const {x:ux,y:uy} = rotateVector(dx/distance,dy/distance,-(marker.angle??0));
  const radiusX = marker.widthMm / MM_PER_INCH / 2;
  const radiusY = marker.heightMm / MM_PER_INCH / 2;
  if(marker.shape==='hull')return Math.min(radiusX/Math.abs(ux),radiusY/Math.abs(uy));
  return 1 / Math.sqrt((ux * ux) / (radiusX * radiusX) + (uy * uy) / (radiusY * radiusY));
}

/** Base-edge gap along the line of centres (an approximation for non-circular footprints). */
export function baseEdgeDistance(left: PlannerMarker, right: PlannerMarker) {
  const dx = (right.x - left.x) * TABLE_WIDTH;
  const dy = (right.y - left.y) * TABLE_HEIGHT;
  const centreDistance = Math.hypot(dx, dy);
  if (centreDistance === 0) return 0;
  return Math.max(0, centreDistance - directionalRadius(left, dx, dy) - directionalRadius(right, -dx, -dy));
}

/**
 * A unit is coherent when every model is within 2 inches of another model and
 * no pair of models is more than 9 inches apart. Both rules measure base edge
 * to base edge, rather than requiring a base to be wholly within either range.
 */
export function coherencyIssues(markers: PlannerMarker[]) {
  const groups = new Map<string, PlannerMarker[]>();
  for (const marker of markers) {
    const key = `${marker.side}:${marker.unitId || `single-${marker.id}`}`;
    groups.set(key, [...(groups.get(key) ?? []), marker]);
  }

  const issues = new Map<number, string[]>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const marker of group) {
      const distances = group.filter(({ id }) => id !== marker.id).map((other) => baseEdgeDistance(marker, other));
      const markerIssues = [];
      if (Math.min(...distances) > 2 + 1e-6) markerIssues.push('not within 2″ of another model in its unit');
      if (Math.max(...distances) > 9 + 1e-6) markerIssues.push('more than 9″ from another model in its unit');
      if (markerIssues.length) issues.set(marker.id, markerIssues);
    }
  }
  return issues;
}

export type CoherencyMeasurement = {
  key: string;
  from: PlannerMarker;
  to: PlannerMarker;
  distance: number;
  limit: 2 | 9;
};

/** Lines that explain each failed coherency test without duplicating pairs. */
export function coherencyMeasurements(markers: PlannerMarker[]) {
  const groups = new Map<string, PlannerMarker[]>();
  for (const marker of markers) {
    const key = `${marker.side}:${marker.unitId || `single-${marker.id}`}`;
    groups.set(key, [...(groups.get(key) ?? []), marker]);
  }

  const measurements = new Map<string, CoherencyMeasurement>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const marker of group) {
      const neighbours = group
        .filter(({ id }) => id !== marker.id)
        .map((other) => ({ other, distance: baseEdgeDistance(marker, other) }))
        .sort((left, right) => left.distance - right.distance);
      if (neighbours[0].distance > 2 + 1e-6) {
        const other = neighbours[0].other;
        const pair = [marker.id, other.id].sort((a, b) => a - b).join('-');
        measurements.set(`2-${pair}`, { key: `2-${pair}`, from: marker, to: other, distance: neighbours[0].distance, limit: 2 });
      }
      for (const { other, distance } of neighbours) {
        if (distance <= 9 + 1e-6) continue;
        const pair = [marker.id, other.id].sort((a, b) => a - b).join('-');
        measurements.set(`9-${pair}`, { key: `9-${pair}`, from: marker, to: other, distance, limit: 9 });
      }
    }
  }
  return [...measurements.values()];
}

type Rect = { left: number; right: number; top: number; bottom: number };
export type UnitLabelPlacement = {
  key: string;
  label: string;
  markerIds: number[];
  x: number;
  y: number;
  side: 'top' | 'right' | 'bottom' | 'left';
};

export function constrainMove(
  origin: { x: number; y: number },
  destination: { x: number; y: number },
  maximumInches: number,
) {
  const dx = (destination.x - origin.x) * TABLE_WIDTH;
  const dy = (destination.y - origin.y) * TABLE_HEIGHT;
  const requestedDistance = Math.hypot(dx, dy);
  if (requestedDistance <= maximumInches || requestedDistance === 0) return destination;
  const scale = maximumInches / requestedDistance;
  return { x: origin.x + dx * scale / TABLE_WIDTH, y: origin.y + dy * scale / TABLE_HEIGHT };
}

function overlapArea(left: Rect, right: Rect) {
  return Math.max(0, Math.min(left.right, right.right) - Math.max(left.left, right.left))
    * Math.max(0, Math.min(left.bottom, right.bottom) - Math.max(left.top, right.top));
}

/** Place one label per unit on whichever side collides least with bases and labels. */
export function placeUnitLabels(markers: PlannerMarker[]): UnitLabelPlacement[] {
  const groups = new Map<string, PlannerMarker[]>();
  for (const marker of markers) {
    const key = `${marker.side}:${marker.unitId || `single-${marker.id}`}`;
    groups.set(key, [...(groups.get(key) ?? []), marker]);
  }

  const baseRects = markers.map((marker): Rect => {
    const size = projectedSize(marker);
    const halfWidth = size.widthMm / MM_PER_INCH / TABLE_WIDTH / 2;
    const halfHeight = size.heightMm / MM_PER_INCH / TABLE_HEIGHT / 2;
    return { left: marker.x - halfWidth, right: marker.x + halfWidth, top: marker.y - halfHeight, bottom: marker.y + halfHeight };
  });
  const placedRects: Rect[] = [];
  const placements: UnitLabelPlacement[] = [];
  const orderedGroups = [...groups.entries()].sort((left, right) => right[1].length - left[1].length);

  for (const [key, group] of orderedGroups) {
    const bounds = group.reduce((rect, marker) => {
      const size = projectedSize(marker);
      const halfWidth = size.widthMm / MM_PER_INCH / TABLE_WIDTH / 2;
      const halfHeight = size.heightMm / MM_PER_INCH / TABLE_HEIGHT / 2;
      return {
        left: Math.min(rect.left, marker.x - halfWidth), right: Math.max(rect.right, marker.x + halfWidth),
        top: Math.min(rect.top, marker.y - halfHeight), bottom: Math.max(rect.bottom, marker.y + halfHeight),
      };
    }, { left: 1, right: 0, top: 1, bottom: 0 });
    const label = group[0].label;
    const width = Math.min(.28, Math.max(.1, label.length * .0062));
    // Labels use fixed-pixel type inside a responsive board, so reserve enough
    // relative height for the narrow mobile battlefield as well as desktop.
    const height = .04;
    const gap = .007;
    const centreX = (bounds.left + bounds.right) / 2;
    const centreY = (bounds.top + bounds.bottom) / 2;
    const candidates = [
      { side: 'top' as const, x: centreX, y: bounds.top - gap, rect: { left: centreX - width / 2, right: centreX + width / 2, top: bounds.top - gap - height, bottom: bounds.top - gap } },
      { side: 'right' as const, x: bounds.right + gap, y: centreY, rect: { left: bounds.right + gap, right: bounds.right + gap + width, top: centreY - height / 2, bottom: centreY + height / 2 } },
      { side: 'bottom' as const, x: centreX, y: bounds.bottom + gap, rect: { left: centreX - width / 2, right: centreX + width / 2, top: bounds.bottom + gap, bottom: bounds.bottom + gap + height } },
      { side: 'left' as const, x: bounds.left - gap, y: centreY, rect: { left: bounds.left - gap - width, right: bounds.left - gap, top: centreY - height / 2, bottom: centreY + height / 2 } },
    ];
    const score = (rect: Rect) => {
      const outside = Math.max(0, -rect.left) + Math.max(0, rect.right - 1) + Math.max(0, -rect.top) + Math.max(0, rect.bottom - 1);
      const baseOverlap = baseRects.reduce((total, base) => total + overlapArea(rect, base), 0);
      const labelOverlap = placedRects.reduce((total, placed) => total + overlapArea(rect, placed), 0);
      return outside * 1_000_000 + baseOverlap * 10_000 + labelOverlap * 15_000;
    };
    const chosen = candidates.reduce((best, candidate) => score(candidate.rect) < score(best.rect) ? candidate : best);
    placedRects.push(chosen.rect);
    placements.push({ key, label, markerIds: group.map(({ id }) => id), x: chosen.x, y: chosen.y, side: chosen.side });
  }
  return placements;
}
