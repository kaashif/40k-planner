import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import positions from "./positions.json";
import { centreRush, rearDrop, scout } from "./rush.mjs";
import { diameters, gap } from "./Ranges";
import { UnitLabels } from "../../UnitLabels";
import { core, golden, warp, gdm, mission } from "./roster";

const maps: Record<string, Record<string, number[][]>> = centreRush(
  positions[5],
);
const names: Record<string, string> = {
  B: "Be’lakor",
  G: "Great Unclean One",
  K: "Skarbrand",
  P: "Plaguebearers + Sloppity",
  L: "Lord of Change",
  S: "Screamers",
  H: "Flesh Hounds",
  N: "Nurglings",
  X: "Achillus",
  Y: "Telemon",
  A: "Upper Allarus",
  D: "Lower Allarus",
  T: "Trajann + Allarus",
  C: "Caladius",
  W: "Witchseekers",
  J: "Skullmaster + Bloodcrushers",
  Q: "Upper Prosecutors",
  R: "Lower Prosecutors",
};
const enemy = "XYTADCWQR";
const stages: Record<string, [string, string, string, string]> = {
  deploy: [
    "Before the roll",
    "Close the left edge",
    "Line up the Nurglings 5.5″ from the left, at 8.5″, 11.8″ and 15.1″ from the top. String the Flesh Hounds up from home. Keep three touching it. Together they deny the first 11″ to a single 40 mm Allarus.",
    "GPBNHLSXYW",
  ],
  first: [
    "My turn one",
    "Take the natural and keep a lane open",
    "Put three Plaguebearers on the upper end of your natural. Move the Lord of Change first, then Be’lakor. Keep the Great Unclean One back. Only move Screamers 5.5″ along the bottom if the Witchseekers can’t punish it.",
    "GPNHBSXYL",
  ],
  reply: [
    "His turn one",
    "Let the dreads commit",
    "The Telemon takes both triangles. The Achillus is 12.29″ from your Great Unclean One. Both dreads are within 18″ of Be’lakor. Wreathed won’t stop their shots if they gain Assault. Check the upper Allarus before choosing Skarbrand’s drop.",
    "GPXYTBNHA",
  ],
  strike: [
    "My turn two",
    "Take the near triangle and hit the Achillus",
    "Walk the Great Unclean One 6.84″ to (20.45, 15.85) and fly Be’lakor 9.90″ onto the near triangle. OC 10 beats 6. Spend 1 CP on Denizens for Skarbrand at (29.75, 6.55). The 6.55″ gap needs a 7+ charge, 83% with a reroll.",
    "GPBXYKATNH",
  ],
  enemy: [
    "His turn one",
    "All nine units push forward",
    "The Witchseekers Scout and Advance. Both Allarus trios push the edges. Trajann follows the dreads, the Caladius flies up and both Prosecutor squads move. The Achillus ends 12.29″ from your Great Unclean One. Even a 12 won’t reach from here. The crossed position would shrink that to 5.57″.",
    enemy + "GPSBNH",
  ],
  escape: [
    "My turn one",
    "Walk sideways and thin the rush",
    "Put Sloppity’s unit on the upper end of your natural. Walk the Great Unclean One 6.82″ to (17, 11.25) and move Be’lakor into his old spot. Use Nurgle’s Rot on the Achillus at 9.96″. Focus fire if visible. Keep Screamers back. The upper Allarus are 11.53″ from the Plaguebearers.",
    enemy + "GPBLSNH",
  ],
  squeeze: [
    "His turn two · before charges",
    "Expect contact on both flanks",
    "All nine push again. The Achillus needs a 3+ into the Great Unclean One. Upper Allarus need 5+ into the Plaguebearers. Both are minimums before terrain. Witchseekers have range to flame the Hounds if visible. The Telemon and lower Allarus physically block the old Be’lakor and Skarbrand positions.",
    enemy + "GPBLSNH",
  ],
  flip: [
    "My turn two · if he leaves his natural open",
    "Punish the empty flank",
    "Recheck after combat. Here all seven led Bloodcrusher bases fit at his natural, 8.71″ from the closest Prosecutor. Two touch it. Use normal Deep Strike. Make him turn around. Keep Skarbrand for an exposed tank or dread, even if that means round three. Skip this drop if he leaves a screen.",
    enemy + "GPBLSNHJ",
  ],
};
const focus: Record<string, string> = {
  deploy: "N",
  first: "P",
  reply: "Y",
  strike: "K",
  enemy: "Y",
  escape: "G",
  squeeze: "X",
  flip: "J",
};
const mint = "#016b58",
  red = "#b52648";
