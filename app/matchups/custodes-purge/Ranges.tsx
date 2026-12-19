import { useState } from "react";
export const diameters: Record<string, number> = {
  B: 100,
  L: 100,
  H: 60,
  P: 32,
  N: 40,
  S: 32,
  T: 40,
  A: 40,
  D: 40,
  X: 60,
  Y: 100,
  C: 150,
  W: 32,
  Q: 32,
  R: 32,
  G: 130,
  K: 100,
  J: 90,
};
const short: Record<string, number> = { C: 95, H: 35.5, J: 52 };
type Board = Record<string, number[][]>;
// Minimum surface distance for the axis-aligned ovals on this board.
// Maximize the separating gap over outward unit normals in the first quadrant.
export function gap(board: Board, a: string, b: string) {
  const r = (k: string) => diameters[k[0]] / 50.8;
  const s = (k: string) => (short[k[0]] ?? diameters[k[0]]) / 50.8;
  let best = Infinity;
  for (const [x, y] of board[a])
    for (const [u, v] of board[b]) {
      const dx = Math.abs(x - u),
        dy = Math.abs(y - v);
      if (r(a) === s(a) && r(b) === s(b)) {
        best = Math.min(best, Math.hypot(dx, dy) - r(a) - r(b));
        continue;
      }
      const estimate = (theta: number) => {
        const c = Math.cos(theta),
          h = Math.sin(theta);
        return (
          c * dx +
          h * dy -
          Math.hypot(c * r(a), h * s(a)) -
          Math.hypot(c * r(b), h * s(b))
        );
      };
      let low = 0,
        high = Math.PI / 2;
      for (let i = 0; i < 44; i++) {
        const third = (high - low) / 3;
        if (estimate(low + third) < estimate(high - third)) low += third;
        else high -= third;
      }
      best = Math.min(best, estimate((low + high) / 2));
    }
  return Math.max(0, best);
}
const advice: Record<string, string> = {
  B: "Wreathed stops distant guns, never charges. Recheck every firing angle after the enemy moves. Do not swap to hit rerolls until the return fire is acceptable.",
  L: "Keep the 6″ link after both models finish. The gun line only needs to close on the Lord to shoot the Lord. Keeping Be’lakor further back does not extend that protection.",
  H: "Behind the home ruin, outside the printed turn-one charge envelopes. Spread in coherency to deny a lone 40 mm Terminator. Check the tank’s sight line before leaving a base exposed.",
  P: "On the original deployment the upper Allarus and Achillus are outside maximum charge reach. The walking variant moves the dread closer. Against a dread directly opposite, set the leading edge more than 28″ off red if you want to deny even a perfect charge. That costs about 2″ of your first move. Once you tag the natural this can change. Keep Sloppity behind the front rank, with his 6″ test reaching the possible fight.",
  S: "Deploy along the lower edge. You are 25.87″ off red. The tank can shoot if it sees you and a dread opposite can charge after advancing. Hide or pull back 2.25″ if he stacks this side. A full Scout from the wrong angle can open flamer range. Wait for the Witchseekers to commit before crossing to their expansion.",
  N: "Exposed by design. You can lose this unit to shooting or a charge. Block the Scout endpoint, then withdraw if possible. Never count these bases as objective control.",
  G: "Check both dreads before committing. Wreathed cannot protect against nearby guns or a charge. On the walking plan, use the full 130 mm base to check both footprint edges.",
  K: "Check the return lane after the charge. Do not offer Skarbrand to a fresh Terminator unit unless the trade saves or flips a scoring checkpoint.",
  J: "Check all seven oval bases. Avoid staging into a multi-charge with Skarbrand. The instrument helps the charge, not the landing distance.",
};
const profiles: Record<string, number[]> = {
  T: [8, 24],
  A: [7, 24],
  D: [7, 24],
  X: [9, 18],
  Y: [10, 36],
  C: [10, 48],
  W: [7, 12],
  Q: [7, 24],
  R: [7, 24],
};
export default function Ranges({
  board,
  active,
  name,
  step,
}: {
  board: Board;
  active: string;
  name: (k: string) => string;
  step: number;
}) {
  const [wreathed, setWreathed] = useState(true);
  const [culverin, setCulverin] = useState(false);
  const [bolter, setBolter] = useState(false);
  const target = advice[active] ? active : "B";
  const line = Math.min(
    ...board[target].map(
      ([, y]) => y - 18 - (short[target] ?? diameters[target]) / 50.8,
    ),
  );
  const lineCharge = (m: number) =>
    line > m + 18
      ? "out"
      : line > m + 12
        ? "Advance " + Math.ceil(line - m - 12) + "″ and roll 12"
        : Math.max(3, Math.ceil(line - m)) + "+ after moving";

  const aura = gap(board, target, "B");
  const limit = wreathed && aura <= 6;
  const fmt = (d: number) => d.toFixed(2) + "″";
  return (
    <article style={{ gridColumn: "1 / -1" }}>
      <small>Threat check · {steps[step]}</small>
      <h3>
        {name(target)} ·{" "}
        {limit
          ? "protected by Wreathed"
          : wreathed
            ? "outside Wreathed"
            : "Wreathed off"}
      </h3>
      <p>
        {advice[target]}{" "}
        {target !== "B" && (
          <>
            Nearest edge to Be’lakor <b>{fmt(aura)}</b>.{" "}
          </>
        )}
        Choose a Daemon on the board to recalculate. The Charge overlay shows
        where an enemy base must finish moving to attempt a normal charge.
      </p>
      <div className="hp-tabs">
        <button aria-pressed={wreathed} onClick={() => setWreathed(!wreathed)}>
          Wreathed {wreathed ? "on" : "off"}
        </button>
        <button aria-pressed={culverin} onClick={() => setCulverin(!culverin)}>
          Telemon · {culverin ? "Culverin 48″" : "Spiculus 36″"}
        </button>
        <button aria-pressed={bolter} onClick={() => setBolter(!bolter)}>
          Achillus · {bolter ? "Bolter 24″" : "Dreadspear 18″"}
        </button>
      </div>
      {(step === 0 || step === 5) && (
        <p>
          <b>Worst case · directly opposite on the line</b> · {fmt(line)} to{" "}
          {name(target)}. Allarus {lineCharge(7)} · Trajann {lineCharge(8)} ·
          Achillus {lineCharge(9)} · Telemon {lineCharge(10)}.{" "}
          {limit && (
            <>
              Even a long gun needs to close{" "}
              <b>{fmt(Math.max(0, line - 18))}</b> to target this unit.{" "}
            </>
          )}
          These are minimum Advances with a maximum charge where a normal move
          cannot reach. Check the actual starting positions below.
        </p>
      )}
      <div className="hp-scroll">
        <table>
          <thead>
            <tr>
              {[
                "Threat",
                "Base gap",
                "Move to shoot",
                "Move to try a 12″ charge",
                "Normal charge",
                "Advance + charge",
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.keys(board)
              .filter((k) => profiles[k[0]])
              .map((k) => {
                const [baseMove, weapon] = profiles[k[0]];
                const move = k === "T1" || k === "T2" ? 7 : baseMove;
                const gun =
                  k === "Y" && culverin
                    ? 48
                    : k === "X" && bolter
                      ? 24
                      : weapon;
                const d = gap(board, target, k);
                const scout = k === "W" && (step === 0 || step === 5) ? 7 : 0;
                const shot = Math.max(0, d - Math.min(gun, limit ? 18 : gun));
                const charge = Math.ceil(d - move - scout - 1e-8);
                const extra = "WQR".includes(k[0]) ? 0 : 6;
                const range = (n: number) =>
                  n > 12 ? "Out" : Math.max(3, n) + "+";
                return (
                  <tr key={k}>
                    <td>{name(k)}</td>
                    <td>{fmt(d)}</td>
                    <td>
                      {shot ? fmt(shot) : "In range"}{" "}
                      {shot > move + scout + (k === "C" ? 0 : 6)
                        ? "· out"
                        : shot > move + scout
                          ? "· advance " + Math.ceil(shot - move - scout) + "″"
                          : ""}
                    </td>
                    <td>{d <= 12 ? "Already within 12″" : fmt(d - 12)}</td>
                    <td>{range(charge)}</td>
                    <td>{extra ? range(charge - extra) : "—"}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      <p>
        Distances are horizontal edge gaps on the drawn bases. Move to shoot is
        the minimum closing distance in open ground, including the 18″
        restriction if selected. Charge numbers are best cases after full
        movement, then after a 6″ Advance with permission to charge. A roll of
        3+ is the minimum shown for an unmodified charge. The first Witchseeker
        row assumes a full 7″ Scout before movement, even if your screen blocks
        that route.
      </p>
      <p>
        The 12″ column measures from the starting position before Scout.
        Attackers must also see the target to shoot. Advancing to fire requires
        Assault. Measure the Caladius from the closer hull or base at the table.
        The attached group uses Trajann’s faster move as a conservative bound.
        Ruins, other models, coherency and visibility can rule out a route.
        Reserve arrivals are a separate threat.
      </p>
    </article>
  );
}
const steps = [
  "Deployment",
  "First turn · screen",
  "First turn · press",
  "Second turn · stage",
  "Second turn · attack",
  "Walking plan · deployment",
  "Walking plan · turn one",
  "Reserve plan · fallback",
];
