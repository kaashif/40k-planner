const dominance = [
  "Battlefield Dominance",
  "In rounds 1 and 2, leading on objectives at turn end earns 2. From round 2 each held objective is worth 3. Keeping home adds 2 per other objective. For example, home and two others give 13 before any hold-more bonus.",
];
const asset = [
  "Inescapable Dominion",
  "Three held at turn end give 4. From round 2, two held give 5 and holding more than the opponent adds 4. Stealing enemy home at battle end is worth 5. A pickup can therefore change more than one scoring check.",
];
const recon = [
  "Purge and Secure",
  "A qualifying kill on your turn scores 3 once. Either the killer must be on an objective or the victim must have started the turn on one. From round 2, each non-home objective gives 4 and taking any new non-home objective by turn end adds 3.",
];
const missions: Record<string, string[]> = {
  parker: dominance,
  healy: dominance,
  mills: dominance,
  war: asset,
  austin: asset,
  griffin: asset,
  dillon: recon,
  kody: recon,
  merryfield: [
    "Immovable Object",
    "Finish the turn holding at least one centre for 3. From round 2, each non-home objective scores 5. The other side plays Unstoppable Force. It gets 3 for any kill on its turn, then from round 2 gets 4 per non-home objective and 3 for gaining at least one new non-home objective. A centre at battle end gives it 5.",
  ],
  byron: [
    "Death Trap",
    "Each newly trapped area scores 2, plus 3 if it is an objective. A kill against a unit that started the turn within trapped terrain can give another 3 once that turn. From round 2 holding a non-home objective gives 4. Killing alone cannot explain the first-turn total.",
  ],
};
export function Mission({ slug }: { slug: string }) {
  const [name, explain] = missions[slug];
  return (
    <details className="fr-rule">
      <summary>How the Daemons score · {name}</summary>
      <p>{explain}</p>
      <p>
        December 2026 reference. Unless a different time is given, check control
        at the end of the player’s Command phase, switching to turn end in round
        5. Primary scoring is capped at 15 per round and 45 overall.
        End-of-battle awards are outside the round cap. Broadcast totals can
        include secondaries and painting points.{" "}
        <a href="https://wahapedia.ru/wh40k11ed/the-rules/warhammer-event-companion/">
          Mission cards ↗
        </a>
      </p>
    </details>
  );
}