function Arrow({
  a,
  b,
  tone = mint,
}: {
  a: number[];
  b: number[];
  tone?: string;
}) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = Math.hypot(dx, dy);
  return (
    <g
      transform={`translate(${a.join(" ")}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
    >
      <path d={`M0 0H${d - 0.6}`} stroke="white" strokeWidth=".68" />
      <path d={`M0 0H${d - 0.6}`} stroke={tone} strokeWidth=".4" />
      <path
        d={`M${d} 0l-1.35 -.78v1.56Z`}
        fill={tone}
        stroke="white"
        strokeWidth=".08"
      />
    </g>
  );
}
function Mark({
  x,
  y,
  r,
  color = red,
  cross = false,
}: {
  x: number;
  y: number;
  r: number;
  color?: string;
  cross?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle
        r={r}
        stroke={color}
        strokeWidth=".18"
        strokeDasharray=".48 .18"
        fill={color}
        fillOpacity=".14"
      />
      {cross && (
        <path
          d="M-1.2 -1.2l2.4 2.4M-1.2 1.2l2.4 -2.4"
          stroke={color}
          strokeWidth=".3"
        />
      )}
    </g>
  );
}
const modes = ["Whole army", "Rear pair", "Without Nurglings"];
const Screen = createContext({ mode: 0, dots: true, shade: true });
const halfWidth = (k: string) =>
  (({ H: 35.5, C: 95, J: 52 }) as Record<string, number>)[k] ?? diameters[k];
// For an oval, move each point along the outward normal. Simply enlarging
// both radii of an ellipse would understate the diagonal clearance.
const exclusionRadius = 8 + 40 / 50.8;
function boundaryPoint(k: string, angle: number) {
  const a = halfWidth(k) / 50.8,
    b = diameters[k] / 50.8;
  const c = Math.cos(angle),
    s = Math.sin(angle),
    d = Math.hypot(a * c, b * s);
  return [
    (exclusionRadius + (a * a) / d) * c,
    (exclusionRadius + (b * b) / d) * s,
  ];
}
const houndBoundary = Array.from({ length: 256 }, (_, i) =>
  boundaryPoint("H", (i * Math.PI) / 128)
    .map((n) => n.toFixed(4))
    .join(","),
).join(" ");

// Show overlap between units but suppress interior arcs within a squad.
// Ranges.gap takes the short axis of the board first.
function screenDots(k: string, bases: number[][]) {
  const count = Math.round(
    (2 * Math.PI * (diameters[k] / 50.8 + exclusionRadius)) / 0.62,
  );
  const points = Array.from({ length: count }, (_, i) =>
    boundaryPoint(k, (2 * Math.PI * i) / count),
  );
  return bases
    .map(([x, y], index) => {
      const others = bases
        .filter((_, i) => i !== index)
        .map(([u, v]) => [v, u]);
      return points
        .map(([dx, dy]) => {
          const u = x + dx,
            v = y + dy;
          if (others.length && gap({ [k]: others, A: [[v, u]] }, k, "A") < 8)
            return "";
          return `M${u.toFixed(3)} ${v.toFixed(3)}h.001`;
        })
        .join("");
    })
    .join("");
}
function Denial({ scene }: { scene: string }) {
  const { mode, dots, shade } = useContext(Screen),
    clip = useId();
  const keys = ["NHBGLPSK", "NH", "HBGLPSK"][mode];
  const outline = useMemo(
    () =>
      dots
        ? Array.from(keys)
            .map((k) => (maps[scene][k] ? screenDots(k, maps[scene][k]) : ""))
            .join("")
        : "",
    [keys, scene, dots],
  );
  if (!shade && !dots) return null;
  const r = 40 / 50.8;
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <rect x={r} y={r} width={30 - r} height={44 - 2 * r} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        {shade && (
          <>
            <rect width={30} height={44} fill="#7e243e" opacity=".22" />
            <g fill="#30ffc0" opacity=".36">
              {Array.from(keys).map((k) =>
                maps[scene][k]?.map(([x, y], i) =>
                  k === "H" ? (
                    <polygon
                      key={k + i}
                      transform={`translate(${x} ${y})`}
                      points={houndBoundary}
                    />
                  ) : (
                    <circle
                      key={k + i}
                      cx={x}
                      cy={y}
                      r={diameters[k] / 50.8 + exclusionRadius}
                    />
                  ),
                ),
              )}
            </g>
          </>
        )}
        {dots && (
          <g className="rush-dots" strokeLinecap="round" fill="none">
            <path d={outline} stroke="#052c35" strokeWidth=".39" />
            <path d={outline} stroke="#defff4" strokeWidth=".23" />
          </g>
        )}
      </g>
      <path
        d="M18 0V44"
        stroke="white"
        strokeDasharray=".5 .24"
        strokeWidth=".11"
      />
      {mode === 1 && (
        <path
          d="M11 0V44"
          stroke="#9cffe8"
          strokeDasharray=".4 .18"
          strokeWidth=".13"
        />
      )}
    </>
  );
}
function Push({ scene }: { scene: string }) {
  const opening = scene === "enemy";
  const before = opening ? maps.deploy : maps.escape;
  return (
    <>
      {Array.from(opening ? "TADCWQR" : enemy).map((k) => {
        const i = Math.floor(before[k].length / 2);
        const a = before[k][i],
          b = maps[scene][k][i];
        const via = opening && k === "W" ? scout[i] : a;
        const len = Math.hypot(b[0] - via[0], b[1] - via[1]);
        const trim = (halfWidth(k) / 50.8 + 0.12) / len;
        return (
          <g key={k}>
            {via !== a && <Arrow a={a} b={via} tone="#c46910" />}
            <Arrow
              a={via}
              b={b.map((v, j) => v + (via[j] - v) * trim)}
              tone={red}
            />
          </g>
        );
      })}
    </>
  );
}
function Diagram({ scene, full = false }: { scene: string; full?: boolean }) {
  const { mode, dots, shade } = useContext(Screen);
  const example = mode === 2 && (dots || shade);
  const board: Record<string, number[][]> = example
    ? { ...maps[scene], N: rearDrop(maps[scene]) }
    : maps[scene];
  const units = Object.keys(board).filter((k) => board[k].length);
  const rush = scene === "enemy" || scene === "reply";
  const pins = units
    .filter((k) => full || stages[scene][3].includes(k))
    .map((key) => {
      const row = board[key],
        i = key === "P" ? 10 : key === "T" ? 0 : Math.floor(row.length / 2);
      const [x, y] = row[i];
      return {
        name: example && key === "N" ? "Possible Allarus drop" : names[key],
        code: key,
        enemy: enemy.includes(key) || (example && key === "N"),
        x: x / 0.0375,
        y: y / 0.0375,
      };
    });
  const avoid = units.flatMap((k) =>
    board[k].map(([x, y]) => ({
      cx: x / 0.0375,
      cy: y / 0.0375,
      w: diameters[k] / 25.4 / 0.0375,
      h: diameters[k] / 25.4 / 0.0375,
    })),
  );
  if (scene === "enemy")
    avoid.push({ cx: 20.45 / 0.0375, cy: 15.85 / 0.0375, w: 136, h: 136 });
  if (scene === "strike")
    avoid.push({ cx: 29.75 / 0.0375, cy: 11.1 / 0.0375, w: 65, h: 130 });
  return (
    <svg
      role="img"
      aria-label={stages[scene][1]}
      viewBox="0 0 60 44"
      style={{ display: "block", width: "100%" }}
    >
      <g transform="translate(60 0) rotate(90)">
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
      <Denial scene={scene} />
      {(scene === "enemy" || scene === "squeeze") && <Push scene={scene} />}
      {scene === "first" && (
        <>
          <Arrow a={[14.8, 3.5]} b={[17.9, 3.5]} />
          <Arrow a={[8.8, 41.75]} b={[13.5, 41.75]} />
        </>
      )}
      {rush && (
        <>
          <path
            d="M43.35 13.55L33 14.25 30.5 14.5"
            fill="none"
            stroke="white"
            strokeWidth=".68"
          />
          <path
            d="M43.35 13.55L33 14.25 30.5 14.5"
            fill="none"
            stroke={red}
            strokeWidth=".4"
          />
          <Arrow tone={red} a={[30.5, 14.5]} b={[29.75, 16.25]} />
          <Arrow tone={red} a={[46.75, 25]} b={[34.1, 24.35]} />
        </>
      )}
      {scene === "enemy" && <Mark x={20.45} y={15.85} r={65 / 25.4} cross />}
      {scene === "escape" && (
        <>
          <Arrow a={[10, 20.5]} b={[12.2, 18.6]} />
          <Arrow a={[13.75, 17.25]} b={[15.75, 13.55]} />
          <Mark x={17} y={11.25} r={2.95} color={mint} />
        </>
      )}
      {scene === "strike" && (
        <>
          <Arrow a={[13.75, 17.25]} b={[17.9, 16.35]} />
          <Arrow a={[11.6, 21.4]} b={[19.4, 21.6]} />
          <Arrow a={[29.75, 8.6]} b={[29.75, 14.95]} />
        </>
      )}
      {scene === "squeeze" && (
        <>
          <Mark x={21.5} y={21.6} r={50 / 25.4} cross />
          <Mark x={21.7} y={26.4} r={50 / 25.4} cross />
        </>
      )}
      {scene === "flip" && <Mark x={42.6} y={35.9} r={5.95} color={mint} />}
      {units.map((k) => (
        <g key={k}>
          {board[k].map(([x, y], i) => (
            <ellipse
              key={i}
              cx={x}
              cy={y}
              rx={halfWidth(k) / 50.8}
              ry={diameters[k] / 50.8}
              fill={
                example && k === "N"
                  ? "#ffb169"
                  : k === focus[scene]
                    ? "#fff"
                    : enemy.includes(k)
                      ? "#ffb169"
                      : "#78edcf"
              }
              strokeDasharray={example && k === "N" ? ".29 .15" : undefined}
              stroke="#112330"
              strokeWidth=".12"
            />
          ))}
        </g>
      ))}
      <g transform="scale(.0375)">
        <UnitLabels
          passive
          pins={pins}
          avoid={avoid}
          height={44 / 0.0375}
          selected={focus[scene]}
          choose={() => {}}
        />
      </g>
    </svg>
  );
}
function Picture({
  scene,
  expand,
}: {
  scene: string;
  expand: (s: string) => void;
}) {
  const [time, title, caption] = stages[scene];
  return (
    <div className="rush-frame">
      <button
        className="rush-map"
        aria-label={"Enlarge " + title}
        onClick={() => expand(scene)}
      >
        <Diagram scene={scene} />
        <span>↗</span>
      </button>
      <div className="rush-text">
        <small>{time}</small>
        <h3>{title}</h3>
        <p>{caption}</p>
      </div>
    </div>
  );
}
export default function Tracks() {
  const [scene, setScene] = useState("deploy"),
    [second, setSecond] = useState(true);
  const [mode, setMode] = useState(0);
  const [dots, setDots] = useState(true);
  const [shade, setShade] = useState(true);
  const controls = (
    <div className="rush-toggles">
      <label>
        <input
          type="checkbox"
          checked={dots}
          onChange={(e) => setDots(e.target.checked)}
        />
        Dotted screen lines
      </label>
      <label>
        <input
          type="checkbox"
          checked={shade}
          onChange={(e) => setShade(e.target.checked)}
        />
        Shading
      </label>
    </div>
  );
  const modal = useRef<HTMLDialogElement>(null);
  function expand(id: string) {
    setScene(id);
    modal.current?.showModal();
  }
  return (
    <Screen.Provider value={{ mode, dots, shade }}>
      <section className="rush" id="tracks">
        <div className="rush-shade">
          <strong>Deep Strike · 40 mm Allarus</strong>
          {modes.map((m, i) => (
            <button
              key={m}
              aria-pressed={mode === i}
              onClick={() => setMode(i)}
            >
              {m}
            </button>
          ))}
          {controls}
          <p>
            {dots &&
              "Dots trace each unit’s 8″ exclusion zone for the centre of a 40 mm Allarus base. "}
            {shade && "Green blocks the drop. "}
            {dots || shade
              ? [
                  "The entire 18″ deployment zone is covered.",
                  "Nurglings and Flesh Hounds alone close the first 11″.",
                  "The three dashed orange bases show where Allarus could land 8.33″ behind Sloppity.",
                ][mode]
              : "Overlay hidden."}
          </p>
        </div>
        <div className="rush-start">
          <Picture scene="deploy" expand={expand} />
          <div className="rush-orders">
            <small>One deployment · two turn orders</small>
            <h2>He rushes centre either way.</h2>
            <p>
              Put the Great Unclean One at <strong>(13.75, 17.25)</strong> and
              Be’lakor at <strong>(10, 20.5)</strong>. Use Wreathed. Leave the
              lower end of your natural clear for the Great Unclean One.
            </p>
            <p>
              <strong>625 points in Deep Strike.</strong> Skarbrand and the led
              Bloodcrushers. The Witchseekers get their Scout move. Hide the
              Screamers until the Sisters commit.
            </p>
            <p>
              <strong>Nurglings guard Sloppity’s back.</strong> Remove them and
              three Allarus fit 8.33″ behind his unit. Toggle “Without
              Nurglings” to see the drop. Keep them here while he can redeploy.
              The Hounds cover the lower edge.
            </p>
            <p>
              <strong>Flesh Hounds</strong> · Point the long axes up the board.
              Set the five centres at{" "}
              {maps.deploy.H.map((p) => "(" + p.join(", ") + ")").join(" · ")}.
            </p>
            <p>
              Blue starts left. Measure base centres from the left and top edges
              in inches. Tap any picture for all unit names.
            </p>
          </div>
        </div>
        <div className="rush-switch">
          {["I go first", "He goes first"].map((s, i) => (
            <button
              key={s}
              aria-pressed={second === !!i}
              onClick={() => setSecond(!!i)}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="rush-columns">
          {[
            ["first", "reply", "strike"],
            ["enemy", "escape", "squeeze", "flip"],
          ].map((ids, i) => (
            <div
              className={second === !!i ? "rush-active" : "rush-other"}
              key={i}
            >
              <h2>{i ? "He goes first" : "I go first"}</h2>
              {ids.map((id) => (
                <Picture key={id} scene={id} expand={expand} />
              ))}
              {!i && (
                <div className="rush-text rush-audit">
                  <small>He goes first · movement check</small>
                  <h3>How hard is he pushing?</h3>
                  <p>
                    This stress test gives him strong Advances on both turns.
                    Distances show the longest move in each unit. The orange
                    arrow shows the Scout move. The Caladius takes to the skies
                    both turns and gives up normal shooting on the first.
                  </p>
                  <table>
                    <thead>
                      <tr>
                        <th>Custodes</th>
                        <th>Turn one</th>
                        <th>Turn two</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from("XYTADWQRC").map((k) => {
                        const length = (a: number[][], b: number[][]) =>
                          Math.max(
                            ...a.map(([x, y], i) =>
                              Math.hypot(x - b[i][0], y - b[i][1]),
                            ),
                          ).toFixed(2) + "″";
                        return (
                          <tr key={k}>
                            <td>{names[k]}</td>
                            <td>
                              {k === "X"
                                ? "14.79″"
                                : k === "W"
                                  ? length(maps.deploy.W, scout) +
                                    " + " +
                                    length(scout, maps.enemy.W)
                                  : length(maps.deploy[k], maps.enemy[k])}
                            </td>
                            <td>{length(maps.escape[k], maps.squeeze[k])}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p>
                    Both tracks assume no casualties so you can see the full
                    threat. The map keeps pre-charge positions for the last
                    landing check.
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="rush-conditions">
          <p>
            <strong>Why I’d keep the Nurglings back.</strong> A forward screen
            can spoil one Telemon landing, but he can charge it. Purge gives him
            3 VP for one or more kills on his turn. Saving them denies 3 only if
            they were his only kill. The trade is real. An extra triangle still
            held at his turn two Command phase is worth 4 VP.
          </p>
          <p>
            <strong>If the walk is blocked,</strong> check the whole 130 mm
            landing before his turn ends. Spend 1 CP on The Realm of Chaos only
            if the Great Unclean One is unengaged and can return safely next
            Movement phase. Otherwise hold back to countercharge.
          </p>
          <p>
            <strong>Recheck both reserves.</strong> If he goes first, the near
            triangle is crowded. Keep Skarbrand off it. Test every Bloodcrusher
            base after his charges. His natural can earn you 5 VP at your next
            Command phase if you still hold it. If you go first, skip
            Skarbrand’s upper drop if the Allarus have moved closer than shown.
          </p>
          <p>
            The Achillus takes a 14.79″ route with a 6″ Advance. The Telemon
            moves 14.77″ with a 5″ Advance and 1 CP for Unstoppable Momentum.
            These are movement examples before casualties. Measure the Caladius
            from its actual Frame at the table.
          </p>
          <a href="#fights">Nurglings and Skarbrand odds ↓</a> ·{" "}
          <a href={mission}>Purge scoring ↗</a> ·{" "}
          <a href={warp}>Realm of Chaos and Warp Rifts ↗</a> ·{" "}
          <a href={golden}>Custodes rules ↗</a> ·{" "}
          <a href={core}>Movement and control ↗</a> ·{" "}
          <a href={gdm}>Layout A ↗</a>
        </div>
        <dialog className="rush-modal" ref={modal}>
          <div>
            <strong>{stages[scene][1]}</strong>
            <button onClick={() => modal.current?.close()}>Close ×</button>
          </div>
          {controls}
          <div className="rush-large">
            <Diagram scene={scene} full />
          </div>
          <p>{stages[scene][2]}</p>
        </dialog>
      </section>
    </Screen.Provider>
  );
}
