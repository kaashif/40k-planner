'use client';
import Link from 'next/link';
import {useState} from 'react';
import {lookup,watch,clock,type Source,type Note} from './search';

export default function References(){
  const [query,search]=useState(''), [kind,setKind]=useState(''), [channel,setChannel]=useState('');
  const result=lookup(query,kind,channel);
  const groups=new Map<Source,Note[]>();
  for(const {source,note} of result){
    const group=groups.get(source)??[];
    group.push(note);
    groups.set(source,group);
  }
  function reset(){search('');setKind('');setChannel('')}
  return <>
    <div className="e-control">
      <input type="search" placeholder="Find a matchup, mission, unit or tactic…" value={query} onChange={e=>search(e.target.value)} aria-label="Search video sources"/>
      <select value={channel} onChange={e=>setChannel(e.target.value)} aria-label="Channel">
        <option value="">Both channels</option><option>Art of War 40k</option><option>Happy Krumping</option>
      </select>
      <select value={kind} onChange={e=>setKind(e.target.value)} aria-label="Video type">
        <option value="">All videos</option><option value="Game">Competitive games</option><option>Tactics</option><option value="Special">Specials</option>
      </select>
    </div>
    <div className="e-ideas">
      {['Votann','Allarus','Rapid Ingress','GUO','Priority Assets','Scout','Wings'].map(t=><button key={t} aria-pressed={query===t} onClick={()=>search(t===query?'':t)}>{t}</button>)}
      <button onClick={reset}>Clear filters</button>
    </div>
    <p className="e-count" aria-live="polite">{result.length} {result.length===1?'moment':'moments'} across {groups.size} {groups.size===1?'video':'videos'}</p>
    {!groups.size&&<p>Try the unit or opponent on its own, or clear the channel and video filters.</p>}
    {[...groups].map(([s,notes])=><section key={s.id} id={s.id}>
      <small>{s.channel}　 /　 {s.date}　 /　 {s.kind}{s.members?'　 /　 Members':''}</small>
      <h2>{s.title}</h2>
      <p>{s.context}</p>
      <p className="e-method">{s.evidence}{s.review&&<> · <Link href={'/film/'+s.review+'/'}>Full film-room review →</Link></>}</p>
      {notes.map(n=><article id={s.id+'-'+n.at} key={n.at}>
        <small className="e-target">{s.channel}　 /　 {s.title}　 /　 {s.date}{s.members?'　 /　 Members':''}</small>
        <div><a href={watch(s.id,n.at)} target="_blank" rel="noopener noreferrer" aria-label={'Watch '+s.title+' at '+clock(n.at)}>{clock(n.at)} ↗</a>
          <h3>{n.topic}</h3></div>
        <div><strong>On film</strong><p>{n.observation}</p></div>
        <div><strong>For your list</strong><p>{n.application}</p></div>
      </article>)}
    </section>)}
  </>;
}
