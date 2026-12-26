import videos from './library.json' with {type:'json'};

export const sources = videos;
export type Source = typeof videos[number];
export type Note = Source['notes'][number];
export const moments = sources.flatMap(source=>source.notes.map(note=>({source,note})));

export const watch = (id:string, at:number) => 'https://www.youtube.com/watch?v='+id+'&t='+at+'s';
export const clock = (at:number) => [Math.floor(at/3600),Math.floor(at/60)%60,at%60]
  .slice(at<3600?1:0).map((v,i)=>i?String(v).padStart(2,'0'):String(v)).join(':');

const aliases:Record<string,string> = {
  'great unclean one':'guo', 'be lakor':'belakor', 't au':'tau', 'k rump':'krump',
  'krumping':'krump', 'blood crushers':'crushers', 'bloodcrushers':'crushers',
  'bloodcrusher':'crushers', 'dogs':'hounds', 'screens':'screen', 'screening':'screen',
  'scouts':'scout', 'pa':'priority assets', 'ds':'deep strike', 'th':'take and hold',
  'ri':'rapid ingress', 'staging':'stage', 'reserves':'reserve','yaegir':'yaegirs',
  'dreadnoughts':'dreadnought', 'plaguebearer':'plaguebearers', 'pb':'plaguebearers',
};
function normalize(text:string) {
  let result=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  for(const [key,alias] of Object.entries(aliases)) result=result.replace(new RegExp('\\b'+key+'\\b','g'),alias);
  return result;
}

const index=moments.map(({source,note})=>({
  topic:normalize(note.topic),
  source:normalize([source.title,source.context,source.channel,source.kind,source.id].join(' ')),
  evidence:normalize(note.observation),
  advice:normalize(note.application)
}));

/** Search the same evidence in the website and the command-line citation lookup.
 * A recorded observation ranks above a match in the suggested application. */
export function lookup(query='',kind='',channel=''){
  const terms=normalize(query).split(' ').filter(Boolean);
  return moments.flatMap(({source,note},i)=>{
    if((kind && source.kind!==kind) || (channel && source.channel!==channel)) return [];
    const row=index[i];
    let score=0;
    for(const term of terms){
      const rank=row.topic.includes(term)?6:row.evidence.includes(term)?4:row.source.includes(term)?3:row.advice.includes(term)?1:0;
      if(!rank)return [];
      score+=rank;
    }
    return [{source,note,score}];
  }).sort((a,b)=>b.score-a.score);
}
