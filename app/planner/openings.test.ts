import assert from 'node:assert/strict';
import test from 'node:test';
import army from '../../armies/daemons-2000.json' with {type:'json'};
import {deployment} from './daemons.ts';
import {mapPage,openingKey,openingUrl,pair,purge} from './openings.ts';
import {coherencyIssues} from './planner-utils.ts';
import {onBoard,wingsOf} from './sight.ts';
import custodes from '../matchups/daemons-custodes/board.json' with {type:'json'};
import votann from '../matchups/daemons-votann/board.json' with {type:'json'};
import {custodesLayouts} from '../matchups/daemons-custodes/layouts.ts';

test('Purge maps and the two Priority Assets saves use the right variant',()=>{
  assert.deepEqual(['a','b','c'].map((l,i)=>mapPage(purge+l,String(12+i))),['14','13','12']);
  assert.equal(mapPage(pair+'c','23'),'23');
  assert.match(openingUrl(purge+'b',true),/opponent=custodes$/);
  assert.match(openingUrl(pair+'b',true),/opening=guns$/);
  assert.equal(openingKey(pair+'b',false),'deployment-planner:v3:daemons:'+pair+'b');
  assert.notEqual(openingKey(pair+'b',true),openingKey(pair+'b',false));
});

for (const [i,letter] of ['a','b','c'].entries()) {
  for (const group of [purge,pair]) {
    const id=group+letter;
    const board=(group===pair?votann:custodes)[i];
    test(id+' keeps the home pack, coherent groups, reserves and diagram positions',()=>{
      for(const heavy of group===pair?[true,false]:[false]) {
        for(const moved of [true,false]){
          const {markers,deepStrikeMarkers}=deployment(army,id,moved,heavy);
          assert.equal(markers.length,heavy?28:29);
          assert.equal(new Set([...markers,...deepStrikeMarkers].map(m=>m.id)).size,37);
          const reserved=army.units.filter(u=>deepStrikeMarkers.some(m=>m.rosterUnitId===u.id));
          assert.equal(reserved.reduce((n,u)=>n+u.points,0),heavy?910:625);
          assert.equal(coherencyIssues(markers).size,0);
          assert.deepEqual(board.start.H,board.end.H);
          const diagram=moved?board.end:board.start;
          for(const m of markers){
            assert(wingsOf(m).flat().every(onBoard));
            const label=army.units.find(u=>u.id===m.rosterUnitId)!.label as keyof typeof diagram;
            const [x,y]=board.width===60?[60-m.y*60,m.x*44]:[m.x*44,m.y*60];
            assert(diagram[label].some(([u,v])=>Math.hypot(x-u,y-v)<1e-6));
          }
        }
      }
    });
  }
  test('GUO routes on Purge '+letter+' fit a normal move',()=>{
    const [x,y]=custodes[i].start.G[0];
    for(const [u,v] of custodesLayouts[i].routes) assert(Math.hypot(x-u,y-v)<=7);
  });
}
