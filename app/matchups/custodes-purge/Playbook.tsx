import { Snapshot } from "../../film/Film";
import { games } from "../../film/games";
import "../../film/film.css";

const examples: [string, number, string, string][] = [
  [
    "merryfield",
    22255,
    "Count before committing",
    "At 6:10:30 Merryfield counts three objectives. The Terminators landed between his Plaguebearers and Skarbrand. Check what you already hold before deciding whether that drop actually demands a charge.",
  ],
  [
    "merryfield",
    23110,
    "Give the shooting phase its own job",
    "The Flamers remove a Lieutenant and a Lord shoots the Impulsor. Your Lord can instead remove a Sister screen or finish wounded Allarus. Keep the intended charge target in place if removing its front models would lengthen the charge.",
  ],
  [
    "merryfield",
    23400,
    "One failed charge must be survivable",
    "Rotigus misses, the Prince goes in and Skarbrand reaches the Lancer on the other side. The Lancer dies, but so does the Prince. Against the Caladius, only chase that line if you can still control centre without Skarbrand.",
  ],
  [
    "parker",
    29626,
    "Check the return charge first",
    "After Parker clears Witchseekers, Venatari replace them and the Allarus have a charge on Skarbrand. Your opponent has no Venatari. A dread can occupy the footprint while Terminators threaten the trade.",
  ],
  [
    "parker",
    30000,
    "Avoid giving them the first swing",
    "The Custodes reroll a failed charge and kill Skarbrand before he swings. Do not end your second turn beside fresh Allarus just because their first roll needs a six. Keep the countercharge outside 12″ after movement, or block its path.",
  ],
  [
    "healy",
    22222,
    "Keep one scoring unit free",
    "Healy sends Hounds to the far edge for Engage and brings Sloppity’s group in below home. You only have one Hound pack. Use Screamers for that far-side task if the Hounds are still the only screen behind you.",
  ],
  [
    "healy",
    23650,
    "Make Sloppity matter on the contested side",
    "The led Plaguebearers make a long charge into Grimaldus. The players check Sloppity’s ability during the fight. In your game, check at the start of the Fight phase. Each eligible enemy unit within 6″ of him tests separately. Dreadnoughts are excluded.",
  ],
  [
    "healy",
    18470,
    "Earlier example · seven cavalry bases need space",
    "This is turn one after a pickup, useful for your turn-two landing. Healy lands Skarbrand first, then the Crushers. Check the whole formation, enemy Overwatch and a clear route around walls before spending CP.",
  ],
  [
    "healy",
    19730,
    "Earlier example · price the trade",
    "Overwatch removes two Crusher bases. Skarbrand kills the Executioner, but the cavalry is reduced to one apparent survivor. Use the Crushers for a second charge only when it buys control or screens your monsters.",
  ],
  [
    "parker",
    31926,
    "Next round · protect the return lane",
    "Both Allarus units come back around Parker’s home. One charge fails and one succeeds. Before ending your turn, look for a single 40 mm landing hole as well as space for three.",
  ],
];
export function Playbook() {
  const offline = process.env.NEXT_PUBLIC_BASE_PATH === ".";
  return (
    <section id="go-turn">
      <small>Take and Hold against Purge · the decision on turn two</small>
      <h2>Hold two footprints. Break one attack.</h2>
      <p className="hp-lead">
        Aim to leave turn two with your natural and a centre, a protected home
        screen and one fewer Custodes unit able to contest next turn. A dead
        tank is a bonus. An intact Telemon away from your scoring lane can wait.
      </p>
      <div className="hp-grid">
        <article>
          <h3>Count the points first</h3>
          <p>
            If you start your second Command phase on the natural alone, that is
            5 VP at its end. Take a centre later for 3 more. That is <b>8 VP</b>{" "}
            this turn. Starting with both and keeping a centre gives{" "}
            <b>13 VP</b>. Newly captured ground only pays the 5 at your next
            check.
          </p>
          <p>
            Before a sticky Plaguebearer unit leaves, check control at the end
            of your Command phase. On his turn, losing one of your units pays
            him 3 once. Giving him a new objective as well can pay another 3.
            Avoid that double loss.
          </p>
        </article>
        <article>
          <h3>Keep 910 points in Deep Strike</h3>
          <p>
            Start Be’lakor and the Lord on the board with Hounds, Screamers, led
            Plaguebearers and Nurglings. Reserve the GUO, Skarbrand and six
            Crushers with the Skullmaster. The GUO lands on the near centre
            first if it fits. Even a failed charge should leave it doing useful
            work.
          </p>
          <p>
            If two dreads can flood centre and deny the 130 mm landing before
            turn two, start the GUO behind the central ruin instead. Walk it up
            with Be’lakor and reserve 625 points. If going second, Rapid Ingress
            at the end of his second Movement phase can give Skarbrand a normal
            move on your turn. Only do this if the position survives his
            shooting and charges.
          </p>
        </article>
        <article>
          <h3>Build the attack around one target</h3>
          <p>
            Choose the threat to your next primary. Prioritise exposed Allarus,
            an Achillus that committed or a Caladius within reach. Use Nurgle’s
            Rot within 12″, then clear screening Sisters with the Lord where
            their psychic defence permits. Ask where his 2 CP Vigil Unending
            will go. It protects a Terminator unit against one attacking
            activation.
          </p>
          <p>
            Skarbrand strikes. A failed save normally kills a fresh 6W Allarus.
            With −1 Damage it leaves one wound. The three-model wipe estimate
            falls from 65.6% to 5.2% before other modifiers. Plan a follow-up,
            change target or hold. Avoid a blind Precision gamble into Trajann.
          </p>
        </article>
        <article>
          <h3>Spend CP where the charge matters</h3>
          <p>
            Take the natural 6″ drop only if every base fits wholly inside
            qualifying Shadow or the matching Greater Daemon zone. Otherwise 1
            CP Denizens gives one unit a drop beyond 6″. Keep 1 CP to reroll.
            The 6″ boundary itself is illegal.
          </p>
          <table>
            <thead>
              <tr>
                <th>Just beyond</th>
                <th>Skarbrand</th>
                <th>Crushers with instrument</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>6″</td>
                <td>7+ · 58% / 83%</td>
                <td>6+ · 72% / 92%</td>
              </tr>
              <tr>
                <td>8″</td>
                <td>9+ · 28% / 48%</td>
                <td>8+ · 42% / 66%</td>
              </tr>
            </tbody>
          </table>
          <p>
            First roll / full reroll, clear route. A 7+ and 8+ both landing
            without rerolls is only 24%. If both are essential, stage the second
            threat. Use the T2 attack map for a measured alternative.
          </p>
        </article>
      </div>
      <h2>From the broadcast to your table</h2>
      <p>
        Choose a labelled frame to open the full sequence. Merryfield plays your
        exact mission pairing. Parker and Healy play Take and Hold mirrors, so
        their scoring incentives differ. Arrows illustrate the play. A question
        mark indicates uncertainty.
      </p>
      <div className="fr fr-examples">
        <div className="fr-gallery">
          {examples.map(([slug, time, title, note]) => {
            const g = games[slug],
              i = g.frames.findIndex((f) => f.time === time);
            return (
              <article key={slug + time}>
                <a
                  href={
                    (offline
                      ? "Watch.html?game=" + slug
                      : (process.env.NEXT_PUBLIC_BASE_PATH ?? "") +
                        "/film/" +
                        slug +
                        "/") +
                    "#" +
                    time
                  }
                  style={{ display: "block", position: "relative" }}
                >
                  <Snapshot slug={slug} index={i} mode="Labels" compact />
                  <div style={{ padding: "12px" }}>
                    <small>
                      {g.title.split(" vs ")[0]} · {g.frames[i].phase} ·{" "}
                      {new Date(time * 1000).toISOString().slice(11, 19)} ↗
                    </small>
                    <h3>{title}</h3>
                    <p>{note}</p>
                  </div>
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
