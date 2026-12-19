import { useState } from "react";
import { closest, lineGap, odds, units } from "./board";

export const tips: Record<string, string> = {
  G: "Put the 130 mm base just left of home. Keep the lane up the left edge free. Check Goremongers before committing. They can start much closer than the blue line.",
  B: "Hold behind home, within 6″ of both other monsters. Wreathed limits shooting to 18″. Fly over the home ruin when the counterattack is worth it.",
  T: "Keep the long axis parallel to your edge. This spot leaves almost an inch beyond even the 29″ Rhino package. Preserve the lane for a turn-two Khorne drop.",
  P: "Two ranks behind the expansion. Keep your front edge more than 26″ from Angron. If their Rhino goes right, move away from its lane. Advance with the Bilepiper’s reroll to reach the expansion.",
  S: "Single rank at the back edge, outside a full Scout charge. Fly onto the expansion if the infantry roll low. Watch for a Rhino on this flank.",
  H: "Stay on the rear lip of the home footprint. You are outside the 28″ Eightbound threat, but check the Rhino and infiltrators separately.",
  N: "Deny the right Scout with three bases 3.4″ apart. Place before Goremongers if possible. If they already block this position, do not force it. Losing this screen can give away 3 VP.",
  E1: "Even a full Scout leaves the monsters beyond direct charge range here. He can still take ground without charging.",
  E2: "Check every Scout endpoint against the Nurglings. Even a sideways move must finish more than 8″ away. If the screen is missing, use the full 28″ threat.",
  M: "Infiltrators are the exception. Measure 21″ from their actual bases. If they appear near your left corner, shift away or put a screen between them and the monsters.",
};

export function Envelope({ reach }: { reach: number }) {
  const x = 30 - Math.sqrt(reach ** 2 - (reach - 6) ** 2);
  const edge = `M0 ${8 + reach}H${x} A${reach} ${reach} 0 0 0 30 ${14 + reach} H60`;
  return (
    <g pointerEvents="none">
      <path d={edge + "V44H0Z"} fill="#00f7b6" opacity=".27" />
      <path d={edge} stroke="#092528" strokeWidth=".32" fill="none" />
      <path
        d={edge}
        stroke="#90ffdd"
        strokeWidth=".17"
        strokeDasharray=".6 .25"
        fill="none"
      />
    </g>
  );
}

const threats: [string, number, boolean?][] = [
  ["Angron", 14],
  ["Eightbound · full Scout", 16],
  ["Exalted Eightbound or Slaughterbound", 10],
  ["Khorne Berzerkers from Rhino", 11, true],
  ["Goremongers · shown", 9],
];
const pct = (p: number) =>
  p === 0 ? "0%" : p === 1 ? "100%" : (p * 100).toFixed(1) + "%";
export function Pressure({
  id,
  select,
}: {
  id: string;
  select: (s: string) => void;
}) {
  const [bless, toggle] = useState(true),
    [rr, reroll] = useState(false);
  const bonus = Number(bless);
  const target = "GBTPSHN".includes(id) && id.length === 1 ? id : "G";
  return (
    <article className="weRisk">
      <small>TURN ONE　 /　 OPEN GROUND</small>
      <h2>How exposed is {units.find((u) => u.id === target)?.name}?</h2>
      <div className="weTools">
        {Array.from("GBTPSHN").map((k) => (
          <button key={units.find(u => u.id === k)?.name} aria-pressed={k === target} onClick={() => select(k)}>
            {units.find(u => u.id === k)?.name}
          </button>
        ))}
      </div>
      <div className="weTools">
        <button aria-pressed={bless} onClick={() => toggle(!bless)}>
          Bloodlust +1
        </button>
        <button aria-pressed={rr} onClick={() => reroll(!rr)}>
          Charge re-roll
        </button>
      </div>
      <p>
        Each attacker gets its best starting point anywhere on the blue line.
        Compare your original deployment with the deeper one. Goremongers use
        their marked position in both.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Threat</th>
              <th>Max</th>
              <th>Original</th>
              <th>Deep</th>
            </tr>
          </thead>
          <tbody>
            {threats.map(([label, m, adv]) => (
              <tr key={label}>
                <td>{label}</td>
                <td>{m + 12 + (adv ? 6 : 0)}″</td>
                {[0, 4].map((i) => {
                  const d =
                    m === 9 ? closest("M", target, 4, i) : lineGap(target, i);
                  const p = odds(d, m, bonus, rr, adv);
                  return (
                    <td key={i}>
                      <b style={{ color: p ? "#ffcc81" : "#8de8cd" }}>
                        {pct(p)}
                      </b>{" "}
                      · {d.toFixed(2)}″
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Percentages are ceilings for a single direct charge at the listed gap,
        before terrain, screens and landing space. The oval estimate uses the
        longer diameter. These threats cannot all start in the same spot. No
        charge bonus extends the 12″ target limit.
      </p>
      <details>
        <summary>How the roll is calculated</summary>Subtract movement from the
        edge gap. Above 12″ the chance is zero. Otherwise enumerate 36 rolls of
        2D6 with the selected bonus. A Command Re-roll repeats both dice once
        for that charge. The Glaive gives no charge re-roll. For Khârn, assume a
        3″ tactical disembark before the Rhino moves, M8″ and 1 CP Apoplectic
        Frenzy. Average six Advance results without an Advance re-roll. A rapid
        disembark after moving cannot charge. Full Scout assumes no screen. No
        shooting, pile-ins, consolidations or later turns are included.
      </details>
    </article>
  );
}
