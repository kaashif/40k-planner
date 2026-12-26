import {Suspense} from 'react';
import Link from 'next/link';
import Guide from '../daemons-votann/Guide';
import DaemonPriorities from '../DaemonPriorities';
import {custodes} from '../../planner/custodes';
import '../daemons-votann/guide.css';

export const metadata = {
  title:'Daemonic Incursion vs Custodes · 40k Field Notes',
  description:'Take and Hold vs Purge the Foe with Trajann and eight Allarus. Deploy on A, B and C, compare both turn orders and edit the army.'
};

export default function Page(){
  return <main className="kin">
    <nav><Link href="/library/">← All planners</Link><span>11TH EDITION　 /　 TAKE AND HOLD × PURGE THE FOE</span>
      <Link href="/matchups/daemons-votann/">vs Votann →</Link></nav>
    <h1>Chaos Daemons <i>vs</i> Adeptus Custodes</h1>
    <p className="kin-lead">Hide the wings from the Caladius. Give the Great Unclean One two objectives to defend and make Trajann work for a clean charge.</p>
    <Suspense fallback={<p>Loading layouts…</p>}><Guide custodes/></Suspense>
    <section className="kin-notes">
      <DaemonPriorities melee/>
      <div><small>OPPONENT　 /　 PURGE THE FOE</small><h2>Trajann and eight Allarus</h2>
        {custodes.units.map(u=><div className="kin-unit" key={u.id}><a href={u.source}>{u.name}</a><span>{u.points}</span></div>)}
        <p>Trajann leads a trio. The other three and the pair can threaten different lanes. The planner starts with the Annihilator option for the Caladius.</p>
      </div>
      <div><small>YOUR SECOND WAVE　 /　 2,000 PTS</small><h2>Keep a route back in</h2>
        <p>Start with 1,375 points on the table. Hold Skarbrand and the Skullmaster’s six Bloodcrushers in Deep Strike. Check space for all seven cavalry bases before deciding which flank to reinforce.</p>
        <p>A centre is valuable at turn end, but an easy kill pays Purge. Use the Plaguebearers to force a charge that leaves his unit exposed. Keep the Bloodthirster close enough to punish it.</p>
        <p>Check <a href="https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/">Calistus</a> and where a readied unit could finish after moving through models. Close those gaps. If Sisters hold a flank alone, clear them and make an expensive unit turn back.</p>
      </div>
    </section>
    <footer><p>Green routes use the GUO’s 7″ move and 130 mm base. Check actual wall clearance, enemy positions and wing tips on the table. The diagrams use the December <a href="https://assets.warhammer-community.com/eng_09-12_warhammer40k_event_companion-nhuujbdwr1-bkjc4crzf4.pdf#page=12">Event Companion, pp. 12–14</a> and <a href="https://rapidingress.com/">Rapid Ingress</a> terrain.</p>
      <Link href="/film/sources/#7xpsXo9Je58">Watch the Custodes counterplay lesson →</Link> · Previous studies · <Link href="/matchups/custodes-purge/">Monster Mash on A</Link> · <Link href="/matchups/custodes/">Take and Hold mirror</Link>
    </footer>
  </main>;
}
