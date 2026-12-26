"use client";
import { UnitLabels } from "../../UnitLabels";
import { bin, sisters, terminators, strikeTargets } from "./melee.mjs";
import Tracks from "./Tracks";
import Walk from "./Walk";
import { Playbook } from "./Playbook";
import Ranges, { gap, diameters as dims } from "./Ranges";
import { useState } from "react";
import Link from "next/link";
import positions from "./positions.json";
import { walkingOptions } from "./routes.mjs";
import { RouteMarks, ChoiceStrip, routeCaption } from "./Choices";
const boards = [...positions, ...walkingOptions(positions)];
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
const steps = [
  [
    "Deploy",
    "Make him cross the gap",
    "Start Be’lakor and the Lord 3.06″ apart, each 28.28″ off red. Wreathed requires more than a 10″ move to get within 18″ even on the line. From the Telemon shown, it needs 15.97″ or 15.31″ to shoot them. Both require a 6″ Advance and Assault from there. Directly opposite on red it only needs to Advance 1″.",
    "Hide Hounds on home. Stage Sloppity’s squad behind the upper expansion. The nearest Allarus are 26.58″ away, beyond their 25″ maximum. The Achillus needs 27.34″ and reaches 27″. The tank can still shoot visible support units.",
    "Deploy Nurglings opposite Witchseekers, more than 8″ from the zone and all enemies. Here the gap to red is 8.46″. A Scout directly from the line straight at a base gains under 0.47″. A diagonal route or different deployment changes that.",
  ],
  [
    "T1 first",
    "Protect the counterattack",
    "Move Plaguebearers first. Two bases touch the near expansion with the back rank trailing. Sloppity stays behind them. The Allarus are 23.63″ away and need at least a 5″ Advance plus a 12″ charge, or a 6″ Advance and 11+. The Achillus still threatens on a long roll.",
    "If the Scout block has done its job, pull Nurglings 4.75″ back behind the lower wall. They remain vulnerable to a charge. Keep them in the lane if denying a dread move is worth a kill.",
    "Keep the monster pair back and concede 3 VP if the centre is a trap. Move Screamers only 5.5″ along the lower edge, outside straight 19″ flamer reach after Scouts have resolved unless the Sisters Advance.",
  ],
  [
    "T1 press",
    "Take the triangle only if the lane opens",
    "Going second, remeasure after his moves. If his guns or countercharges are still live, use T1 first instead. This example moves the Plaguebearers, then flies Be’lakor 9.91″ onto the near triangle for 3 VP.",
    "The Lord moves 7.42″ to remain 4.68″ from Be’lakor. The Achillus shown only has to close 3.01″ to shoot Be’lakor and the Telemon 6.15″. Wreathed is no substitute for cover now.",
    "The Screamers are 14.34″ from the Witchseekers. Only take this position out of sight or after removing the flamers. The Nurglings shown forward are a deliberate speed bump, not a scoring unit.",
  ],
  [
    "T2 stage",
    "Stage if the landing is open",
    "Against a patient opponent the GUO can land on the near centre with an 8.45″ gap to the lower Allarus. Debuff the threat within 12″. Keep the Lord within 6″ of Be’lakor.",
    "Skarbrand is 12.60″ from his closest target here. He cannot declare. The led Crushers are 8.87″ away and need 8+ with the instrument before accounting for walls. These are staging positions.",
    "If either unit would die on the return, leave it in reserve for round three. Keep the Hounds spread across home. Watch for one 40 mm base behind the natural.",
  ],
  [
    "T2 attack",
    "Punish a committed flank",
    "The upper three Allarus have moved 5.05″ forward in this alternative. Their closest edge is now 16.80″ from the led Plaguebearers. They threaten your next primary.",
    "Skarbrand arrives 6.55″ from that squad via Denizens for 1 CP. The top corridor fits his 100 mm base. A 7+ reaches, with a full reroll if you kept 1 CP. The GUO still occupies centre if he fails.",
    "The Crushers stay in reserve for round three. Check for Vigil Unending, intervention and the Achillus countercharge before choosing the trade. Skip the attack if the Allarus cannot threaten your score.",
  ],
  [
    "Deployment",
    "Start the Great Unclean One on the board",
    "Choose this before rolling for first turn. Keep 625 points in reserve. Centre the 130 mm base 13.75″ from your own short edge and 17.25″ from the top long edge, blue on the left.",
    "Be’lakor shifts back to (10, 20.5). Select Wreathed. The Great Unclean One is 0.43″ from him. A gun directly opposite on the red line needs to close 7.69″. Check actual sight lines.",
    "The Achillus shown needs a 6″ Advance and a 12″ charge. Allarus cannot reach the Great Unclean One on foot. Check for a Telemon on the line.",
    "Put Hounds on home and Sloppity’s squad above the monsters. Keep Screamers low. Nurglings start 8.46″ off red to block the Witchseekers’ Scout. If the Sisters cannot threaten anything, screen your backfield instead of offering 3 VP.",
  ],
  [
    "Dread at the gap",
    "Cross the light wall after he moves",
    "An Achillus advances 13.87″ to (29.5, 14.25) on a 5+. It stops 12.29″ from your starting base. After his turn check that the route still clears every enemy by more than 2″.",
    "Move the Great Unclean One 6.84″ to (20.45, 15.85), then move Be’lakor 1.75″ forward. The link is now 5.34″. The Achillus is 5.45″ away, close enough to shoot and threaten a very short charge next turn.",
    "Put Plaguebearers on the natural as insurance. Check control on each footprint separately. Use Nurgle’s Rot on the dread. Keep the double hold if a charge would drag you off the centre.",
  ],
  [
    "Reserve · fallback",
    "Find a second landing or play the flank",
    "If you reserved him, check again after the opponent’s second move. Here only the Achillus has advanced. The double hold is 5.45″ from it, illegal even with Denizens.",
    "The base at (21.30, 22.35) touches the near centre and is 7.79″ from the dread. It needs a legal 6″ setup such as 1 CP Denizens. Plaguebearers cover your natural. This narrow slot is lost if he pushes farther.",
    "If every centre slot is blocked, stay on your natural. Bring the Great Unclean One in behind your line with a walk next turn, or keep him for round three. Send Skarbrand at the exposed screen or take the opposite expansion if it is weak.",
  ],
  [
    "I go first",
    "Take the natural and keep the monsters together",
    "Move three Plaguebearers around the upper wall onto your natural. The furthest moves 3.89″. Keep Sloppity behind them. They need to survive until your next Command phase to make it sticky.",
    "I would give up the 3 VP here if his dreads threaten the triangle. Keep the Great Unclean One, Be’lakor and the Lord back under Wreathed. The upper Allarus need a combined 16″ from Advance and charge to reach the Plaguebearers.",
    "If unengaged, pull Nurglings back 4.75″ in your Movement phase. They remain vulnerable. Slide Screamers 5.5″ along the lower flank if the tank cannot see them. Leave Hounds screening home.",
  ],
  [
    "Open centre",
    "Take both if he stays back",
    "If he goes first and keeps his counterattack back, use the same Plaguebearer move. Walk the Great Unclean One 6.84″ onto both footprints. Check the actual wall corners before moving.",
    "Follow with Be’lakor 1.75″. The link ends at 5.34″. The Lord stays put. From the starting positions shown, the Achillus is 19.28″ from the Great Unclean One and needs an 11+ after a normal move. An Advance can shorten that.",
    "Score 3 for centre this turn. If both objectives survive his reply, score 10 at the end of your next Command phase. If a dread and Trajann both have short charges, choose They push instead.",
  ],
  [
    "They push",
    "Give up centre and keep the countercharge",
    "Here the Achillus moves 8.81″ and Trajann’s unit follows through the ruins. Leave the Great Unclean One at its starting point. The dashed base is the tempting double hold.",
    "After normal moves the dread needs 9+ into the starting spot or 3+ into the double hold. Trajann goes from out of reach to a possible 6+. These are open-ground minimums. He can still spend CP to Advance and charge.",
    "Tag the natural with three Plaguebearers. The dread is 14.45″ away from them, so expect a fight. Keep Sloppity within 6″ of eligible infantry at the start of the Fight phase. Dreads are excluded. Save a landing lane above them.",
  ],
  [
    "Counterattack",
    "Punish an isolated Achillus",
    "Turn two after holding back. In this example the Achillus advanced alone. Walk the Great Unclean One onto both objectives and follow with Be’lakor. Check enemy support before committing. Use Nurgle’s Rot on the dread if it is still there at the end of Movement.",
    "Spend 1 CP on Denizens if needed. Drop Skarbrand at (29.50″, 4.90″), 6.20″ from the dread. He needs 7+ along the clear upper lane. Keep 1 CP to reroll. The Great Unclean One still contests centre if the charge fails.",
    "Use the Lord on a separate threat if visible. If that support advances into the lane, reconsider the drop. Keep the led Bloodcrushers for round three unless all seven bases fit and the second charge changes the score.",
  ],
  [
    "Drop blocked",
    "Use the near triangle as a second landing",
    "The upper Allarus moved 6.75″. The crossed-out drop is 4.30″ from them. Denizens cannot rescue it. Check this before moving the Great Unclean One or spending CP.",
    "Against the same isolated dread, Skarbrand fits on the near triangle at (21.75″, 21.55″). He is 7.50″ away. Spend 1 CP for Denizens unless Warp Rifts applies. Roll 8+. His base overlaps centre even if he misses.",
    "If both lanes are screened or Trajann can intervene, keep the natural and save Skarbrand for round three or a safe flank. If the Great Unclean One started in reserve, use Reserve fallback below. Shooting the screen comes too late for arrivals this turn.",
  ],
];
const clips = [
  [
    "02 DEC 2026",
    "Art of War · Imperial Knights",
    "Same four monsters, both enhancements, Hounds and Plaguebearers. Different mission pairing. Members only. See the offline film room for annotated frames.",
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
  const [showNames, toggle] = useState(true);
  const [split, selectSplit] = useState("");
  const singles = split === "T" ? ["Trajann", "1", "2"] : ["1", "2", "3"];
  const [step, move] = useState(5),
    [mode, layer] = useState("Scout"),
    [flip, rotate] = useState(false),
    [selected, pick] = useState("G");
  const [points, set] = useState<number[][]>([]);
  const here = { ...boards[step] } as Record<string, number[][]>;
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
        : "Solo Allarus " + singles[+k[1]];
  const active = here[selected] ? selected : "B";
  const coords = here[active];
  const list = Object.entries(here);
  const path = (x: number, y: number) => (flip ? [y, 44 - x] : [60 - y, x]);
  const d =
    points.length === 2
      ? Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1])
      : 0;
  function chooseStep(i: number) {
    move(i);
    set([]);
    layer(
      [
        "Scout",
        "Screen",
        "Wreathed",
        "Screen",
        "Clear",
        "Scout",
        "Clear",
        "Clear",
      ][i] ?? "Plan",
    );
    pick(["B", "P", "B", "G", "K", "G", "G", "G", "P", "G", "G", "K", "K"][i]);
  }
  return (
    <section id="board" className="hp-main">
      <ChoiceStrip step={step} select={chooseStep} steps={steps} />
      <div className="hp-board">
        <div className="hp-controls">
          <button aria-pressed={showNames} onClick={() => toggle(!showNames)}>
            Names
          </button>
          {[
            ...(step >= 8 ? ["Plan"] : []),
            "Scout",
            "Wreathed",
            "Charge",
            "Screen",
            "Ruler",
            "Clear",
          ].map((v) => (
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
        <div style={{ overflow: "auto" }}>
          <svg
            viewBox="0 0 60 44"
            style={{
              minWidth: showNames && mode !== "Ruler" ? "650px" : undefined,
              cursor: mode === "Ruler" ? "crosshair" : "default",
            }}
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
            {mode === "Plan" && <RouteMarks step={step} flip={flip} />}
            {list.flatMap(([key, pts]) =>
              pts.map(([x, y], j) => {
                const [a, b] = path(x, y),
                  pad =
                    mode === "Charge" &&
                    key === ("BLHPNSGKJ".includes(active) ? active : "B")
                      ? 12
                      : mode === "Scout" && key === "N"
                        ? 8
                        : mode === "Wreathed" &&
                            "BLHPNSGKJ".includes(key) &&
                            gap(here, key, "B") <= 6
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
                      stroke={mode === "Charge" ? "#bd2852" : "#058978"}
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
                      mode === "Charge"
                        ? "#bd2852"
                        : key === "L"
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
                return (
                  <g
                    key={key + j}
                    onClick={() => {
                      if (mode !== "Ruler") pick(key);
                    }}
                    style={{
                      cursor: mode === "Ruler" ? "crosshair" : "pointer",
                    }}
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
                  </g>
                );
              }),
            )}
            {showNames && mode !== "Ruler" && (
              <g transform="scale(0.0375)">
                <UnitLabels
                  height={44 / 0.0375}
                  selected={active}
                  choose={pick}
                  pins={list.map(([key, pts]) => {
                    const index =
                      key === "T"
                        ? 0
                        : key === "P"
                          ? 10
                          : key === "J"
                            ? 6
                            : Math.floor(pts.length / 2);
                    const [x, y] = path(pts[index][0], pts[index][1]);
                    return {
                      code: key,
                      name: name(key),
                      x: x / 0.0375,
                      y: y / 0.0375,
                      enemy: "TADXYCWQR".includes(key[0]),
                    };
                  })}
                  avoid={list.flatMap(([k, pts]) =>
                    pts.map(([x, y]) => {
                      const [u, v] = path(x, y);
                      return {
                        cx: u / 0.0375,
                        cy: v / 0.0375,
                        w: dims[k[0]] / 25.4 / 0.0375,
                        h: dims[k[0]] / 25.4 / 0.0375,
                      };
                    }),
                  )}
                />
              </g>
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
        </div>
        <div className="hp-caption">
          {mode === "Ruler"
            ? points.length === 2
              ? "Distance  " + d.toFixed(2) + "″ · Tap to start again"
              : points.length
                ? "Tap the end point"
                : "Tap any two points to measure in inches"
            : mode === "Plan"
              ? routeCaption[step]
              : mode === "Charge"
                ? "12″ from " +
                  name("BLHPNSGKJ".includes(active) ? active : "B") +
                  " · enemy must reach the line to try a 12 before modifiers"
                : mode === "Scout"
                  ? "8″ from Nurgling bases · Scouts must finish outside"
                  : mode === "Screen"
                    ? "8″ Deep Strike exclusion per friendly base · Check the full enemy base"
                    : mode === "Wreathed"
                      ? "If Wreathed is active, each shooter must reach the 18″ line of its target · Check the 6″ link"
                      : "44 × 60 inches · Select a base to identify it"}
        </div>
        <div className="hp-legend">
          {list.map(([k]) => (
            <button key={k} aria-pressed={active === k} onClick={() => pick(k)}>
              {name(k)}
            </button>
          ))}
        </div>
      </div>
      <aside>
        <div className="hp-intel" aria-live="polite">
          <small>
            {steps[step][0]} &nbsp; · &nbsp;{" "}
            {step === 0
              ? "24 models on board"
              : step === 5
                ? "25 models on board"
                : "Example position"}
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
      <details className="hp-variants">
        <summary>
          Alternative diagrams · reserve 910 points or test the contested walk
        </summary>
        <div className="hp-tabs">
          {[0, 1, 2, 3, 4, 7, 6].map((i) => (
            <button
              key={i}
              aria-pressed={step === i}
              onClick={() => {
                chooseStep(i);
                document.getElementById("board")?.scrollIntoView();
              }}
            >
              {steps[i][0]}
            </button>
          ))}
        </div>
        <p>
          Choose reserves before the first turn roll. The first six views here
          start the Great Unclean One off the board. Dread at the gap shows why
          a legal walk can still be a bad trade.
        </p>
      </details>
      <Walk choose={chooseStep} />
      <Ranges
        board={here}
        active={active}
        name={name}
        step={step}
        title={steps[step][0]}
      />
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
  const [bases, setBases] = useState(3);
  const victims = sisters(bases);
  const targets = strikeTargets(h);
  const tank = strikeTargets((5 / 6) * (bel ? 7 / 6 : 1));
  const bodyguards = terminators(h, vigil);
  let tj = 0;
  const shots = (p: number) =>
    Array.from({ length: 10 }, (_, i) => bin(9, i, p));
  shots((h * 5) / 6 / (save ? 3 : 2)).forEach((p, i) => {
    const wounds = i * (vigil ? 5 : 6);
    for (let j = 10; j <= wounds; j++) tj += p * bin(wounds, j, 2 / 3);
  });
  let fails = 0;
  for (let i = 1; i <= 6; i++)
    for (let j = 1; j <= 6; j++) if (i + j + 2 < gap) fails++;
  const pc = (v: number) => (100 * v).toFixed(1) + "%";
  return (
    <section id="fights">
      <div className="hp-grid">
        <article>
          <small>One Fight phase · no buffs</small>
          <h2>Can Nurglings kill the Sisters?</h2>
          <label>
            Bases fighting{" "}
            <select
              value={bases}
              onChange={(e) => setBases(Number(e.target.value))}
            >
              {[1, 2, 3].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <div className="hp-values">
            <span>
              <b>{victims.reduce((a, b) => a + b, 0).toFixed(2)}</b>Mean kills
            </span>
            <span>
              <b>{pc(victims[0])}</b>Kill one or more
            </span>
            <span>
              <b>
                {victims[4] === 0
                  ? "0%"
                  : victims[4] < 0.0001
                    ? "<0.01%"
                    : (victims[4] * 100).toFixed(2) + "%"}
              </b>
              Wipe five
            </span>
          </div>
          <p>
            Against either five Witchseekers or five Prosecutors, the chance of
            killing at least two is {pc(victims[1])}. Four attacks per base. A
            six auto-wounds, a five needs a 5+ wound roll, and the Sisters save
            on 3+. Each attack kills on 2 chances in 27.
          </p>
          <p>
            Leave them screening. OC 0 cannot take the objective after a wipe.
            Charge only to finish a straggler or put Mischief Makers on a fight
            that matters. This assumes you reached combat with the selected
            bases intact.
          </p>
          <a href={warp + "Nurglings"}>Nurglings ↗</a> ·{" "}
          <a href={golden + "Witchseeker-Squad"}>Witchseekers ↗</a> ·{" "}
          <a href={golden + "Prosecutor-Squad"}>Prosecutors ↗</a>
        </article>
        <article>
          <small>One activation · melee only</small>
          <h2>Where should Skarbrand strike?</h2>
          <p>
            Choose the Achillus if it threatens your natural or the Caladius if
            it opens a flank. Leave a full 5+++ Telemon for a combined attack.
          </p>
          <div className="hp-scroll">
            <table>
              <thead>
                <tr>
                  <th>Fresh target</th>
                  <th>Kill chance</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Achillus · 12 wounds</td>
                  <td>{pc(targets.achillus)}</td>
                </tr>
                <tr>
                  <td>Caladius · 14 wounds</td>
                  <td>{pc(tank.caladius)}</td>
                </tr>
                <tr>
                  <td>Telemon · 14 wounds · 5+++</td>
                  <td>{pc(targets.telemon)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Nine strikes. The Achillus takes two failed saves despite −1 to
            wound. The Telemon’s damage reduction applies only to shooting.
            Vigil Unending protects Terminators only.
          </p>
          <p>
            These odds use {bel ? "Shadow Lord" : "no hit rerolls"} and{" "}
            {kap ? "Kaptaris on eligible targets" : "no hit penalty"}. The
            Caladius lacks Martial Ka’tah. Adjust below.
          </p>
          <a href={warp + "Skarbrand"}>Skarbrand ↗</a> ·{" "}
          <a href={golden}>Custodes rules ↗</a>
        </article>
      </div>
      <div className="hp-grid">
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
            Deep Strike must be more than 8″ away. Screen the landing area
            around home and your natural. Even a 12″ charge is possible. Fury
            boosts one unit. A Rapid Ingress on your turn does not qualify on
            theirs.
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
              <b>{bodyguards.mean.toFixed(2)}</b>Allarus slain
            </span>
            <span>
              <b>{pc(bodyguards.three)}</b>Kill all three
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
      </div>
      <article className="hp-scroll">
        <small>Three Allarus · same hit modifiers as above</small>
        <h2>Keep using strike into −1 damage</h2>
        <table>
          <thead>
            <tr>
              <th>Profile</th>
              <th>Mean kills</th>
              <th>At least one</th>
              <th>At least two</th>
              <th>All three</th>
            </tr>
          </thead>
          <tbody>
            {[
              { label: "Strike · no Vigil", results: terminators(h, false) },
              { label: "Strike · Vigil", results: terminators(h, true) },
              {
                label: "Strike · Vigil · first on 5 wounds",
                results: terminators(h, true, false, true),
              },
              {
                label: "Sweep · no Vigil",
                results: terminators(h, false, true),
              },
              { label: "Sweep · Vigil", results: terminators(h, true, true) },
            ].map(({ label, results: r }) => (
              <tr key={label}>
                <td>{label}</td>
                <td>{r.mean.toFixed(2)}</td>
                {[r.one, r.two, r.three].map((n, i) => (
                  <td key={i}>{n > 0 && n < 0.0005 ? "<0.05%" : pc(n)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Vigil makes strike damage 5 and sweep damage 1. Take one wound off the
          first Allarus before fighting and the first failed strike save kills
          it. Use Bellow if in range, but check whether removing a model would
          make the charge longer. Odds assume a successful charge or ongoing
          combat, no save reroll and Skarbrand above 7 wounds.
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
        <Link href="/matchups/daemons-custodes/">Current 2,000-point plan vs eight Allarus →</Link>
        <nav>
          {[
            "Tracks",
            "Board",
            "Threats",
            "Fights",
            "Score",
            "Profiles",
            "VODs",
          ].map((t) => (
            <a key={t} href={"#" + t.toLowerCase()}>
              {t}
            </a>
          ))}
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
      <div className="hp-tabs">
        <a href="#tracks">Two turn orders ↓</a> ·{" "}
        <a href="#board">Alternative positions ↓</a> ·{" "}
        <a href="#guo">Great Unclean One · measured walk ↓</a> ·{" "}
        <a href="#go-turn">Turn two plan and ten annotated examples ↓</a> ·{" "}
        <a href="#threats">Enemy rules ↓</a>
      </div>
      <Tracks />
      <Board />
      <div className="hp-note">
        Blue starts left. Each view is an alternative snapshot. Trajann joins
        the pair here. The diagrams show alternative Custodes moves. Surviving
        support units are shown in place. Recheck Scout moves and casualties.
        Remeasure against actual moves. Rotate for the opposite side. Leader
        lines point to the attached character in led squads. Switch Names off to
        inspect bases. The ruler measures points, not movement legality.{" "}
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
      <Playbook />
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
            <small>
              625 pts in reserve when walking · 910 with the Great Unclean One
            </small>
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
        <Link href="/film/">
          Browse the annotated games and tactical maps →
        </Link>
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
