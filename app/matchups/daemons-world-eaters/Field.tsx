"use client";
import Evidence from "./Evidence";
import Film from "./Film";
import { Pressure, Envelope, tips } from "./Pressure";
import Link from "next/link";
import { useState } from "react";
import { units, steps, at, closest } from "./board";
const path =
  (process.env.NEXT_PUBLIC_BASE_PATH ?? "") +
  "/matchups/sweeping-engagement.png";
const study = (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/world-eaters-study/";
const gold = "#ffdb86",
  sky = "#abe5ff";
const objectives: [[number, number, string], ...[number, number, string][]] = [
  [10.5, 35.5, "H"],
  [49.5, 8.5, "H"],
  [10.5, 13.25, "E"],
  [49.5, 30.75, "E"],
  [26.8, 17.5, "C"],
  [33.2, 26.5, "C"],
];
export default function Field() {
  const [step, go] = useState(5),
    [reach, change] = useState(29),
    [id, pick] = useState("A"),
    [range, ring] = useState(0),
    [points, set] = useState<number[][]>([]),
    [ruler, measure] = useState(false),
    [zoom, enlarge] = useState(false),
    [labels, toggle] = useState(true);
  const phase = steps[step],
    active = units.find((u) => u.id === id)!,
    bases = at(active, step);
  function select(key: string) {
    pick(key);
    ring(0);
    measure(false);
    set([]);
  }
  const distance =
    points.length === 2
      ? Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1])
      : 0;
  return (
    <main className="weField">
      <header>
        <Link href="/library/">← ALL PLANNERS</Link>
        <a href="/battleplan.html" target="_top">BATTLEPLAN INDEX ↗</a>
        <span>11TH EDITION　 /　 LAYOUT C　 /　 60 × 44″</span>
      </header>
      <h1>
        Chaos Daemons <i>vs</i> World Eaters
      </h1>
      <div className="weMatch">
        <b>YOU　 1,990 · Take and Hold</b>
        <b>OPPONENT　 1,995 · Purge the Foe</b>
      </div>
      <div className="weTools weStudy">
        <a href="#prediction">Six cited predictions ↓</a>
        <a href={study}>Film study · 41 games ↗</a>
        <a href={study + "#study"}>Findings</a>
        <a href={study + "#deployment"}>Deployment &amp; odds</a>
        <a href={study + "#index"}>45-game index</a>
        <a href={study + "Monster-Mash-Bloodthirster.pdf"}>Bloodthirster PDF ↓</a>
      </div>
      <nav>
        {[5, 4, 0, 1, 2, 3].map((i, j) => (
          <button
            key={steps[i].title}
            aria-pressed={step === i}
            onClick={() => {
              go(i);
              select(steps[i].focus);
            }}
          >
            <small>0{j + 1}</small> {steps[i].title}
          </button>
        ))}
      </nav>
      <div className="weLayout">
        <section>
          <div className="weTools">
            <strong>Sweeping Engagement</strong>
            <button aria-pressed={labels} onClick={() => toggle(!labels)}>
              Labels
            </button>
            <button
              aria-pressed={ruler}
              onClick={() => {
                measure(!ruler);
                set([]);
              }}
            >
              Ruler
            </button>
            <button aria-pressed={zoom} onClick={() => enlarge(!zoom)}>
              {zoom ? "Fit" : "Zoom +"}
            </button>
          </div>
          {step === 4 && (
            <div className="weTools weBand">
              <span>Threat from any blue edge</span>
              {[0, 22, 26, 28, 29].map((n, i) => (
                <button
                  key={n}
                  aria-pressed={n === reach}
                  onClick={() => change(n)}
                >
                  {
                    [
                      "Off",
                      "Exalted 22″",
                      "Angron 26″",
                      "Scouts 28″",
                      "Rhino 29″",
                    ][i]
                  }
                </button>
              ))}
            </div>
          )}
          <div className="weScroll">
            <svg
              className="weBoard"
              style={{
                width: zoom ? "max(145%, 900px)" : "100%",
                cursor: ruler ? "crosshair" : "default",
              }}
              viewBox="0 0 60 44"
              aria-label="Layout C. Daemons along the lower red edge. World Eaters along the upper blue edge."
              onClick={(e) => {
                if (!ruler) return;
                const r = e.currentTarget.getBoundingClientRect();
                set([
                  ...(points.length === 1 ? points : []),
                  [
                    ((e.clientX - r.left) * 60) / r.width,
                    ((e.clientY - r.top) * 44) / r.height,
                  ],
                ]);
              }}
            >
              <defs>
                <marker
                  id="weArrow"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="4"
                  markerHeight="4"
                  orient="auto"
                >
                  <path d="M0 0L10 5L0 10Z" fill="#8b1c36" />
                </marker>
              </defs>
              <g transform="translate(0 44) rotate(-90)">
                <image
                  href={path}
                  x={(-267 * 44) / 1118}
                  y={(-763 * 60) / 1521}
                  width={(1653 * 44) / 1118}
                  height={(2833 * 60) / 1521}
                  preserveAspectRatio="none"
                />
              </g>
              {objectives.map(([x, y, k]) => (
                <g key={x}>
                  <circle
                    cx={x}
                    cy={y}
                    r={1.63}
                    stroke="#183637"
                    strokeWidth=".12"
                    fill="#fffcf0"
                  />
                  <text x={x} y={y + 0.49} fill="#193e3e" fontSize="1.45">
                    {k}
                  </text>
                </g>
              ))}
              <path
                d="M0 30H30V36H60 M0 8H30V14H60"
                stroke="#fff"
                fill="none"
                strokeWidth=".12"
                strokeDasharray=".5 .3"
              />
              {step === 4 && reach > 0 && <Envelope reach={reach} />}
              {range > 0 && (
                <g opacity=".67">
                  {bases.map(([x, y, w, h], i) => (
                    <ellipse
                      key={i}
                      cx={x}
                      cy={y}
                      rx={w / 50.8 + range}
                      ry={h / 50.8 + range}
                      fill="#fcc34336"
                      stroke="#9b5015"
                      strokeWidth=".13"
                      strokeDasharray=".35 .2"
                    />
                  ))}
                </g>
              )}
              {units.map((u) => {
                const b = at(u, step),
                  a = at(u, step === 3 ? 2 : step >= 4 ? step : 0);
                if (!b.length) return null;
                const [x, y] = b[0],
                  us = !u.enemy,
                  color = us ? gold : sky;
                const moved = x !== a[0][0] || y !== a[0][1];
                const cx = b.reduce((v, d) => v + d[0], 0) / b.length,
                  cy = b.reduce((v, d) => v + d[1], 0) / b.length;
                const large = b.length === 1 && b[0][2] >= 80;
                const ly =
                  step >= 4 && us && !large && cy > 36
                    ? cy - (u.id === "P" ? 2.6 : 2.3)
                    : large
                      ? cy
                      : cy +
                        (u.id === "P"
                          ? 3.25
                          : u.id === "M" || u.id === "D"
                            ? -2.45
                            : us
                              ? 2.1
                              : -1.95);
                return (
                  <g
                    key={u.id}
                    style={{ cursor: ruler ? "crosshair" : "pointer" }}
                    onClick={() => {
                      if (!ruler) select(u.id);
                    }}
                  >
                    <title>{u.name}</title>
                    {moved && (
                      <g>
                        <ellipse
                          cx={a[0][0]}
                          cy={a[0][1]}
                          rx={b[0][2] / 50.8}
                          ry={b[0][3] / 50.8}
                          stroke="#111"
                          strokeWidth=".12"
                          fill="#fff5"
                          strokeDasharray=".3 .2"
                        />
                        <path
                          d={`M${a[0][0]} ${a[0][1]}L${x} ${y}`}
                          stroke="#fff"
                          strokeWidth=".48"
                        />
                        <path
                          d={`M${a[0][0]} ${a[0][1]}L${x} ${y}`}
                          stroke="#8b1c36"
                          strokeWidth=".25"
                          markerEnd="url(#weArrow)"
                        />
                      </g>
                    )}
                    {b.map(([mx, my, w, h], j) => {
                      const r = w / 50.8,
                        s = h / 50.8;
                      return (
                        <g key={j}>
                          {u.id === id && (
                            <ellipse
                              cx={mx}
                              cy={my}
                              rx={r + 0.18}
                              ry={s + 0.18}
                              stroke="#ffba2e"
                              strokeWidth=".24"
                              fill="none"
                            />
                          )}
                          <rect
                            x={mx - r}
                            y={my - s}
                            width={2 * r}
                            height={2 * s}
                            rx={u.id === "R" ? 0.16 : r}
                            ry={u.id === "R" ? 0.16 : s}
                            fill={us ? "#742035" : "#102e4c"}
                            stroke={color}
                            strokeWidth=".13"
                          />
                          {!large && (
                            <circle cx={mx} cy={my} r={0.21} fill={color} />
                          )}
                        </g>
                      );
                    })}
                    {labels && (
                      <g>
                        {!large && (
                          <>
                            <path
                              d={`M${cx} ${cy}V${ly}`}
                              stroke="#172634"
                              strokeWidth=".11"
                            />
                            <rect
                              x={cx - 1.05}
                              y={ly - 0.71}
                              width="2.1"
                              height="1.42"
                              rx=".33"
                              stroke={color}
                              strokeWidth=".08"
                              fill={us ? "#682334" : "#122b43"}
                            />
                          </>
                        )}
                        <text
                          x={cx}
                          y={ly + (large ? 0.48 : 0.37)}
                          fill={color}
                          fontSize={large ? 1.4 : 1.06}
                        >
                          {u.id}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
              {points.map(([x, y], i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r=".25"
                  fill="#fff"
                  stroke="#000"
                  strokeWidth=".12"
                />
              ))}
              {distance > 0 && (
                <path
                  d={"M" + points[0].join(" ") + "L" + points[1].join(" ")}
                  stroke="#f34"
                  strokeWidth=".18"
                  strokeDasharray=".45 .2"
                />
              )}
            </svg>
          </div>
          <div className="weKey">
            {ruler ? (
              <b>
                {distance
                  ? distance.toFixed(2) + "″ straight line · Tap to restart"
                  : points.length
                    ? "Tap the second point"
                    : "Tap two points to measure in inches"}
              </b>
            ) : (
              <>
                {step === 4 && reach
                  ? `Mint · beyond ${reach}″ from the blue zone. Keep the whole base inside.`
                  : "H · Home　 C · Centre　 E · Expansion"}
                <span>Your long edge ↑</span>
              </>
            )}
          </div>
          <article>
            <h2>{phase.headline}</h2>
            <p>{phase.body}</p>
          </article>
          {step === 4 ? (
            <Pressure id={id} select={select} />
          ) : (
            <div className="weGaps">
              <h3>Closest base gaps · {phase.title}</h3>
              {[
                [
                  ["E1", "N"],
                  ["E1", "G"],
                  ["E2", "P"],
                  ["A", "T"],
                ],
                [
                  ["A", "B"],
                  ["E2", "P"],
                  ["G", "B"],
                  ["B", "T"],
                ],
                [
                  ["A", "P"],
                  ["E2", "P"],
                  ["A", "T"],
                  ["A", "B"],
                ],
                [
                  ["T", "A"],
                  ["B", "A"],
                  ["G", "A"],
                  ["T", "E2"],
                ],
                [], [["E2","N"],["E2","P"],["A","T"],["R","H"]],
              ][step].map(([a, b]) => (
                <button key={a + b} onClick={() => select(a)}>
                  {a} → {b}　<strong>{closest(a, b, step).toFixed(2)}″</strong>
                </button>
              ))}
              <p>
                {
                  [
                    "E1 starts just over 9″ from the screen. A straight 6″ Scout would finish inside the forbidden 8″. E2 has room to Scout, so guard the expansion.",
                    "This view assumes neither Eightbound unit pushed forward. If E2 scouted, subtract its actual progress before risking the Plaguebearers. Be’lakor flies 9.67″ over the barricade.",
                    "Angron is barely outside 12″ of the Plaguebearers here. E2 needs 11+ before modifiers. Remeasure on the table. Round gaps up to a whole inch for the roll before modifiers. Check the actual charge path through the ruins.",
                    "The Bloodthirster flies 9.31″ over the barrier. Recheck the roll and room for the oval at the far end. A straight gap alone cannot guarantee a legal charge.",
                    "", "Measure again after Scouts. If the Rhino shifts left, check its actual hull against your Hounds. Goremongers can start closer than any other threat.",
                  ][step]
                }
              </p>
            </div>
          )}
        </section>
        <aside>
          <article aria-live="polite">
            <small>
              {active.enemy ? "WORLD EATERS" : "DAEMONS"}　 /　 {active.pts} PTS
            </small>
            <h2>
              {id} · {active.name}
            </h2>
            <p>{step >= 4 ? (tips[id] ?? active.note) : active.note}</p>
            {bases.length > 0 && (
              <>
                <div className="weTools">
                  <span>Range</span>
                  {[0, 6, 8, 12, 18].map((n) => (
                    <button
                      key={n}
                      aria-pressed={range === n}
                      onClick={() => ring(n)}
                    >
                      {n ? n + "″" : "Off"}
                    </button>
                  ))}
                </div>
                <details>
                  <summary>Base centres · inches</summary>From the left and top
                  edges, respectively.
                  {bases.map(([x, y, w, h], i) => (
                    <div key={i}>
                      {i + 1}.　{x.toFixed(2)}, {y.toFixed(2)}　·　{w} × {h} mm
                    </div>
                  ))}
                </details>
              </>
            )}
          </article>
          {[false, true].map((enemy) => (
            <section key={String(enemy)}>
              <h3>{enemy ? step === 5 ? "World Eaters · prediction" : "World Eaters · example" : "Your Daemons"}</h3>
              <div className="weList">
                {units
                  .filter((u) => !!u.enemy === enemy)
                  .map((u) => (
                    <button
                      key={u.id}
                      aria-pressed={id === u.id}
                      onClick={() => select(u.id)}
                    >
                      <b style={{ color: enemy ? sky : gold }}>{u.id}</b>
                      {u.name}
                      {!u.b.length ? " · DS" : ""}
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </aside>
      </div>
      {step === 4 && (
        <div className="weNotes">
          <article>
            <small>01　 /　 BEFORE DEPLOYMENT</small>
            <h2>Check the infiltrators</h2>
            <p>
              If Goremongers start near home, the mint area alone will not
              protect you. Measure more than 21″ from them, or screen that lane.
              They move 9″ before a 12″ charge. Leave room for 6″ pile-ins and
              consolidations if Rage-fuelled Invigoration is active.
            </p>
          </article>
          <article>
            <small>02　 /　 BEFORE SCOUTS</small>
            <h2>Protect the right flank</h2>
            <p>
              Place the Nurglings on the right only if legal. With all three
              where shown, every Scout endpoint close enough to threaten the
              Plaguebearers is inside their 8″ exclusion. Use N → 8″ to inspect
              it. They can die for 3 VP. If the Rhino moves right, avoid that
              lane too.
            </p>
          </article>
          <article>
            <small>03　 /　 YOUR FIRST TURN</small>
            <h2>Accept a slower start</h2>
            <p>
              Keep the monsters back until you know who goes first. Use Wreathed
              against the Forgefiends. Send Screamers to the expansion if safe
              or Advance the led infantry. Hold the centre push if it would cost
              a monster. Turn order examples 03–05 use the original setup.
            </p>
          </article>
        </div>
      )}
      <Evidence study={study} terrain={path} />
      <Film />
      <div className="weNotes">
        <article>
          <small>TAKE AND HOLD</small>
          <h2>Immovable Object</h2>
          <p>
            End your turn controlling either centre for 3 VP total. From round
            two, score 5 per objective except your home at the end of your
            Command phase. In round five score those at turn end instead. Touch
            the terrain footprint and compare OC. The letter marks the area, not
            a 3″ circle.
          </p>
        </article>
        <article>
          <small>PURGE THE FOE</small>
          <h2>Unstoppable Force</h2>
          <p>
            He scores 3 at his turn end for killing at least one unit. From
            round two, 4 per objective except his home at his Command phase end
            (turn end in round five), plus 3 at turn end for taking one or more
            new non-home objectives. A centre at battle end adds 5.
          </p>
        </article>
        <article>
          <small>DEEP STRIKE　 /　 625 PTS</small>
          <h2>Keep a lane for turn two</h2>
          <p>
            Stage the Bloodthirster for a Khorne drop. Fit the whole arriving
            unit within 6″ of a matching Greater Daemon or wholly in Shadow to
            set up more than 6″ from enemies. Otherwise stay more than 8″ away.
            If space is tight, bring Skarbrand alone and put the cavalry
            elsewhere.
          </p>
        </article>
      </div>
      <footer>
        Deployment before Scouts. The two turn orders are alternatives. Movement
        lines show displacement only. Check walls, visibility, pivots and actual
        bases on the table. Rings approximate oval and hull distances. Select a
        unit and use 8″ on Nurglings to see the Scout exclusion zone.
        <br />
        <a href="https://assets.warhammer-community.com/eng_09-12_warhammer40k_event_companion-nhuujbdwr1-bkjc4crzf4.pdf#page=14">
          Event Companion p.14
        </a>{" "}
        ·{" "}
        <a href="https://gdmissions.app/11th/layouts/take-and-hold/purge-the-foe">
          Terrain art by GDMissions · 03
        </a>{" "}
        ·{" "}
        <a href={study + "Monster-Mash-Bloodthirster.pdf"}>
          Daemon sheet
        </a>{" "}
        ·{" "}
        <a href="https://wahapedia.ru/wh40k11ed/factions/world-eaters/">
          World Eaters rules
        </a>
      </footer>
    </main>
  );
}
