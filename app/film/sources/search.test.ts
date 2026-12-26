import test from 'node:test';
import assert from 'node:assert/strict';
import {lookup,watch,clock,moments,sources} from './search.ts';

test('each video and evidence anchor has a unique canonical YouTube link',()=>{
  assert.equal(sources.length,new Set(sources.map(s=>s.id)).size);
  const links=new Set<string>();
  for(const {source,note} of moments){
    assert.match(source.id,/^[\w-]{11}$/);
    assert.equal(source.edition,11);
    assert(['Happy Krumping','Art of War 40k'].includes(source.channel));
    assert(Number.isSafeInteger(note.at)&&note.at>=0);
    assert(note.observation&&note.application&&source.context&&source.evidence);
    links.add(watch(source.id,note.at));
  }
  assert.equal(links.size,moments.length);
  assert.equal(clock(388),'6:28');
  assert.equal(clock(8880),'2:28:00');
});

test('army shorthand finds timestamped sources and preserves limitations',()=>{
  assert.equal(lookup('Votann RI')[0].note.at,1147);
  assert.equal(lookup('T’au GUO')[0].source.id,'sfR1nvb9VH8');
  assert(lookup('Custodes Calistus').some(row=>row.note.at===252));
  assert.equal(lookup('Allarus')[0].source.id,'7xpsXo9Je58');
  assert(lookup('Skarbrand').some(({source})=>source.review==='war'));
  assert(lookup('','Game').every(({source})=>source.kind==='Game'));
  assert(lookup('Priority Assets','','Happy Krumping').some(({note})=>note.at===1010));
  assert.equal(lookup('nonexistent').length,0);
});
