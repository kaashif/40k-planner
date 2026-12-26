const prefix=process.env.NEXT_PUBLIC_BASE_PATH??'';
import {sources,watch,clock} from '../film/sources/search';

const votann='e-1qM2K3Bkg', custodes='7xpsXo9Je58';
// Deployment, first turn and second turn. Offsets are in the linked cuts.
export const references = {
  votann: [
    [[votann,388],[votann,695],[votann,1147]],
    [[votann,327],['aEP6YRN77Vo',1010],[votann,1691]],
    [[votann,388],[votann,906],[votann,8880]]
  ],
  custodes: [
    [[custodes,714],['uXHvq5RbKJg',252],[custodes,1176]],
    [[custodes,907],[custodes,1253],[custodes,1330]],
    [[custodes,990],[custodes,1253],[custodes,1176]]
  ]
} as const;

export default function OnFilm({enemy,layout,step}:{enemy:keyof typeof references,layout:number,step:number}){
  const [id,at]=references[enemy][layout][step];
  const source=sources.find(v=>v.id===id)!;
  const note=source.notes.find(n=>n.at===at)!;
  return <aside className="kin-film">
    <strong>{note.topic}</strong> · <a href={watch(id,at)} target="_blank" rel="noopener noreferrer">{source.channel} {clock(at)} ↗</a>{source.members?' · Members':''}
    <p>{note.observation}</p>
    <a href={prefix+'/film/sources/#'+id+'-'+at}>How it applies to your list →</a>
  </aside>;
}
