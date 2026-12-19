export const routeCaption: Record<number, string> = {
  8: "Move the inner three Plaguebearers forward. Withdraw the Nurglings only if free. Hold the monsters.",
  9: "Follow the green arrow over the light barricade. The dashed circle marks the starting base.",
  10: "The dashed circle is the exposed alternative. Compare the dread’s charge after its normal move.",
  11: "Skarbrand charges down from the top edge. Leave the Great Unclean One on both objectives.",
  12: "The Allarus block the upper landing. The arrow shows the alternative charge from the near triangle.",
};
const metrics: Record<number, string[]> = {
  5: ["625 pts in reserve", "26.09″ to Achillus", "0.91% first-turn charge¹"],
  8: [
    "3 models on natural",
    "4.75″ Nurgling retreat",
    "Keep 625 pts off table",
  ],
  9: ["6.84″ walk", "5.34″ to Be’lakor", "3 VP at turn end"],
  10: ["Hold back · 9+", "Walk forward · 3+", "Dread after normal move"],
  11: ["6.20″ gap", "7+ · 58.3%", "82.6% with reroll"],
  12: ["7.50″ gap", "8+ · 41.7%", "66.0% with reroll"],
};
const choices = [5, 8, 9, 10, 11, 12];
export function ChoiceStrip({
  step,
  select,
  steps,
}: {
  step: number;
  select: (i: number) => void;
  steps: string[][];
}) {
  return (
    <div className="hp-choices">
      <div className="hp-choice-title">
        <div>
          <small>Detailed board · alternative positions</small>
          <h2>Test other deployments and threat ranges.</h2>
        </div>
        <p>
          These independent examples use the lower Scout screen and a deeper
          Telemon. The <a href="#tracks">two rush tracks above</a> use the rear
          screen.
        </p>
      </div>
      <div className="hp-branches">
        {choices.map((i, j) => (
          <button key={i} onClick={() => select(i)} aria-pressed={step === i}>
            <span>
              {
                [
                  "Before the roll",
                  "Turn one",
                  "Turn one",
                  "Turn one",
                  "Turn two",
                  "Turn two",
                ][j]
              }
            </span>
            {steps[i][0]}
          </button>
        ))}
      </div>
      {metrics[step] ? (
        <div className="hp-metrics">
          {metrics[step].map((t) => (
            <strong key={t}>{t}</strong>
          ))}
          {step === 5 && (
            <span>
              ¹ Against the Great Unclean One with Dread Host, a charge reroll
              and no Advance reroll.
            </span>
          )}
        </div>
      ) : (
        <p>
          Alternative view · {steps[step][0]}. Choose Deployment to return to
          the walking plan.
        </p>
      )}
    </div>
  );
}
const green = "#037360",
  red = "#ad2848",
  amber = "#88490f";
function Arrow({
  x,
  y,
  u,
  v,
  color = green,
}: {
  x: number;
  y: number;
  u: number;
  v: number;
  color?: string;
}) {
  const length = Math.hypot(u - x, v - y);
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${(Math.atan2(v - y, u - x) * 180) / Math.PI})`}
    >
      <line x2={length - 0.5} stroke="white" strokeWidth=".48" />
      <line x2={length - 0.5} stroke={color} strokeWidth=".29" />
      <path
        d={`M${length} 0l-1.05 -.6v1.2Z`}
        fill={color}
        stroke="white"
        strokeWidth=".075"
      />
    </g>
  );
}
function Note({
  x,
  y,
  label,
  flip,
  color = green,
}: {
  x: number;
  y: number;
  label: string;
  flip: boolean;
  color?: string;
}) {
  const width = label.length * 0.49 + 0.85;
  return (
    <g transform={`translate(${x} ${y}) rotate(${flip ? 180 : 0})`}>
      <rect
        x={-width / 2}
        y="-.73"
        width={width}
        height="1.46"
        rx=".25"
        fill={color}
        stroke="white"
        strokeWidth=".055"
      />
      <text
        y=".3"
        textAnchor="middle"
        fontWeight={700}
        fontSize=".89"
        fill="white"
      >
        {label}
      </text>
    </g>
  );
}
export function RouteMarks({ step, flip }: { step: number; flip: boolean }) {
  return (
    <g
      pointerEvents="none"
      transform={flip ? "translate(60 44) rotate(180)" : undefined}
    >
      {step === 8 && (
        <>
          <Arrow x={15.25} y={6.55} u={18.35} v={7.7} />
          <Arrow x={32.75} y={34.5} u={28.9} v={34.5} />
          <Arrow x={15.5} y={41.75} u={20.2} v={41.75} />
          <Note flip={flip} x={22.35} y={8} label="Natural" />
          <Note flip={flip} x={31} y={32.8} label="4.75″" />
          <Note flip={flip} x={17.25} y={40.25} label="5.50″" />
        </>
      )}
      {step === 9 && (
        <>
          <circle
            cx="13.75"
            cy="17.25"
            r={65 / 25.4}
            fill="#06867722"
            stroke={green}
            strokeDasharray=".38 .15"
            strokeWidth=".16"
          />
          <Arrow x={13.75} y={17.25} u={17.95} v={16.37} />
          <Note flip={flip} x={15.4} y={15.1} label="6.84″" />
          <Note flip={flip} x={22.45} y={8} label="Natural" />
          <Note flip={flip} x={26.7} y={23} label="Centre" />
        </>
      )}
      {step === 10 && (
        <>
          <circle
            cx="20.45"
            cy="15.85"
            r={65 / 25.4}
            fill="#dc264129"
            stroke={red}
            strokeWidth=".16"
            strokeDasharray=".45 .2"
          />
          <Arrow x={43.35} y={13.55} u={35.8} v={13.91} color={amber} />
          <path
            d="M33.4 14.1L23 15.5M33.8 15L16.1 18.2"
            stroke={red}
            strokeDasharray=".33 .19"
            strokeWidth=".13"
          />
          <Note flip={flip} x={20.45} y={15.85} label="3+" color={red} />
          <Note flip={flip} x={20} y={19.2} label="Hold · 9+" />
        </>
      )}
      {step === 11 && (
        <>
          <Arrow x={29.5} y={7.1} u={29.5} v={12.97} />
          <Note flip={flip} x={32.35} y={10.25} label="7+" />
        </>
      )}
      {step === 12 && (
        <>
          <circle
            cx="29.5"
            cy="4.9"
            r={50 / 25.4}
            fill="#ac315536"
            stroke={red}
            strokeWidth=".15"
            strokeDasharray=".4 .17"
          />
          <path
            stroke={red}
            strokeWidth=".22"
            d="M28.36 3.76l2.28 2.28M30.64 3.76l-2.28 2.28M31.5 4.9L35.7 5.8"
          />
          <Note flip={flip} x={28.55} y={9.25} label="Blocked" color={red} />
          <Arrow x={23.35} y={20.05} u={28.5} v={15.2} />
          <Note flip={flip} x={27.55} y={19.3} label="8+" />
        </>
      )}
    </g>
  );
}
