import {Suspense} from 'react';
import Link from 'next/link';
import Guide from './Guide';
import DaemonPriorities from '../DaemonPriorities';
import army from '../../../armies/daemons-2000.json';
import './guide.css';

const root=process.env.NEXT_PUBLIC_BASE_PATH??'';
export const metadata={title:'Daemonic Incursion vs Votann · 40k Field Notes', description:'All three Take and Hold vs Priority Assets openings, both turn orders, and an editable Chaos Daemons deployment.'};
export default function Page(){
  return <main className="kin">
    <nav><Link href="/library/">← All planners</Link><span>11TH EDITION　 /　 TAKE AND HOLD × PRIORITY ASSETS</span>
      <a href={root+'/daemons-votann/Daemonic-Incursion-vs-Yaegirs.pdf'}>Print guide ↗</a></nav>
    <h1>Chaos Daemons <i>vs</i> Leagues of Votann</h1>
    <p className="kin-lead">Hide the wings. Block the Scout lane. Keep a sheltered route to the guns for Skarbrand.</p>
    <Suspense fallback={<p>Loading layouts…</p>}><Guide/></Suspense>
    <section className="kin-notes">
      <DaemonPriorities melee={false}/>
      <div><small>DAEMONIC INCURSION　 /　 2,000 PTS</small><h2>Your army</h2>
        {army.units.map(u=><div className="kin-unit" key={u.id}><a href={u.source}>{u.models} × {u.name}</a><span>{u.points}</span></div>)}
        <p>Start 1,090 points on the table against heavy fire, or 1,375 if the GUO can deploy safely. Protect home from Teleport Crests. <Link href="/matchups/daemons-custodes/">Compare the Custodes opening →</Link></p>
      </div>
      <div><small>THE MATCHUP　 /　 PUBLISHED EXAMPLES</small><h2>Expect six small squads</h2>
        <p><a href="https://listhammer.info/list/12a7419dbfb307d0c2">Brando McCready’s 4–1 Surrey list</a> used Hearthguard Covenant and Needgaârd Oathband. It had 30 Yaegirs, three Carriers, six Pioneers, 15 Hearthguard, 12 Thunderkyn and a Hekaton. This historical example anchors the predictions here. The actual opponent’s list is unknown.</p>
        <p><Link href="/film/sources/#e-1qM2K3Bkg">Nanavati vs Siegler · eight decisions on film →</Link> Their game used Purge the Foe and a different Daemons detachment. Their turn-one Ingress does not transfer to this list.</p>
        <p>Each <a href="https://www.wahapedia.ru/wh40k11ed/factions/leagues-of-votann/Kapricus-Carrier">Carrier</a> can split a ten. One five starts aboard, the other can infiltrate. Watch for the 9″ Scout. <a href="https://www.wahapedia.ru/wh40k11ed/factions/leagues-of-votann/Hernkyn-Yaegirs">Unengaged Yaegirs</a> can move up to D6″ if you finish a move within 8″ in your Movement phase. They may step into your landing space. Check after every move.</p>
        <p>Against <a href="https://listhammer.info/list/97428671371e0391b5">Jim Allan’s 4–1 December variant</a>, expect 20 Yaegirs but two six-model beamer units. Choose Heavy fire and keep the Bloodthirster within 6″ of Be’lakor. Wreathed in Shadows only stops shots from beyond 18″.</p>
      </div>
    </section>
    <section className="kin-score">
      <div><small>THE SCORING RACE</small><h2>Who gets paid?</h2>
        <p><strong>Inescapable Dominion.</strong> Take 4 VP at each turn end for three objectives. At the end of your T2 Command phase, two score 5 more, and holding more adds 4. A 3–2 lead pays 9 here. A 3–3 split pays 5.</p>
        <p><strong>Secure Asset.</strong> They can earn 4 for an action on a non-home objective they control at turn end. They can add 2 for wiping any of your units that began their turn on a central footprint. At their T2 Command check a non-home objective is worth 4 and three objectives pay another 4.</p>
        <p><strong>Flamers.</strong> With all three firing, expect 2.9 unsaved wounds on unbuffed Yaegirs. Once the GUO is on the board, use Nurgle’s Rot on a squad within 12″ to lower T5 to T4 and raise that average to 4.4 before capping casualties. Keep Hounds ready to tip the count.</p>
      </div>
    </section>
    <footer><p>Deployment estimates use the December <a href="https://assets.warhammer-community.com/eng_09-12_warhammer40k_event_companion-nhuujbdwr1-bkjc4crzf4.pdf#page=21">Event Companion, pp. 21–23</a> and <a href="https://rapidingress.com/">Rapid Ingress</a> geometry. Check the physical model, terrain and opponent’s placements. A visible wing can expose a hidden base. The planner uses hobbyists’ approximate widths for <a href="https://www.reddit.com/r/ChaosDaemons40k/comments/1hcvygl/">Be’lakor (216 mm)</a> and <a href="https://www.reddit.com/r/Warhammer40k/comments/dmrqa4/">the Bloodthirster (229 mm) and Skarbrand (140 mm)</a>. The estimated front-to-back wing depths are 55, 80 and 65 mm respectively. The <a href="https://www.reddit.com/r/ChaosDaemons40k/comments/1ucwdyd/">Bloodthirster normally faces a narrow end</a>, so its wings span the 92 mm axis. Select the model to change the mounting or fit the estimates to your build.</p>
      <a href="https://assets.warhammer-community.com/eng_09-12_warhammer_40000_faction_pack_chaos_daemons-rvibmnb3g1-t9nu1ouxda.pdf#page=4">Daemons faction pack</a> · <a href="https://wahapedia.ru/wh40k11ed/the-rules/mission-deck-2026-27/">Mission deck</a> · <a href="https://wahapedia.ru/wh40k11ed/the-rules/core-rules/">Core rules</a>
    </footer>
  </main>;
}
