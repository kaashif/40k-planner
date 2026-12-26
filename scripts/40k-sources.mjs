#!/usr/bin/env node
import { lookup, watch, clock } from '../app/film/sources/search.ts';

const args=process.argv.slice(2);
const query=args.filter(arg=>!arg.startsWith('--')).join(' ');
const kind=args.includes('--games')?'Game':args.includes('--tactics')?'Tactics':'';
const reports=lookup(query,kind).map(({source,note})=>({
  video: source.title, channel:source.channel, date:source.date, edition:source.edition,
  type:source.kind, membersOnly:source.members, context:source.context, evidence:source.evidence,
  ...note, time:clock(note.at), url:watch(source.id,note.at)
}));
if(args.includes('--json'))console.log(JSON.stringify(reports,null,2));
else if (!reports.length) console.log('No matching moments. Try a unit name, mission or opponent separately.');
else for(const r of reports)console.log(
  r.video+' · '+r.channel+' · '+r.date+' · '+r.time+(r.membersOnly?' · Members':'')+'\n'+
  r.context+'\n'+r.topic+' — '+r.observation+'\nFor this army — '+r.application+'\n'+r.url+'\n'
);
