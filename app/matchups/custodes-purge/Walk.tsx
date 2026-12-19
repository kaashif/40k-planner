import { core, warp, gdm, gw, mission } from "./roster";
import positions from "./positions.json";

const radius = 65 / 25.4;
const [start, end] = [positions[5], positions[6]].map((b) => {
  const [y, x] = b.G![0];
  return [60 - x, y];
});
function Detail({ zoom = false }: { zoom?: boolean }) {
  const [x, y] = end;
  return (
    <svg
      viewBox={zoom ? "17 12.45 7.1 7.1" : "8 10 23.5 14.5"}
      role="img"
      aria-label={
        zoom
          ? "Close-up of the two small overlaps with the terrain footprints"
          : "Walking route from the deployment area over the light barricade to the two objectives"
      }
      style={{ width: "100%", display: "block", borderRadius: 8 }}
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
      <circle
        cx={x}
        cy={y}
        r={radius}
        fill="#008d782b"
        stroke="#025d53"
        strokeWidth={zoom ? 0.044 : 0.085}
      />
      <circle cx={x} cy={y} r=".086" fill="#025d53" />
      {zoom ? (
        <g fontSize=".29" textAnchor="middle" fill="white" fontWeight={700}>
          <rect
            x="17.25"
            y="12.55"
            width="3.6"
            height=".55"
            rx=".07"
            fill="#093d42"
          />
          <text x="19.05" y="12.94">
            Natural · 0.39″
          </text>
          <rect
            x="20.55"
            y="18.72"
            width="3.37"
            height=".55"
            rx=".07"
            fill="#093d42"
          />
          <text x="22.235" y="19.1">
            Centre · 0.30″
          </text>
          <path
            d="M19.04 12.36V13.68H24 M22.33 19.35L22.01 17.49L24.02 17.14"
            fill="none"
            stroke="#d02c63"
            strokeWidth=".035"
            strokeDasharray=".1 .065"
          />
          <g stroke="#d02c63" strokeWidth=".053" fill="none">
            <circle cx="20.45" cy="13.5" r=".37" />
            <circle cx="22.12" cy="17.58" r=".38" />
          </g>
          <text x="20.45" y="15.38" fill="#093d42">
            130 mm base
          </text>
        </g>
      ) : (
        <g>
          <circle
            cx={start[0]}
            cy={start[1]}
            r={radius}
            stroke="white"
            strokeDasharray=".28 .18"
            strokeWidth=".09"
            fill="#0d203d69"
          />
          <path
            d="M13.75 17.25 L20.45 15.85 M19.83 15.66 L20.45 15.85 L19.95 16.28"
            stroke="#eb286a"
            strokeWidth=".14"
            fill="none"
          />
          <circle
            cx="29.5"
            cy="14.25"
            r={30 / 25.4}
            stroke="#502814"
            strokeWidth=".08"
            fill="#f6a75b"
          />
          <path
            d="M23 15.4L28.33 14.46"
            stroke="#802e0d"
            strokeWidth=".09"
            strokeDasharray=".2 .12"
          />
          {(
            [
              [13.45, 18.25, 4.65, "Start here"],
              [16.68, 15.78, 2.65, "6.84″"],
              [25.55, 14.3, 2.65, "5.45″"],
              [29.5, 12.5, 3.8, "Achillus"],
              [22.5, 11.4, 5.6, "Your natural"],
              [26.35, 21.5, 5.9, "Near centre"],
              [20.15, 14.7, 6.55, "Great Unclean One"],
            ] as const
          ).map(([a, b, w, label]) => (
            <g key={label}>
              <rect
                x={a - w / 2}
                y={b - 0.5}
                width={w}
                height={1}
                rx=".13"
                fill="#10212f"
              />
              <text
                x={a}
                y={b + 0.2}
                textAnchor="middle"
                fontSize=".59"
                fontWeight={700}
                fill="#fff"
              >
                {label}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
export default function Walk({ choose }: { choose: (i: number) => void }) {
  return (
    <article id="guo" style={{ gridColumn: "1 / -1", scrollMarginTop: 12 }}>
      <small>Layout A · Going second</small>
      <h2>Walk onto the natural and the near centre</h2>
      <p>
        Start the Great Unclean One on the table if the 130 mm base fits this
        gap. The footprints come within 3.46″ of each other. The base is 5.12″
        across. Its OC 5 counts on both objectives. Check each total separately.
        Before deployment, test the base against both actual corners and the
        walls. There is only about 0.11″ of wall clearance in the terrain data.
      </p>
      <div className="hp-walk">
        <div>
          <Detail />
          <p>
            From your short edge and the top long edge, blue on the left,
            measure to the base centre. Start at <b>(13.75″, 17.25″)</b>. Move
            6.70″ forward and 1.40″ towards the top in a straight line to{" "}
            <b>(20.45″, 15.85″)</b>. The 6.84″ move crosses a light barricade.
            If that section is dense and over 2″ high, remeasure the path.
          </p>
        </div>
        <div>
          <Detail zoom />
          <p>
            The rings mark the overlaps. Dashed lines trace the measured edges.
            Measure to the terrain footprints. There is no extra 3″ around them.
            The numbers use the layout polygons, so check the mats themselves.
          </p>
        </div>
      </div>
      <div className="hp-tabs">
        {["Show deployment", "Show turn one", "Show reserve fallback"].map(
          (label, i) => (
            <button
              key={label}
              onClick={() => {
                choose(5 + i);
                document.getElementById("board")?.scrollIntoView();
              }}
            >
              {label} ↑
            </button>
          ),
        )}
      </div>
      <h3>He went first and screened the landing</h3>
      <p>
        The illustrated Achillus rolled at least 5 to Advance. At 5.45″ from
        your destination it blocks both the usual drop beyond 8″ and Denizens
        beyond 6″. You can still walk there if you stay outside 2″ of enemies
        for the entire move. Move Be’lakor up 1.75″ afterwards to restore
        Wreathed. The dread is already inside 18″. If it has support and you
        cannot survive the countercharge, take the natural with Plaguebearers
        and keep the monster back.
      </p>
      <p>
        If you go second with the Great Unclean One in reserve, your opponent
        gets two moves before your second turn. Check again after both. The
        example fallback at (21.30″, 22.35″) is 7.79″ from that same dread and
        takes centre with a qualifying 6″ drop. If that also closes, use a safe
        flank or wait until turn three. Shooting away a screen comes too late
        for that turn’s arrivals.
      </p>
      <p>
        Holding both uncontested on turn one scores 3 VP for centre. Keep both
        through your next Command phase and score 10 more, then 3 for centre if
        you still hold it at turn end.
      </p>
      <p>
        <a href={core}>Core rules 13.06 and 14.02 FAQ</a> ·{" "}
        <a href={warp + "Great-Unclean-One"}>Great Unclean One</a> ·{" "}
        <a href={warp}>Warp Rifts and Denizens</a> ·{" "}
        <a href={mission}>Scoring</a> · <a href={gdm}>GDMissions</a> ·{" "}
        <a href={gw}>Event Companion p.12</a> ·{" "}
        <a href="https://rapidingress.com/terrain-data-11e.js">
          Terrain polygons
        </a>
      </p>
    </article>
  );
}
