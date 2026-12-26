import test from 'node:test';
import assert from 'node:assert/strict';
import {projectedSize,rotateSelection,screenedUnits,baseEdgeDistance,type PlannerMarker} from './planner-utils.ts';
import {samples,occupied,footprints,wingsOf} from './sight.ts';
import {validatePlan} from './plan-files.ts';
import {kitWings,updateWingEstimate} from './wing-defaults.ts';

const oval:PlannerMarker={id:1,label:'Bloodthirster',rosterUnitId:'cd-t',side:'blue',widthMm:120,heightMm:92,x:.5,y:.5};
const marker={...oval,wings:kitWings(oval)!};
const ids=new Set([1]);
const close=(a:number,b:number)=>assert(Math.abs(a-b)<1e-8,`${a} vs ${b}`);

test('Clockwise rotation preserves base size and turns the whole Bloodthirster silhouette',()=>{
 const next=rotateSelection([marker],ids,90)![0];
 assert.equal(next.angle,90);
 assert.equal(marker.wings.angle,-90);assert.equal(next.wings?.angle,0);
 close(projectedSize(next).widthMm,92);close(projectedSize(next).heightMm,120);
 const before=wingsOf(marker).flat(), after=wingsOf(next).flat();
 after.forEach(([x,y],i)=>{close(x-22,30-before[i][1]);close(y-30,before[i][0]-22);});
 const pts=samples(next).filter(s=>!s.wing);
 close(Math.max(...pts.map(s=>s.p[1])),30+120/50.8);
 const back=rotateSelection([next],ids,-90)![0];assert.deepEqual(back.wings,marker.wings);
});

test('A mixed selection turns around its centre in inches, preserving distances and offsets',()=>{
 const other={...marker,id:2,x:26/44,y:28/60,angle:5};
 const untouched={...oval,id:3};
 const group=[marker,other,untouched];
 const selected=new Set([1,2]);
 const [a,b,c]=rotateSelection(group,selected,45)!;
 close((a.x+b.x)*22,24);close((a.y+b.y)*30,29);
 close(baseEdgeDistance(a,b),baseEdgeDistance(marker,other));
 assert.equal(b.angle,50);assert.equal(c,untouched);
 const back=rotateSelection([a,b,c],selected,-45)!;
 back.forEach((m,i)=>{close(m.x,group[i].x);close(m.y,group[i].y);});
});

test('Board edge correction moves the entire group and refuses impossible rotations',()=>{
 const a={...marker,x:.3,y:.04},b={...marker,id:2,x:.6,y:.04};
 const selected=new Set([1,2]);
 const result=rotateSelection([a,b],selected,90)!;
 close((result[1].y-result[0].y)*60,.3*44);
 close(result[0].y*60,120/50.8);
 assert.equal(rotateSelection([{...a,y:.05},{...b,y:.95}],selected,90),null);
});

test('Only the rotated base or hull occupies a ruin',()=>{
 const pixels=new Uint8ClampedArray(440*600*4);
 pixels[4*(300*440+241)]=255;
 const mask=footprints(440,600,pixels);
 assert.equal(occupied(mask,marker).size,1);
 assert.equal(occupied(mask,{...marker,angle:90}).size,0);
 const hull={...marker,shape:'hull' as const,angle:45};
 close(projectedSize(hull).widthMm,212/Math.sqrt(2));
 assert.equal(occupied(mask,hull).size,1);
});

test('An individual model selects its unit screen, respecting side and extra selections',()=>{
 const army=[{...oval,unitId:'trio'},{...oval,unitId:'trio',id:2},{...oval,unitId:'trio',side:'red' as const,id:3},{...oval,id:4}];
 const {army:blue,highlighted}=screenedUnits(army,'blue',ids);
 assert.equal(blue.length,3);assert.deepEqual(highlighted.map(m=>m.id),[1,2]);
 assert.equal(screenedUnits(army,'red',ids).highlighted.length,0);
 assert.equal(screenedUnits(army,'blue',new Set([1,4])).highlighted.length,3);
});

test('Unedited legacy wings get the kit orientation. Custom dimensions and angles survive saves',()=>{
 const layout='take-and-hold-vs-priority-assets-c';
 const legacy={...marker,widthMm:92,heightMm:120,wings:{span:229,depth:60,angle:-90}};
 assert.equal(updateWingEstimate(legacy,layout).wings?.angle,0);
 const custom={...legacy,wings:{span:211,depth:62,angle:33}};
 const edited=updateWingEstimate(custom,layout);
 assert.deepEqual(edited.wings,{...custom.wings,profile:'bloodthirster'});
 const plan={name:'Rotation',schemaVersion:1,layoutId:layout,armyId:'daemons',markers:[{...edited,angle:15}]};
 assert.deepEqual(validatePlan(JSON.parse(JSON.stringify(plan))),plan);
 assert.throws(()=>validatePlan({...plan,markers:[{...edited,angle:721}]}),/rotation/);
});
