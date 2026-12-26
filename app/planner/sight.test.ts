import test from 'node:test';
import assert from 'node:assert/strict';
import {footprints,sightLine,occupied} from './sight.ts';
import {validatePlan} from './plan-files.ts';
import type {PlannerMarker} from './planner-utils';
const base:PlannerMarker={id:1,label:'Daemon',side:'blue',x:.5,y:40/60,widthMm:100,heightMm:100};
const wings={span:229,depth:60,angle:0};
const enemy:PlannerMarker={...base,id:2,y:20/60,side:'red',widthMm:32,heightMm:32};
function terrain(x:number,y:number,width:number,height:number){
 const pixels=new Uint8ClampedArray(440*600*4);
 for(let i=x;i<x+width;i++)for(let j=y;j<y+height;j++)pixels[(j*440+i)*4]=255;
 return footprints(440,600,pixels);
}
test('Only an exposed wing can see past this screen in either direction',()=>{
 const mask=terrain(198,340,44,10);
 assert.equal(sightLine(mask,base,enemy),null);
 assert.equal(sightLine(mask,{...base,wings},enemy)?.wing,true);
 assert.equal(sightLine(mask,enemy,{...base,wings})?.wing,true);
 assert.equal(sightLine(mask,{...base,wings:{...wings,angle:90}},enemy),null);
 assert.equal(sightLine(mask,{...base,wings:{...wings,span:100}},enemy),null);
 assert.equal(sightLine(terrain(0,340,440,10),{...base,wings},enemy),null);
 assert.equal(sightLine(terrain(0,0,10,10),{...base,wings},enemy)?.wing,false);
});
test('Wing overhang does not count as occupying the terrain with the base',()=>{
 const mask=terrain(250,385,20,40);
 assert.equal(occupied(mask,{...base,wings}).size,0);
 assert.equal(occupied(mask,{...base,x:26/44,wings}).size,1);
});
test('Wing projections survive JSON and invalid estimates are rejected',()=>{
 const plan={name:'Turn 1',layoutId:'a',armyId:'daemons',schemaVersion:1,markers:[{...base,wings}]};
 assert.deepEqual(validatePlan(JSON.parse(JSON.stringify(plan))).markers[0].wings,wings);
 assert.throws(()=>validatePlan({...plan,markers:[{...base,wings:{...wings,span:-10}}]}),/wing/);
});
