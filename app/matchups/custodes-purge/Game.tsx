"use client";
import { useState } from "react";
import Link from "next/link";
import positions from "./positions.json";
import { roster, core, mission, gdm, gw, warp, golden } from "./roster";
const labels: Record<string, string> = {
  B: "Be’lakor",
  L: "Lord of Change",
  H: "Flesh Hounds",
  P: "Plaguebearers + Bilepiper",
  N: "Nurglings",
  S: "Screamers",
  G: "Great Unclean One",
  K: "Skarbrand",
  J: "Bloodcrushers + Skullmaster",
  T: "Trajann + 2 Allarus",
  A: "Allarus · upper lane",
  D: "Allarus · lower lane",
  X: "Achillus",
  Y: "Telemon",
  C: "Caladius",
  W: "Witchseekers",
  Q: "Prosecutors · home",
  R: "Prosecutors · screen",
};
const dims: Record<string, number> = {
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
const steps = [
  [
    "Deployment",
    "Protect both launch lanes",
    "Keep the Hounds on home and aim the led Plaguebearers at the upper expansion. The Caladius has a long shot into your support units. Keep them out of sight.",
    "Start Be’lakor and the Lord 3.06″ apart edge to edge. Choose Wreathed if the guns can see them. Both front edges are 27.03″ from the enemy line, so a 10″ move straight at them can beat the screen.",
    "The Nurglings sit 8.46″ off red. A Witchseeker directly opposite has less than half an inch of forward Scout movement. Slide the screen to match the real deployment.",
  ],
  [
    "Turn one",
    "Take the near triangle if safe",
    "Only push Be’lakor here after checking the dreadnoughts. This example uses a 9.93″ move taking to the skies. If you go first into a full countercharge, concede the 3 VP and stay back.",
    "Move the Plaguebearers onto your natural. Make it sticky at the end of your next Command phase. Keep Sloppity near the contested edge for his 6″ test.",
    "Stage Screamers on the lower flank. The opposing expansion is too far for a 14″ Normal move from deployment. Avoid gifting Purge a cheap kill.",
  ],
  [
    "Turn two",
    "Land in two waves",
    "The GUO lands 8.45″ from the lower Allarus in this example. Put Nurgle’s Rot on a reachable enemy at the end of your Movement phase. Keep Be’lakor on the near centre.",
    "Use the top lane for Skarbrand and the led Crushers. Their nearest gaps to the illustrated enemy are 12.60″ and 8.87″. These are staging drops. Skarbrand cannot charge from that spot.",
    "If going second, consider 1 CP Rapid Ingress at the end of their second Movement phase behind cover instead. Defer a blocked unit to round three. Recheck all distances after their moves.",
  ],
];
const clips = [
  [
    "02 DEC 2026",
    "Art of War · Imperial Knights",
    "Same four monsters, both enhancements, Hounds and Plaguebearers. Different mission pairing. Members only, based on the published chapters.",
    "GCvjuyOvmQs",
    "13:07",
    "28:18",
  ],
  [
    "08 NOV 2026",
    "Byron Sidhu · Space Marines",
    "Be’lakor, Skarbrand and two Lords of Change. Compare the two shooting lanes. Disruption at Kent Teams.",
    "VAZ8XY1BJ1k",
    "4:55:10",
    "5:11:40",
  ],
  [
    "11 SEP 2026",
    "Brendan Healy · Black Templars",
    "Closest support package. Watch the refused flank, then the joint pickup of Skarbrand and six Bloodcrushers.",
    "2H1br6PBSIk",
    "4:52:20",
    "4:58:30",
  ],
  [
    "05 SEP 2026",
    "Dave Parker · Custodes",
    "Nailhammer XII, 76–70. Watch the late Be’lakor play against a lone Sister. Your mission rewards non-home objectives, not a special home bonus.",
    "6RpQQeGGKoQ",
    "7:30:00",
    "9:55:30",
    "10:05:20",
  ],
  [
    "16 JUL 2026",
    "Counter Offensive · Custodes",
    "Older rules. Watch the Terminator charge and the players’ review of screening and ingress.",
    "b9ZfIN7i8_0",
    "2:12:30",
    "3:09:10",
  ],
];
function Board() {
  const [split, selectSplit] = useState("");
  const singles = split === "T" ? ["T", "1", "2"] : ["1", "2", "3"];
  const [step, move] = useState(0),
    [mode, layer] = useState("Scout"),
    [flip, rotate] = useState(false),
    [selected, pick] = useState("B");
  const [points, set] = useState<number[][]>([]);
  const here = { ...positions[step] } as Record<string, number[][]>;
  if (split) {
    const squad = here[split];
    delete here[split];
    squad.forEach((pt, i) => {
      here[split + i] = [pt];
    });
  }
  const name = (k: string) =>
    k.length === 1
      ? labels[k]
      : k === "T0"
        ? "Trajann alone"
        : "Solo Allarus · " + k[0] + singles[+k[1]];
  const active = here[selected] ? selected : "B";
  const coords = here[active];
  const list = Object.entries(here);
  const path = (x: number, y: number) => (flip ? [y, 44 - x] : [60 - y, x]);
  const d =
    points.length === 2
      ? Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1])
      : 0;
  return (
    <section id="board" className="hp-main">
      <div className="hp-board">
        <div className="hp-controls">
          {["Scout", "Wreathed", "Screen", "Ruler", "Clear"].map((v) => (
            <button
              key={v}
              aria-pressed={mode === v}
              onClick={() => {
                layer(v);
                set([]);
              }}
            >
              {v}
            </button>
          ))}
          <button
            onClick={() => {
              rotate(!flip);
              set([]);
            }}
          >
            ↻ Rotate
          </button>
        </div>
        <svg
          viewBox="0 0 60 44"
          style={{ cursor: mode === "Ruler" ? "crosshair" : "default" }}
          aria-label="Hammer and Anvil measured deployment plan"
          onClick={(e) => {
            if (mode !== "Ruler") return;
            const box = e.currentTarget.getBoundingClientRect();
            const v = [
              (60 * (e.clientX - box.left)) / box.width,
              (44 * (e.clientY - box.top)) / box.height,
            ];
            set(points.length === 1 ? [...points, v] : [v]);
          }}
        >
          <g
            transform={
              flip
                ? "translate(0 44) rotate(-90)"
                : "translate(60 0) rotate(90)"
            }
          >
            <image
              href={
                (process.env.NEXT_PUBLIC_BASE_PATH ?? "") +
                "/matchups/hammer-anvil.png"
              }
              x={(-269 * 44) / 1115}
              y={(-757 * 60) / 1520}
              width={(1653 * 44) / 1115}
              height={(2833 * 60) / 1520}
              preserveAspectRatio="none"
            />
          </g>
          {list.flatMap(([key, pts]) =>
            pts.map(([x, y], j) => {
              const [a, b] = path(x, y),
                pad =
                  mode === "Scout" && key === "N"
                    ? 8
                    : mode === "Wreathed" && "BL".includes(key)
                      ? 18
                      : mode === "Screen" && "BLHPNSGKJ".includes(key)
                        ? 8
                        : 0;
              if (!pad) return null;
              const r = dims[key] / 50.8;
              if (key === "H" || key === "J") {
                // An oval's offset follows its outward normals, not an enlarged ellipse.
                const rx = (key === "H" ? 35.5 : 52) / 50.8;
                const outline = Array.from({ length: 360 }, (_, i) => {
                  const t = (i * Math.PI) / 180,
                    c = Math.cos(t),
                    s = Math.sin(t),
                    n = Math.hypot(c / rx, s / r);
                  return [
                    a + rx * c + (pad * c) / rx / n,
                    b + r * s + (pad * s) / r / n,
                  ].join(",");
                }).join(" ");
                return (
                  <polygon
                    key={key + j}
                    points={outline}
                    stroke="#058978"
                    strokeWidth=".13"
                    strokeDasharray=".42 .19"
                    fill="none"
                  />
                );
              }
              return (
                <ellipse
                  key={key + j}
                  cx={a}
                  cy={b}
                  rx={pad + r}
                  ry={pad + r}
                  fill={mode === "Screen" ? "none" : "#00baac10"}
                  stroke={
                    key === "L"
                      ? "#ab56db"
                      : mode === "Scout"
                        ? "#c43b29"
                        : "#058978"
                  }
                  strokeWidth=".13"
                  strokeDasharray=".42 .19"
                />
              );
            }),
          )}
          {list.flatMap(([key, pts]) =>
            pts.map(([x, y], j) => {
              const [a, b] = path(x, y),
                enemy = "TADXYCWQR".includes(key[0]),
                r = dims[key[0]] / 50.8;
              const code =
                key.length > 1
                  ? singles[+key[1]]
                  : key === "T" && j > 0
                    ? "2"
                    : key === "P" && j === 10
                      ? "F"
                      : key === "J" && j === 6
                        ? "M"
                        : key;
              return (
                <g
                  key={key + j}
                  onClick={() => {
                    if (mode !== "Ruler") pick(key);
                  }}
                  style={{ cursor: mode === "Ruler" ? "crosshair" : "pointer" }}
                >
                  <title>
                    {name(key) + " · " + (60 - y).toFixed(2) + ", " + x}
                  </title>
                  <ellipse
                    cx={a}
                    cy={b}
                    rx={
                      (key === "H"
                        ? 35.5
                        : key === "C"
                          ? 95
                          : key === "J"
                            ? 52
                            : dims[key[0]]) / 50.8
                    }
                    ry={r}
                    fill={
                      key === active ? "#fff" : enemy ? "#ffb66c" : "#73edce"
                    }
                    stroke="#142637"
                    strokeWidth=".12"
                  />
                  <text
                    x={a}
                    y={b + 0.026}
                    fill="#102431"
                    fontSize={Math.min(1.45, r * 1.06)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontWeight="bold"
                  >
                    {code}
                  </text>
                </g>
              );
            }),
          )}
          {points.length === 2 && (
            <line
              x1={points[0][0]}
              y1={points[0][1]}
              x2={points[1][0]}
              y2={points[1][1]}
              stroke="#ff2c72"
              strokeWidth=".2"
            />
          )}
          {points.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r=".34"
              fill="#ff2c72"
              stroke="white"
              strokeWidth=".1"
            />
          ))}
        </svg>
        <div className="hp-caption">
          {mode === "Ruler"
            ? points.length === 2
              ? "Distance  " + d.toFixed(2) + "″ · Tap to start again"
              : points.length
                ? "Tap the end point"
                : "Tap any two points to measure in inches"
            : mode === "Scout"
              ? "8″ from Nurgling bases · Scouts must finish outside"
              : mode === "Screen"
                ? "8″ Deep Strike exclusion per friendly base · Check the full enemy base"
                : mode === "Wreathed"
                  ? "18″ from Be’lakor and the Lord · Check the 6″ link after moving"
                  : "44 × 60 inches · Select a base to identify it"}
        </div>
        <div className="hp-legend">
          {list.map(([k]) => (
            <button key={k} aria-pressed={active === k} onClick={() => pick(k)}>
              <b
                style={{
                  color: "TADXYCWQR".includes(k[0])
                    ? "var(--sand)"
                    : "var(--mint)",
                }}
              >
                {k.length === 1 ? k : singles[+k[1]]}
              </b>{" "}
              {name(k)}
            </button>
          ))}
        </div>
      </div>
      <aside>
        <div className="hp-tabs">
          {steps.map(([s], i) => (
            <button
              key={s}
              aria-pressed={step === i}
              onClick={() => {
                move(i);
                set([]);
                layer(["Scout", "Wreathed", "Screen"][i]);
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="hp-intel">
          <small>
            0{step + 1} / 03 &nbsp; · &nbsp;{" "}
            {step === 0 ? "24 Daemons on board" : "Example position"}
          </small>
          <h2>{steps[step][1]}</h2>
          {steps[step].slice(2).map((s, i) => (
            <p key={i}>
              <b>{i + 1}</b>
              {s}
            </p>
          ))}
        </div>
        <div className="hp-select">
          <label>
            Unleash the Lions · 1 CP
            <select
              value={split}
              onChange={(e) => {
                selectSplit(e.target.value);
                pick(e.target.value ? e.target.value + "0" : "B");
              }}
            >
              <option value="">Keep squads together</option>
              <option value="A">Split upper three</option>
              <option value="D">Split lower three</option>
              <option value="T">Split Trajann and pair</option>
            </select>
          </label>
          {split && (
            <p>
              His Command phase, before moving.{" "}
              {split === "T"
                ? "Trajann stays in the original unit alone. Target him directly. He loses access to Vigil Unending."
                : "Three separate 40 mm bases can now move independently. Only the actual vexilla bearer keeps its OC bonus."}
            </p>
          )}
          <label>
            Inspect a unit
            <select value={active} onChange={(e) => pick(e.target.value)}>
              {list.map(([k]) => (
                <option key={k} value={k}>
                  {name(k)}
                </option>
              ))}
            </select>
          </label>
          <p>
            Base centres from the unrotated board’s left and top edges, in
            inches
          </p>
          <strong>
            {coords
              .map(([x, y]) => [60 - y, x].map((n) => +n.toFixed(2)).join(", "))
              .join("   /   ")}
          </strong>
        </div>
      </aside>
    </section>
  );
}
function Combat() {
  const [kap, setK] = useState(false),
    [bel, setB] = useState(false),
    [vigil, setV] = useState(true),
    [save, setS] = useState(false);
  const [gap, change] = useState(9);
  const h = ((kap ? 4 : 5) / 6) * (bel ? 7 / 6 : 1);
  function bin(n: number, k: number, p: number) {
    let a = p ** k * (1 - p) ** (n - k);
    for (let i = 1; i <= k; i++) a *= (n - i + 1) / i;
    return a;
  }
  let kills = 0,
    wipe = 0,
    tj = 0;
  const shots = (p: number) =>
    Array.from({ length: 10 }, (_, i) => bin(9, i, p));
  shots((h * 5) / 12).forEach((p, i) => {
    const dead = Math.min(3, Math.floor(i / (vigil ? 2 : 1)));
    kills += p * dead;
    if (dead === 3) wipe += p;
  });
  shots((h * 5) / 6 / (save ? 3 : 2)).forEach((p, i) => {
    const wounds = i * (vigil ? 5 : 6);
    for (let j = 10; j <= wounds; j++) tj += p * bin(wounds, j, 2 / 3);
  });
  let fails = 0;
  for (let i = 1; i <= 6; i++)
    for (let j = 1; j <= 6; j++) if (i + j + 2 < gap) fails++;
  const pc = (v: number) => (100 * v).toFixed(1) + "%";
  return (
    <section className="hp-grid" id="fights">
      <article>
        <small>Custodes · Lions + Dread Host</small>
        <h2>Can they make the charge?</h2>
        <p>
          At the end of your Fight phase they can lift unengaged Terminators.
          After ingress, Fury of the Emperor adds 2 to the charge for 1 CP.
          Dread Host rerolls the charge.
        </p>
        <label>
          Minimum whole inches to reach the target <strong>{gap}″</strong>
          <input
            aria-label="Required charge"
            type="range"
            min="9"
            max="12"
            value={gap}
            onChange={(e) => change(+e.target.value)}
          />
        </label>
        <div className="hp-values">
          <span>
            <b>{gap - 2}+</b>Roll needed
          </span>
          <span>
            <b>{pc(1 - fails / 36)}</b>First roll
          </span>
          <span>
            <b>{pc(1 - (fails / 36) ** 2)}</b>With reroll
          </span>
        </div>
        <p>
          Deep Strike must be more than 8″ away. Screen the landing area around
          home and your natural. Even a 12″ charge is possible. Fury boosts one
          unit. A Rapid Ingress on your turn does not qualify on theirs.
        </p>
      </article>
      <article>
        <small>Daemons · Skarbrand’s nine strikes</small>
        <h2>Bodyguards or Trajann?</h2>
        <div className="hp-checks">
          {[
            [vigil, setV, "Vigil Unending · 2 CP · −1 D"],
            [kap, setK, "Kaptaris · −1 hit"],
            [bel, setB, "Shadow Lord · RR1"],
            [save, setS, "Trajann · 3++"],
          ].map(([v, fn, label]) => (
            <label key={String(label)}>
              <input
                type="checkbox"
                checked={Boolean(v)}
                onChange={() => {
                  if (typeof fn === "function") fn(!v);
                }}
              />
              {String(label)}
            </label>
          ))}
        </div>
        <div className="hp-values">
          <span>
            <b>{kills.toFixed(2)}</b>Allarus slain
          </span>
          <span>
            <b>{pc(wipe)}</b>Kill all three
          </span>
          <span>
            <b>{pc(tj)}</b>Precision kill
          </span>
        </div>
        <p>
          {vigil
            ? "A 5-damage strike leaves a fresh Allarus on 1W. Try to draw their 2 CP defence with another unit first."
            : "Each failed save removes a full Allarus. Strike into the unit to remove OC."}{" "}
          Epic Challenge costs 1 CP after selecting Skarbrand. Trajann must be
          visible if attached.
        </p>
        <p>
          Vigil only protects a Terminator unit against one enemy activation.
          Separate targets here are three fresh 6W bodyguards or 10W Trajann
          with 5+++. S16 wounds on 2+. No save reroll, prior damage or other
          modifiers.
        </p>
      </article>
    </section>
  );
}
function Profiles({ ann }: { ann: boolean }) {
  const [side, choose] = useState("custodes");
  const [term, search] = useState("");
  const all = roster(ann);
  const shown = all.filter(
    (u) =>
      u.side === side &&
      [u.name, u.selection, u.note, ...u.weapons.flat()]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
  );
  return (
    <section id="profiles">
      <small>03 / Unit reference</small>
      <h2>Datasheets and weapons</h2>
      <div className="hp-tabs">
        <button
          aria-pressed={side === "custodes"}
          onClick={() => {
            choose("custodes");
            search("");
          }}
        >
          Custodes · 10 units
        </button>
        <button
          aria-pressed={side === "daemons"}
          onClick={() => {
            choose("daemons");
            search("");
          }}
        >
          Daemons · 11 units
        </button>
        <input
          type="search"
          aria-label="Find a profile or weapon"
          placeholder="Find a unit or weapon"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <p>
        Printed profiles before modifiers. Open any row for weapons, wargear and
        reminders. Attacks are per weapon. Alternatives are listed together.
      </p>
      {side === "custodes" ? (
        <p>
          Aegis gives Custodes 5+++ against mortals. Sisters use Daughters of
          the Abyss instead. With Moritoi, full-strength dreads gain 2 OC.
          Wounded dreads reroll hit rolls of 1, adding wound rolls of 1 below
          half strength.
        </p>
      ) : (
        <p>
          All units have Deep Strike. The four big monsters have Deadly Demise
          D6. At 1–7W Be’lakor, the GUO and Lord take −1 to hit. Psychic weapons
          can ignore it. Skarbrand gains attacks instead.
        </p>
      )}
      {shown.map((u) => (
        <details
          key={u.id}
          open={term !== "" || u.key === (side === "custodes" ? "A" : "B")}
        >
          <summary>
            <span>
              <b>{u.name}</b>
              <em>{u.selection}</em>
            </span>
            <div className="hp-stats">
              {[...u.stats, u.points].map((v, i) => (
                <span key={i}>
                  <em>{["M", "T", "Sv", "W", "Ld", "OC", "Inv", "Pts"][i]}</em>
                  {v}
                </span>
              ))}
            </div>
          </summary>
          <div className="hp-inside">
            <p>{u.note}</p>
            <div className="hp-scroll">
              <table>
                <thead>
                  <tr>
                    {["Weapon", "Range", "A", "Hit", "S", "AP", "D"].map(
                      (t) => (
                        <th key={t}>{t}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {u.weapons.map(([weapon, keys, ...stats], i) => (
                    <tr key={i}>
                      <td>
                        {weapon}
                        <em>{keys}</em>
                      </td>
                      {stats.slice(0, 6).map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <a href={u.source}>Wahapedia ↗</a> · {u.base} base
          </div>
        </details>
      ))}
      {!shown.length && (
        <p>No matching profiles. Try another army or clear the search.</p>
      )}
    </section>
  );
}
function Scoring() {
  const [round, turn] = useState(2),
    [mine, hold] = useState(2),
    [his, deny] = useState(1);
  const [center, take] = useState(true),
    [kill, lost] = useState(true),
    [flip, flipIt] = useState(false);
  const ours = +center * 3 + (round === 1 ? 0 : 5 * mine),
    theirs = 3 * Number(kill) + (round === 1 ? 0 : 4 * his + 3 * Number(flip));
  return (
    <section id="score">
      <small>02 / Primary calculator</small>
      <h2>Score the round</h2>
      <div className="hp-tabs">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} aria-pressed={round === i} onClick={() => turn(i)}>
            R{i}
          </button>
        ))}
      </div>
      <p>
        {round === 1
          ? "Only turn-end triggers score this round."
          : round === 5
            ? "Count objectives at the end of each player’s own turn."
            : "Count objectives at the end of each player’s own Command phase."}{" "}
        Exclude the scoring player’s home. Counts are independent snapshots.
      </p>
      <div className="hp-grid">
        {[true, false].map((me) => (
          <article key={String(me)}>
            <small>
              {me
                ? "Daemons · Immovable Object"
                : "Custodes · Unstoppable Force"}
            </small>
            <h2>{Math.min(15, me ? ours : theirs)} VP</h2>
            <label>
              Non-home objectives held <strong>{me ? mine : his}</strong>
              <input
                type="range"
                min="0"
                max="5"
                disabled={round === 1}
                value={me ? mine : his}
                onChange={(e) => (me ? hold : deny)(+e.target.value)}
              />
            </label>
            <p>
              {me
                ? "5 VP each from round two. Both centre triangles together still grant only one 3 VP bonus."
                : "4 VP each from round two. Killing multiple units still gives only one kill bonus."}
            </p>
            <label>
              <input
                type="checkbox"
                checked={me ? center : kill}
                onChange={() => (me ? take(!center) : lost(!kill))}
              />
              {me
                ? "Hold a centre at the end of your turn (+3)"
                : "Destroyed a unit during their turn (+3)"}
            </label>
            {!me && round > 1 && (
              <label>
                <input
                  type="checkbox"
                  checked={flip}
                  onChange={() => flipIt(!flip)}
                />
                Took a new non-home objective by turn end (+3)
              </label>
            )}
          </article>
        ))}
      </div>
      <p>
        15 VP round cap shown. Custodes also score 5 VP for controlling a centre
        at battle end, outside the round cap. Do not leave them the last
        triangle. <a href={mission}>Mission cards and FAQ ↗</a>
      </p>
    </section>
  );
}
export default function Game() {
  const [ann, tank] = useState(false);
  return (
    <main className="hp">
      <header>
        <Link href="/">← 40K FIELD NOTES</Link>
        <nav>
          {["Board", "Threats", "Fights", "Score", "Profiles", "VODs"].map(
            (t) => (
              <a key={t} href={"#" + t.toLowerCase()}>
                {t}
              </a>
            ),
          )}
        </nav>
      </header>
      <div className="hp-title">
        <div>
          <small>
            11th edition &nbsp; / &nbsp; Layout A &nbsp; / &nbsp; Hammer and
            Anvil
          </small>
          <h1>
            Monster Mash <i>vs</i> Custodes
          </h1>
        </div>
        <div className="hp-versus">
          <b>
            Take and Hold <span>1,995</span>
          </b>
          <b>
            Purge the Foe <span>{ann ? "2,000" : "1,980"}</span>
          </b>
        </div>
      </div>
      <Board />
      <div className="hp-note">
        Blue deploys left. Custodes positions, Trajann with the pair, and
        unchanged enemy positions between steps are examples. Rotate for the
        opposite side. F in the Plaguebearers is Sloppity. M in the Crushers is
        the Skullmaster. The ruler measures points, not movement legality.{" "}
        <a
          href={
            (process.env.NEXT_PUBLIC_BASE_PATH ?? "") +
            "/matchups/hammer-anvil.png"
          }
        >
          Open clean Layout A map ↗
        </a>{" "}
        · <a href={gdm}>GDMissions ↗</a> · <a href={gw}>GW p.12 ↗</a>
      </div>
      <section aria-label="Mission cards">
        <div className="hp-grid">
          <article>
            <small>Daemons · Take and Hold</small>
            <h3>Immovable Object</h3>
            <p>
              End your turn on either centre triangle for 3 VP every round. From
              round two, score 5 VP for each objective except your home at the
              end of your Command phase. In round five count at turn end
              instead.
            </p>
          </article>
          <article>
            <small>Custodes · Purge the Foe</small>
            <h3>Unstoppable Force</h3>
            <p>
              At the end of his turn he gets 3 VP if any enemy unit died that
              turn. From round two, add 4 VP per objective except his home at
              the same checkpoint as yours on his turn, plus 3 VP at turn end if
              he holds any new objective except his home. A centre at battle end
              adds 5 VP.
            </p>
          </article>
        </div>
        <details>
          <summary>
            <b>Who scores Disruption?</b> Neither player in this pairing
          </summary>
          <div className="hp-inside">
            <p>
              Disruption is a separate force disposition. If he picked it
              against your Take and Hold, he would play Death Trap. Each new
              trap gives 2 VP, plus 3 more on an objective. Destroying an enemy
              that started his turn in trapped terrain gives 3 VP once that
              turn. From round two, holding any objective except his home gives
              4 VP at the usual checkpoint.
            </p>
            <p>
              If you picked Disruption against Purge, you would play Delaying
              Action. Each enemy unit destroyed on your turn gives 2 VP. From
              round two, hold any non-home objective for 4 VP, then end your
              turn on both a centre and an expansion for another 3 VP. His
              mission would change to Punishment.{" "}
              <a href={mission}>Check the mission matrix ↗</a>
            </p>
          </div>
        </details>
      </section>
      <section id="threats">
        <small>01 / The matchup</small>
        <h2>Keep the middle. Deny the easy kill.</h2>
        <p className="hp-lead">
          Secure your natural and the near triangle for 13 VP from round two.
          Purge rewards one kill on each Custodes turn. Keep the Screamers and
          Nurglings alive unless losing them changes who scores.
        </p>
        <div className="hp-grid">
          <article>
            <small>Custodes · likely 3 DP package</small>
            <h3>Lions + Moritoi + Dread Host</h3>
            <p>
              Pickup and Vigil Unending point to Lions of the Emperor. The
              Telemon’s 5+++ fits Augury Uplink in Might of the Moritoi. Purge
              with army-wide Advance and charge points to Dread Host. Confirm
              the last pick and weapon choices before deployment.
            </p>
            <p>
              Preternatural Rapidity allows a Custodes unit to charge after
              advancing for 1 CP. Moritoi’s Unceasing Onslaught gives a dread
              Assault and charge for 1 CP. The tank does not get Assault from
              either.
            </p>
            <label>
              Tank variant
              <select
                value={+ann}
                onChange={(e) => tank(e.target.value === "1")}
              >
                <option value="0">Caladius · 230 pts</option>
                <option value="1">Annihilator · 250 pts</option>
              </select>
            </label>
            <p>
              {ann
                ? "Keep the big bases away from the Arachnus. It has Lethal Hits and one hit, wound and damage reroll against monsters."
                : "The Iliastus punishes non-monsters. Hide the scoring units. This version leaves 20 points unaccounted for."}
            </p>
          </article>
          <article>
            <small>Maximum open-ground reach</small>
            <h3>Measure from the closest edge</h3>
            <div className="hp-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Unit</th>
                    <th>Move</th>
                    <th>Charge¹</th>
                    <th>Guns²</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    "Allarus 7 19/25 31/37",
                    "Trajann 8 20/26 32/38",
                    "Achillus 9 21/27 27/33",
                    "Telemon 10 22/28 46/52",
                    "Caladius 10 22/28 58/–",
                    "Witchseekers 7 19/– 19/25",
                    "Prosecutors 7 19/– 31/37",
                  ].map((r) => (
                    <tr key={r}>
                      {r.split(" ").map((v) => (
                        <td key={v}>{v.match(/^\d/) ? v + "″" : v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              ¹ Move plus maximum charge, then with Advance. ² Move plus range,
              then with Advance. Achillus uses spear, Telemon uses Spiculus.
              Bolters reach 33/39″ and a Telemon culverin 58/64″. Add up to 7″
              Scout for Witchseekers before turn one.
            </p>
            <p>
              Wreathed caps longer guns at 18″ after movement. Beware the
              Telemon’s 34″ reach with Assault. Measure Caladius from its Frame.
              Calistus can pass through models while advancing.
            </p>
          </article>
        </div>
        <div className="hp-grid">
          <article>
            <small>910 pts in reserve</small>
            <h3>Open one side for the hammer</h3>
            <p>
              Place the GUO where T13 and OC5 will hold centre. Use Skarbrand on
              the tank or a dread if that wins a lane. The Achillus applies −1
              to wound against S16. Chip the Telemon to remove its bonus OC
              before trying to take its objective.
            </p>
            <p>
              Deep Strike beyond 8″, or beyond 6″ wholly within existing Shadow
              or the matching Greater Daemon zone. Check every Crusher base. A 1
              CP Denizens drop beyond 6″ needs 6+ with the instrument. At normal
              range it needs 8+.
            </p>
          </article>
          <article>
            <small>1 CP · Realm of Chaos</small>
            <h3>Keep one landing zone open</h3>
            <p>
              End of their turn, return up to two unengaged units in Shadow or
              one elsewhere. They must ingress in your next Movement phase. Keep
              Be’lakor down if he is your only close-drop anchor. Move the led
              Plaguebearers after making the expansion sticky, or move Screamers
              to a weak flank.
            </p>
            <p>
              Home gives no direct primary here. The Hounds deny an Allarus
              landing and can leave for free if unengaged at the end of their
              turn. Do not give the enemy a free non-home objective.
            </p>
          </article>
        </div>
      </section>
      <article>
        <small>1 CP · Unleash the Lions</small>
        <h3>Screen for a single 40 mm base</h3>
        <p>
          In his Command phase he can split one Terminator unit with at least
          two models. Each model becomes a separate unit with starting strength
          one. Damage stays on the wounded model. Used once-per-battle abilities
          stay spent. Splitting gives no free move.
        </p>
        <p>
          Keep the Hounds spread in coherency. Use Screen on the board and look
          for holes that fit one whole Allarus base outside every ring. Keep the
          Screamers back if a solo can land on your natural. Otherwise fly over
          a lone Sister screen and contest his expansion when you can beat its
          OC.
        </p>
        <p>
          Sloppity forces a separate test for each eligible enemy unit within 6″
          at the start of the Fight phase. If three solos are nearby, check all
          three. Declare Skarbrand’s attacks by unit before rolling. Excess
          kills cannot carry to another solo.{" "}
          <a href={golden}>Lions rules and errata ↗</a>
        </p>
      </article>
      <Combat />
      <Scoring />
      <Profiles ann={ann} />
      <section id="vods">
        <small>04 / Film room</small>
        <h2>Monster Mash on stream</h2>
        <p>
          Closest list first, then matchup studies. These games predate the
          December update. Use them for deployment decisions and timing.
        </p>
        {clips.map(([date, name, why, id, ...times]) => (
          <article key={id} className="hp-film">
            <small>{date}</small>
            <div>
              <h3>{name}</h3>
              <p>{why}</p>
            </div>
            <div>
              {times.map((t) => (
                <a
                  key={t}
                  href={
                    "https://www.youtube.com/watch?v=" +
                    id +
                    "&t=" +
                    t.split(":").reduce((n, v) => 60 * n + Number(v), 0) +
                    "s"
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  ▶ {t}
                </a>
              ))}
            </div>
          </article>
        ))}
      </section>
      <footer>
        {[
          [gw, "Event Companion"],
          [core, "Core rules"],
          [golden, "Custodes"],
          [warp, "Daemons"],
          [
            "https://mfm.warhammer-community.com/en/adeptus-custodes",
            "Custodes points",
          ],
          [
            "https://mfm.warhammer-community.com/en/chaos-daemons",
            "Daemon points",
          ],
          ["https://40kvodindex.com/factions/chaos-daemons", "VOD Index"],
          ["https://rapidingress.com/terrain-data-11e.js", "Terrain vectors"],
        ].map(([url, name]) => (
          <a key={url} href={url}>
            {name} ↗
          </a>
        ))}
      </footer>
    </main>
  );
}
