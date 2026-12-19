import { useRef, useState } from "react";
import positions from "./positions.json";
import { centreRush } from "./rush.mjs";
import { diameters } from "./Ranges";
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
  Q: "Home Prosecutors",
  R: "Screening Prosecutors",
};
const enemy = "XYTADCWQR";
const stages: Record<string, [string, string, string, string]> = {
  deploy: [
    "Before the roll",
    "Close the left edge",
    "Line up the Nurglings 5.5″ from the left, at 8.5″, 11.8″ and 15.1″ from the top. String the Flesh Hounds up from home. Keep three touching it. Together they deny the shaded strip to a single 40 mm Allarus.",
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
    "The Telemon takes both triangles. The Achillus is 12.29″ from your Great Unclean One. Both dreads are within 18″ of Be’lakor, so Wreathed won’t stop their shots. Check the upper Allarus before choosing Skarbrand’s drop.",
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
    "Assume he takes both triangles",
    "The Telemon straddles both. The Achillus backs it up on the far one. The crossed circle shows why I’d skip the double hold now. You’d leave the Great Unclean One just 5.57″ from the Achillus and 9.75″ from the Telemon before his second turn.",
    "GPBXYTNH",
  ],
  escape: [
    "My turn one",
    "Walk sideways onto your natural",
    "Move Sloppity’s unit up first. Walk the Great Unclean One 6.82″ to (17, 11.25), still 9.96″ from the Achillus. Move Be’lakor into his old spot. Keep the CP. Give up 3 VP now and make him come off centre to fight you.",
    "GPBXYLSNH",
  ],
  flip: [
    "My turn two · after his second push",
    "Take the near triangle without a charge",
    "He’s pushed the Achillus and upper Allarus closer. If Be’lakor is free, fly him 8.89″ onto the near triangle and drop Skarbrand beside him in Shadow. Their OC 10 beats a lone intact Telemon’s 6. The Great Unclean One loses Wreathed here. Stay on the footprint if a charge would lose it.",
    "GPBXKYTANH",
  ],
};
const focus: Record<string, string> = {
  deploy: "N",
  first: "P",
  reply: "Y",
  strike: "K",
  enemy: "Y",
  escape: "G",
  flip: "K",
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
function Diagram({ scene, full = false }: { scene: string; full?: boolean }) {
  const board = maps[scene];
  const units = Object.keys(board).filter((k) => board[k].length);
  const rush = scene === "enemy" || scene === "reply";
  const pins = units
    .filter((k) => full || stages[scene][3].includes(k))
    .map((key) => {
      const row = board[key],
        i = key === "P" ? 10 : key === "T" ? 0 : Math.floor(row.length / 2);
      const [x, y] = row[i];
      return {
        name: names[key],
        code: key,
        enemy: enemy.includes(key),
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
      {/* Conservative area of denied 40 mm base centres, clipped to legal board edges. */}
      <rect
        x={40 / 50.8}
        y={40 / 50.8}
        width={11 - 40 / 50.8}
        height={44 - 80 / 50.8}
        fill="#4df4bf"
        fillOpacity=".18"
        stroke="#a4ffe1"
        strokeWidth=".13"
        strokeDasharray=".4 .18"
      />
      {scene === "deploy" && (
        <Mark x={3} y={12} r={40 / 50.8} color="#ffbb7a" />
      )}
      {scene === "first" && (
        <>
          <Arrow a={[14.8, 3.5]} b={[17.9, 3.5]} />
          <Arrow a={[15.5, 41.75]} b={[20, 41.75]} />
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
      {scene === "flip" && (
        <>
          <Arrow a={[13.75, 17.25]} b={[19.7, 20.6]} />
          <Mark x={21.7} y={26.4} r={2.37} color={mint} />
        </>
      )}
      {units.map((k) => (
        <g key={k}>
          {board[k].map(([x, y], i) => (
            <ellipse
              key={i}
              cx={x}
              cy={y}
              rx={
                ({ H: 35.5, C: 95 } as Record<string, number>)[k] / 50.8 ||
                diameters[k] / 50.8
              }
              ry={diameters[k] / 50.8}
              fill={
                k === focus[scene]
                  ? "#fff"
                  : enemy.includes(k)
                    ? "#ffb169"
                    : "#78edcf"
              }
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
  const modal = useRef<HTMLDialogElement>(null);
  function expand(id: string) {
    setScene(id);
    modal.current?.showModal();
  }
  return (
    <section className="rush" id="tracks">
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
            <strong>Keep both units back while he can redeploy.</strong> The
            shaded 11″ stays closed even when your monsters leave. Without
            Nurglings a lone Allarus could land in the orange ring at (3, 12).
            Home itself scores you no primary.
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
          ["enemy", "escape", "flip"],
        ].map((ids, i) => (
          <div
            className={second === !!i ? "rush-active" : "rush-other"}
            key={i}
          >
            <h2>{i ? "He goes first" : "I go first"}</h2>
            {ids.map((id) => (
              <Picture key={id} scene={id} expand={expand} />
            ))}
          </div>
        ))}
      </div>
      <div className="rush-conditions">
        <p>
          <strong>Why I’d keep the Nurglings back.</strong> A forward screen can
          spoil one Telemon landing, but he can charge it. Purge gives him 3 VP
          for one or more kills on his turn. Saving them denies 3 only if they
          were his only kill. The trade is real. An extra triangle still held at
          his turn two Command phase is worth 4 VP.
        </p>
        <p>
          <strong>If the walk is blocked,</strong> check the whole 130 mm
          landing before his turn ends. Spend 1 CP on The Realm of Chaos only if
          the Great Unclean One is unengaged and can return safely next Movement
          phase. Otherwise hold back to countercharge.
        </p>
        <p>
          <strong>Check the final landing.</strong> Be’lakor at (21.50, 21.60)
          puts Skarbrand at (21.70, 26.40) wholly in Shadow, 6.58″ from the
          Telemon. Check the wall and both bases on the triangle. If the upper
          drop or this one closes, keep the Bloodcrushers for an open flank.
        </p>
        <p>
          The Achillus takes a 14.79″ route with a 6″ Advance. The Telemon moves
          14.77″ with a 5″ Advance and 1 CP for Unstoppable Momentum. Both
          examples assume the screen survives and no other Custodes join the
          near triangle. Recount if they do.
        </p>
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
        <div className="rush-large">
          <Diagram scene={scene} full />
        </div>
        <p>{stages[scene][2]}</p>
      </dialog>
    </section>
  );
}
