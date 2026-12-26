import {projectedSize,type PlannerMarker} from './planner-utils.ts';

// Conservatively test bounding rectangles, including rotated ovals.
// These are temporary positions, without terrain or deployment-zone checks.
function fits(group:PlannerMarker[],board:PlannerMarker[],gap=0){
  const seen=board.slice();
  for(const m of group){
    const size=projectedSize(m);
    const x=m.x*44,y=m.y*60,w=size.widthMm/50.8,h=size.heightMm/50.8;
    if(x<w||x+w>44||y<h||y+h>60||seen.some(o=>
      Math.abs(x-o.x*44)<w+projectedSize(o).widthMm/50.8+gap && Math.abs(y-o.y*60)<h+projectedSize(o).heightMm/50.8+gap
    ))return false;
    seen.push(m);
  }
  return true;
}
export function stageGroup(group:PlannerMarker[],board:PlannerMarker[],preferOriginal=false){
  if(!group.length||preferOriginal&&fits(group,board))return group;
  const sx=Math.max(...group.map(m=>projectedSize(m).widthMm))/25.4+.4;
  const sy=Math.max(...group.map(m=>projectedSize(m).heightMm))/25.4+.4;
  const cols=Math.min(3,group.length);
  for(let row=1;row<60;row+=.5)for(let left=1;left<44;left+=.5){
    const placed=group.map((m,i)=>{
      const y=row+Math.floor(i/cols)*sy;
      return {...m,x:(left+(i%cols)*sx)/44,y:(m.side==='red'?y:60-y)/60};
    });
    if(fits(placed,board,.1))return placed;
  }
  throw new Error('No free staging space for '+group[0].label+'. Move or remove models first.');
}
