export type Pin = {
  code: string;
  name: string;
  x: number;
  y: number;
  enemy: boolean;
  uncertain?: boolean;
};
type Box = { cx: number; cy: number; w: number; h: number };
function overlap(a: Box, b: Box, extra = 5) {
  return (
    Math.abs(a.cx - b.cx) * 2 < a.w + b.w + extra &&
    Math.abs(a.cy - b.cy) * 2 < a.h + b.h + extra
  );
}
// Work in a fixed 1600-unit-wide plane so that resizing never changes a unit's anchor.
function layout(pins: Pin[], height: number, avoid: Box[]) {
  const occupied: Box[] = [];
  const dots = pins.map(({ x, y }) => ({ cx: x, cy: y, w: 32, h: 32 }));
  const clamp = (x: number, w: number, max: number) =>
    Math.max(w / 2 + 6, Math.min(max - w / 2 - 6, x));
  const size = height > 1000 ? 1.28 : 1;
  const rows = pins.map((p) => {
    const words = (p.name + (p.uncertain ? " ?" : "")).split(" ");
    const lines = [""];
    for (const word of words) {
      const i = lines.length - 1;
      if (lines[i].length + word.length > 20 && lines[i].length > 0)
        lines.push(word);
      else lines[i] = (lines[i] + " " + word).trim();
    }
    const lengths = lines.map((l) =>
      Math.ceil(
        size *
          Array.from(l).reduce(
            (n, c) =>
              n +
              ("ijlI ·.,’".includes(c)
                ? 6.5
                : "MWmw".includes(c)
                  ? 19
                  : "ftsr".includes(c)
                    ? 9.4
                    : 13.2),
            0,
          ),
      ),
    );
    const w = Math.max(...lengths) + 24,
      h = (lines.length * 24 + 12) * size;
    return { ...p, lines, lengths, w, h };
  });
  // Place long labels first. Prefer short vertical leaders and keep other bases clear.
  return rows
    .sort((a, b) => b.w * b.h - a.w * a.h)
    .map((row) => {
      const { x, y, w, h } = row;
      let best = { cx: 0, cy: 0, w, h },
        cost = Infinity;
      for (let dy = 0; dy <= height; dy += 20) {
        if (dy > cost + 50) break;
        for (const sign of dy ? [1, -1] : [1]) {
          const cy = clamp(y + dy * sign, h, height);
          for (let dx = 0; dx < Math.min(1600, cost + 60); dx += 28) {
            for (const dir of dx ? [1, -1] : [1]) {
              const cx = clamp(x + dx * dir, w, 1600),
                box = { cx, cy, w, h };
              if (occupied.some((o) => overlap(box, o, 10))) continue;
              const score =
                Math.hypot(cx - x, cy - y) +
                Math.abs(cx - x) * 0.05 +
                dots.filter((d) => overlap(box, d)).length * 500 +
                avoid.filter((d) => overlap(box, d)).length * 55;
              if (score < cost) {
                best = box;
                cost = score;
              }
            }
          }
        }
      }
      occupied.push(best);
      return { ...row, ...best };
    });
}
export function UnitLabels({
  pins,
  height = 900,
  selected,
  choose,
  avoid = [],
  dim = false,
  passive = false,
}: {
  pins: Pin[];
  height?: number;
  selected: string;
  choose: (code: string) => void;
  avoid?: Box[];
  dim?: boolean;
  passive?: boolean;
}) {
  const labels = layout(pins, height, avoid);
  const tone = (enemy: boolean) => (enemy ? "#ffbc7d" : "#80f1d3");
  return (
    <g
      fontFamily="Arial, sans-serif"
      fontWeight={700}
      fontSize={height > 1000 ? 28 : 22}
    >
      {labels.map(({ code, cx, cy, x, y, enemy }, i) => (
        <g key={i} opacity={dim && selected && selected !== code ? 0.45 : 1}>
          <line
            x1={x}
            y1={y}
            x2={cx}
            y2={cy}
            stroke="#08161f"
            strokeWidth={7}
          />
          <line
            x1={x}
            y1={y}
            x2={cx}
            y2={cy}
            stroke={tone(enemy)}
            strokeWidth={3}
          />
        </g>
      ))}
      {labels.map(
        (
          { code, cx, cy, x, y, enemy, lines, lengths, w, h, name, uncertain },
          i,
        ) => (
          <g
            key={i}
            data-unit={code}
            className="unit-callout"
            style={{ cursor: "pointer", pointerEvents: "all" }}
            role={passive ? undefined : "button"}
            tabIndex={passive ? undefined : 0}
            aria-label={name}
            aria-pressed={selected === code}
            onClick={() => choose(code)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                choose(code);
              }
            }}
            opacity={dim && selected && selected !== code ? 0.55 : 1}
          >
            <title>{name + (uncertain ? " · uncertain" : "")}</title>
            <circle
              cx={x}
              cy={y}
              r={selected === code ? 13 : 9}
              fill={tone(enemy)}
              stroke="#0b1623"
              strokeWidth={4}
            />
            <rect
              x={cx - w / 2}
              y={cy - h / 2}
              width={w}
              height={h}
              rx={10}
              stroke={selected === code ? "white" : tone(enemy)}
              fill={selected === code ? tone(enemy) : "#07131cf5"}
              strokeWidth={selected === code ? 4 : 2.5}
            />
            {lines.map((l, j) => (
              <text
                key={j}
                x={cx}
                y={
                  cy +
                  (7 + (j - (lines.length - 1) / 2) * 24) *
                    (height > 1000 ? 1.28 : 1)
                }
                textAnchor="middle"
                fill={selected === code ? "#0a1822" : tone(enemy)}
                textLength={lengths[j]}
                lengthAdjust="spacingAndGlyphs"
              >
                {l}
              </text>
            ))}
          </g>
        ),
      )}
    </g>
  );
}
