import type { Metadata } from 'next';
import Link from 'next/link';
import ChargeOdds from './ChargeOdds';
import profiles from './profiles.json';
import { custodesRules, daemonRules, sources, unitNotes } from './field-notes';
import './custodes.css';

export const metadata: Metadata = {
  title: 'Daemonic Incursion vs Custodes | 40k Planner',
  description: '11th-edition Take and Hold matchup for the 1,995-point Skullmaster list against Trajann, Allarus and Custodes dreadnoughts.',
};

type Profile = (typeof profiles)[number];
const stats = ['M', 'T', 'Sv', 'W', 'Ld', 'OC', 'Inv'];
const weaponColumns = ['R', 'A', 'Hit', 'S', 'AP', 'D'];

function WeaponTable({ weapons, label }: { weapons: Profile['weapons']; label: string }) {
  return <div className="cc-table-scroll" tabIndex={0} role="region" aria-label={label}>
    <table className="cc-weapons">
      <thead><tr><th scope="col">Weapon</th>{weaponColumns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{weapons.map(([name, traits, ...cells], index) => <tr key={index}>
        <th scope="row">{name}{traits && <small>{traits}</small>}</th>
        {cells.slice(0, 6).map((value, i) => <td key={i}>{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

function ProfileCard({ profile }: { profile: Profile }) {
  const equipped = profile.weapons.filter(weapon => weapon[8] === true);
  const alternatives = profile.weapons.filter(weapon => weapon[8] === false);
  return <details id={profile.id} className="cc-profile">
    <summary>
      <div><h3>{profile.name}</h3><p>{profile.selection} · {profile.base}</p></div>
      <dl>{stats.map((label, index) => <div key={label}><dt>{label}</dt><dd>{profile.stats[index]}</dd></div>)}</dl>
    </summary>
    <div className="cc-profile-body">
      <WeaponTable weapons={equipped} label={profile.name + ' equipped weapon profiles'}/>
      {alternatives.length > 0 && <details className="cc-alternatives"><summary>Other datasheet weapon options</summary>
        <WeaponTable weapons={alternatives} label={profile.name + ' other weapons'}/>
      </details>}
      <ul>{unitNotes[profile.id].map(note => <li key={note}>{note}</li>)}</ul>
      <a href={profile.source}>Full Wahapedia datasheet ↗</a>
    </div>
  </details>;
}

function Rules({ rules, href, name }: { rules: ReadonlyArray<readonly [string, string]>; href: string; name: string }) {
  return <><dl className="cc-rules">{rules.map(([title, description]) => <div key={title}><dt>{title}</dt><dd>{description}</dd></div>)}</dl>
    <a href={href}>Wahapedia · {name} ↗</a></>;
}

export default function CustodesMatchup() {
  return <main className="cc-page">
    <header className="cc-hero">
      <Link href="/matchups/daemons-custodes/">Current 2,000-point plan vs Trajann and eight Allarus →</Link>
      <div className="cc-breadcrumb"><Link href="/">40k Planner</Link><span>11th edition · Take and Hold mirror</span></div>
      <h1>Daemonic Incursion<br/><em>vs Custodes</em></h1>
      <p>Clear a lane for the Bloodcrushers, then force the dreads to defend different objectives.</p>
      <div className="cc-sides">
        <div><span>Your army</span><strong>Daemonic Incursion</strong><small>1,995 pts · Skullmaster variant</small></div>
        <div><span>Opponent</span><strong>Adeptus Custodes</strong><small>2,000 pts · Lions, Moritoi, Solar Watch</small></div>
      </div>
    </header>
    <nav className="cc-nav" aria-label="Matchup sections">
      <a href="#deployment">Deployment</a><a href="#tactics">Tactics</a><a href="#rules">Rules</a><a href="#custodes-profiles">Custodes profiles</a><a href="#daemon-profiles">Daemon profiles</a>
    </nav>

    <section id="deployment">
      <h2>Deployment and reserves</h2>
      <div className="cc-grid">
        <article className="cc-panel"><h3>Start on the board <span>1,075 pts</span></h3>
          <p><b>Be’lakor and Lord of Change.</b> Stage behind obscuring terrain where the Lord can stay in Be’lakor’s 6″ protection bubble and both can reach a useful shooting lane. Wreathed is the default if the Caladius can see the lane.</p>
          <p><b>Plaguebearers.</b> Start in range of home to secure it in your first Command phase. Advance toward midfield once your backfield screen is in place.</p>
          <p><b>Flamers, Screamers and Flesh Hounds.</b> Use Flamers as a close screen or action unit, Screamers as your fastest flank unit, and Hounds to screen home or clear Sisters. Your Hounds are the extra unit in the saved roster.</p>
        </article>
        <article className="cc-panel cc-reserve"><h3>Start in Deep Strike <span>920 pts</span></h3>
          <p><b>Skarbrand 330 · GUO 295 · Bloodcrushers + Skullmaster 295.</b> This fits the core 1,000-point reserve cap at Strike Force. Plan their first normal arrival for round two.</p>
          <p><b>Mark two landing areas.</b> Find a safe staging spot for the GUO or Skarbrand and an alternate lane for six oval bases plus the Skullmaster. Test the entire footprint and the charge route. Protect the lane before the Sisters Scout into it.</p>
          <p><b>Rapid Ingress when needed.</b> A safe arrival behind cover at the end of their Movement phase can buy a Normal move before the charge on your turn. Use it when windows for a direct drop are poor. Denizens only works in your own Movement phase.</p>
        </article>
      </div>
      <div className="cc-grid cc-deployment-extra">
        <article className="cc-panel"><h3>Battlefield Dominance</h3>
          <p>If both players select Take and Hold, plan for the mirror mission. In rounds 1–2, holding more objectives at the end of your turn earns 2 VP. From round 2 the main check gives 3 VP per held objective, plus 2 VP per held non-home objective if you still hold home. The main check is at the end of Command, moving to the end of the turn in round 5.</p>
          <p>Home plus two midfield objectives is 13 VP at the main check before any applicable mission cap. Protect home against late Allarus, Venatari or Caladius ingress.</p>
          <p><Link href="/missions/">Mission layouts</Link> · <a href={sources.mission}>Wahapedia mission source ↗</a></p>
        </article>
        <ChargeOdds/>
      </div>
    </section>

    <section id="tactics">
      <h2>How to win the matchup</h2>
      <ol className="cc-plan">
        <li><h3>Break the screen before committing the drop</h3><p>Prioritize Sisters on the lane you want. They deny landing space, hold objectives and blunt your Psychic shooting. Hounds and Screamers bring non-Psychic attacks. Force one side open in round one, then check whether Be’lakor’s Shadow reaches the resulting landing zone at the start of your Movement phase.</p></li>
        <li><h3>Choose the reserve order based on the board</h3><p>If the tank or Galatus is exposed, land Skarbrand where he can threaten it, then check whether his Khorne aura accommodates the whole Skullmaster unit. If the direct charge would strand him, ingress from cover. Land the GUO where he can contest an objective and apply Nurgle’s Rot to a target the rest of your army can reach. A safe second landing still matters if the first charge fails.</p></li>
        <li><h3>Make the Custodes pay for holding the center</h3><p>The fresh Telemon has OC6, reduces incoming ranged damage and ignores wounds on a 5+. Invest in Skarbrand’s melee only if removing it changes the score. Otherwise pressure the Galatus, the tank or a Sister-held objective. Count OC again after chipping a dread or forcing Battle-shock.</p></li>
        <li><h3>Force one decisive fight at a time</h3><p>Check whether Trajann can intervene before sending the Crushers in. Plan which unit fights first and budget for Counteroffensive if two expensive units charge. Skullmaster’s forced tests on charge can strip OC, but Custodes have Feel No Pain against the mortal wounds from Brass Stampede. Watch for Vigil Unending before committing a damage-heavy weapon into Allarus.</p></li>
        <li><h3>Keep a fast unit for the last scoring turn</h3><p>Use Screamers, Hounds or a Realm of Chaos pickup to respond when the Terminators or Venatari leave a lane. If you hold home and the Telemon’s lane has become too expensive, send your mobile units to a softer objective. Keep measuring the enemy’s reserve entry lanes each turn.</p></li>
      </ol>
    </section>

    <section id="rules">
      <h2>Rules to call out at the table</h2>
      <div className="cc-grid">
        <article className="cc-panel"><h3>Custodes</h3><Rules rules={custodesRules} href={sources.custodes} name="Custodes army and detachments"/></article>
        <article className="cc-panel cc-reserve"><h3>Daemonic Incursion</h3><Rules rules={daemonRules} href={sources.daemons} name="Daemons army and detachment"/></article>
      </div>
      <article className="cc-panel cc-core">
        <h3>Core interactions</h3>
        <p>Measure from bases and test the whole arriving unit against enemy models. Ingress leaves the arriving unit unable to move again before the next Charge phase unless a rule says otherwise. Rapid Ingress begins in round two. Overwatch is at the end of the opponent’s Movement phase and uses snap shooting. Heroic Intervention can bring a nearby eligible unit into a fight at the end of your Charge phase, and Counteroffensive can change the order after your first attack.</p>
        <p>Use the datasheet’s weapon keywords when checking saves and damage. Precision can reach a visible attached Character. Psychic weapons can ignore BS, WS and hit modifiers, including the hit penalties on your damaged Psychic monsters. Hidden infantry in eligible terrain normally needs an enemy within 15″ to be seen, and a Prosecutor can extend that range by 3″ after tagging a visible unit. Psychic Null matters for the Lord of Change and Flamers, and Rendax or Anti-Psyker can change the expected output against your Monsters. Account separately for the Galatus wound modifier, the Telemon’s ranged damage reduction and the dreads’ current OC.</p>
        <a href={sources.core}>Wahapedia · 11th-edition core rules ↗</a>
      </article>
    </section>

    {[['custodes', 'Custodes profiles'], ['daemons', 'Daemon profiles']].map(([side, title]) => <section className="cc-profile-section" id={(side === 'daemons' ? 'daemon' : side) + '-profiles'} key={side}>
      <h2>{title}</h2>
      <p>Open a card for the weapon profiles and matchup reminders. Stats and attacks are listed per model and weapon at base value. Upgrades, auras and bearer counts appear in the notes.</p>
      <div className="cc-profile-list">{profiles.filter(profile => profile.side === side).map(profile => <ProfileCard key={profile.id} profile={profile}/>)}</div>
    </section>)}

    <footer className="cc-footer">Rules and statlines checked against Wahapedia’s 11th-edition pages. Roster points and selections follow the supplied Custodes export and the saved <a href="https://github.com/kaashif/ref-sheet/blob/main/chaos_daemons_skullmaster_list">Skullmaster roster</a>.</footer>
  </main>;
}
