// Inches from the top left of the landscape view. Width and depth in mm.
export type Base = [number, number, number, number];
const base = (x: number, y: number, w: number, h = w): Base => [x, y, w, h];
function group(
  x: number,
  y: number,
  w: number,
  n: number,
  cols: number,
  step: number,
) {
  return Array.from({ length: n }, (_, i) =>
    base(x + (i % cols) * step, y + Math.floor(i / cols) * step, w),
  );
}
export type Unit = {
  id: string;
  name: string;
  pts: number;
  b: Base[];
  note: string;
  enemy?: boolean;
};
export const units: Unit[] = [
  {
    id: "N",
    name: "Nurglings",
    pts: 40,
    b: group(17.9, 17.5, 40, 3, 3, 1.72),
    note: "Place early if this lane is open. The left Eightbound must finish Scouts more than 8″ away. OC 0 cannot claim a centre. If crowded out, screen in your zone instead.",
  },
  {
    id: "H",
    name: "Flesh Hounds",
    pts: 80,
    b: Array.from({ length: 5 }, (_, i) => base(6.7 + i * 2, 37.65, 35.5, 60)),
    note: "Hold home for secondary play and screen the back edge. Home earns no Take and Hold primary. Once safe, lift the unengaged pack at the end of their turn.",
  },
  {
    id: "P",
    name: "Plaguebearers + Bilepiper",
    pts: 160,
    b: group(48.7, 37.1, 32, 11, 4, 1.43),
    note: "Start outside the barricade and walk 4.7″ straight up the open side. The Bilepiper gives M6″ and Advance rerolls. Reach the expansion footprint before your next Command phase. Check sticky control at the end of that phase.",
  },
  {
    id: "S",
    name: "Screamers",
    pts: 80,
    b: group(55.1, 38.7, 32, 3, 3, 1.7),
    note: "Trade only if it changes control. Tag the right expansion from its back edge when safe. Stay back if the Forgefiend has a clear shot. Use the ruin to break sight where possible.",
  },
  {
    id: "G",
    name: "Great Unclean One",
    pts: 285,
    b: [base(19.3, 32.7, 130)],
    note: "Endless Gift. Stage in the gap to the left of the centre. Measure 12″ from the base at the end of your Movement phase for Nurgle’s Rot. Do not try to fit through the narrow barricade gap.",
  },
  {
    id: "B",
    name: "Be’lakor",
    pts: 390,
    b: [base(26.1, 37.9, 100)],
    note: "Warlord. Choose Wreathed at round start if the Forgefiends have a lane. It protects Daemon units within 6″ against shots from beyond 18″. Keep a retreat lane behind the near triangle.",
  },
  {
    id: "T",
    name: "Bloodthirster · A’rgath",
    pts: 330,
    b: [base(30.3, 41.65, 120, 92)],
    note: "Keep the great axe behind the first wave. Save 1 CP for Warp Surge if you Advance. Your own Shadow gives 9 strike attacks at S18, rising to 10 near Skarbrand.",
  },
  {
    id: "K",
    name: "Skarbrand",
    pts: 330,
    b: [],
    note: "Deep Strike. Bring him into a cleared Khorne lane on turn two. His +1 attack aura helps the Bloodthirster and the cavalry. He cannot fly.",
  },
  {
    id: "J",
    name: "Bloodcrushers + Skullmaster",
    pts: 295,
    b: [],
    note: "Six riders plus leader in Deep Strike. Check space for seven large ovals before committing. The instrument adds 1 to charge. At full strength roll seven Brass Stampede dice.",
  },
];
const foe = (id: string, name: string, pts: number, b: Base[], note: string) =>
  units.push({ id, name, pts, b, note, enemy: true });
foe(
  "A",
  "Angron",
  350,
  [base(40.8, 11.6, 100)],
  "14″ move plus a 12″ declaration cap. Check the 100 mm landing space. Apoplectic Frenzy is for Berzerkers. Remeasure if he deploys opposite the Great Unclean One.",
);
foe(
  "E1",
  "Eightbound · left",
  125,
  group(19.6, 6.9, 40, 3, 3, 1.75),
  "Scout 6″ then M10″. The Nurglings deny a full direct Scout here. A sideways move can change the charge lane.",
);
foe(
  "E2",
  "Eightbound · right",
  125,
  group(44.8, 13, 40, 3, 3, 1.8),
  "Scout 6″ then M10″. This wing can threaten your Plaguebearers. Check the route after Scouts before stepping out.",
);
foe(
  "X1",
  "Glaive Slaughterbound + Exalted",
  260,
  [base(31.1, 3.2, 50), ...group(33.1, 3.2, 40, 3, 3, 1.8)],
  "Three Exalted with the enhanced leader. No Scout. Scorn the Witch can protect this unit against charge mortals for 1 CP.",
);
foe(
  "X2",
  "Exalted Eightbound",
  135,
  group(39.5, 3.5, 40, 3, 3, 1.8),
  "Three unled Exalted. Confirm whether these start in Deep Strike before setting up your rear screen.",
);
foe(
  "L1",
  "Slaughterbound · left",
  90,
  [base(14.6, 5.7, 50)],
  "Solo character. Track separately from the regular Eightbound.",
);
foe(
  "L2",
  "Slaughterbound · right",
  90,
  [base(56.6, 12.5, 50)],
  "Solo character. Watch for a second charge into the expansion.",
);
foe(
  "R",
  "Rhino + Khârn’s squad",
  375,
  [base(3, 4.4, 80, 120)],
  "Assumed embarked. Rhino 80, Khârn 115 and ten Berzerkers 180. Hull estimated at 80 × 120 mm. Measure disembarkation and Advance separately.",
);
foe(
  "F1",
  "Forgefiend · left",
  155,
  [base(9.1, 4.2, 120, 92)],
  "Two Hades autocannons and one ectoplasma cannon. Check the left firing lane before exposing Be’lakor.",
);
foe(
  "F2",
  "Forgefiend · right",
  155,
  [base(55.5, 3.8, 120, 92)],
  "Same loadout. Check sight around the home ruin and toward your expansion.",
);
foe(
  "M",
  "Goremongers",
  70,
  group(33.25, 18.6, 32, 8, 4, 1.45),
  "Infiltrators. Check their reactive move before finishing a move nearby. If they block the Nurgling spot, redeploy the screen legally.",
);
foe(
  "D",
  "Jakhals",
  65,
  [...group(46, 6.4, 28.5, 9, 5, 1.35), base(51.6, 7.95, 40)],
  "Ten models including the Dishonoured. They guard the backfield and close off Deep Strike space.",
);
export const steps = [
  {
    title: "Deployment",
    focus: "N",
    headline: "Deny the left Scout lane",
    body: "Place Nurglings first if legal. Put Hounds on home, then the right wing. Wait for Angron before placing the monsters. If he lines up left, pull back from the front lip.",
    moves: {},
  },
  {
    title: "You go first",
    focus: "B",
    headline: "Touch one centre for 3 VP",
    body: "Only take this line if the return charge is manageable. Fly Be’lakor onto the near triangle, stage the GUO to his left and keep the axe back. Walk the Plaguebearers onto the expansion and keep Screamers back.",
    moves: {
      B: [29.5, 28.85],
      G: [21.1, 28.8],
      P: [48.7, 32.4],
    },
  },
  {
    title: "They rush",
    focus: "A",
    headline: "Let Angron show his hand",
    body: "Example after their movement, before charges. The right Eightbound used a 5″ Scout and a 7.4″ move. Check the gap to your infantry. Resolve charges and casualties before choosing a counterattack.",
    moves: { A: [40.6, 24.9], E2: [44.8, 25.4] },
  },
  {
    title: "Your reply",
    focus: "T",
    headline: "Keep the countercharge open",
    body: "If Angron stayed here and your screen survived, fly Be’lakor toward centre and bring the axe up behind him. Check the charge path before committing. If Angron made contact instead, target him with Rot if within 12″ and reassess from his real base.",
    moves: {
      A: [40.6, 24.9],
      E2: [44.8, 25.4],
      B: [29.5, 28.85],
      T: [33.2, 32.8],
    },
  },
  {
    title: "On the line",
    focus: "G",
    headline: "Protect the monsters in the deep left corner",
    body: "Use this setup before the first-turn roll if he crowds the line. Put the big bases behind home, clear of the 14″ step. Leave the right wing deep. The Nurglings are an optional sacrifice to limit Scouts. You give up an easy turn-one centre in exchange for a counterattack.",
    moves: {
      A: [40.8, 14 - 100 / 50.8],
      E1: [9, 8 - 40 / 50.8],
      E2: [48.7, 14 - 40 / 50.8],
      R: [3, 8 - 120 / 50.8],
      F1: [9, 2.6],
      L1: [14.8, 8 - 50 / 50.8],
      L2: [56.6, 14 - 50 / 50.8],
      X1: [31.2, 14 - 50 / 50.8],
      X2: [19.6, 8 - 40 / 50.8],
      B: [8.35, 41.7],
      G: [3.1, 41.25],
      T: [13.8, 41.9],
      S: [55.2, 43.15],
    },
  },
  {
    title: "Predicted setup",
    focus: "A",
    headline: "Two gun lanes, one central counterattack",
    body: "From your edge, expect a Forgefiend on each wing. Regular Eightbound threaten both approaches. The Rhino and Angron can use opposite ends of the central ruins. Confirm the Goremongers before placing Nurglings. These positions are a forecast based on games using both detachments.",
    moves: {
      F1: [9, 3.4], F2: [55.6, 3],
      R: [32.5, 4.1], A: [40.8, 6.9],
      E1: [19.6, 6.9], E2: [45, 13],
      X1: [31.25, 12.8], X2: [20, 2.4],
      L1: [14.6, 5.7], L2: [56.6, 12.5],
      B: [8.35, 41.7], G: [3.1, 41.25], T: [13.8, 41.9], S: [55.2,43.15],
    },
  },
] as {
  title: string;
  focus: string;
  headline: string;
  body: string;
  moves: Record<string, number[]>;
}[];
export function at(u: Unit, i: number): Base[] {
  if (i === 4 || i === 5) {
    if (u.id === "N") return group(46, 25, 40, 3, 3, 3.4);
    if (u.id === "P") return group(46, 41.8, 32, 11, 6, 1.38);
    if (u.id === "H")
      return Array.from({ length: 5 }, (_, j) =>
        base(5.85 + j * 1.50, 38.40, 35.5, 60),
      );
  }
  const to = steps[i].moves[u.id];
  return to
    ? u.b.map(([x, y, w, h]) =>
        base(x + to[0] - u.b[0][0], y + to[1] - u.b[0][1], w, h),
      )
    : u.b;
}

// Open-ground gap between the closest two bases, with a rectangular Rhino hull.
export function closest(a: string, b: string, step: number, targetStep = step) {
  const bases = (id: string) =>
    at(
      units.find((u) => u.id === id)!,
      id === b ? targetStep : step,
    );
  let best = Infinity;
  for (const [x, y, w, h] of bases(a))
    for (const [X, Y, W, H] of bases(b)) {
      let d = 0;
      for (let i = 0; i <= 180; i++) {
        const c = Math.cos((i * Math.PI) / 360),
          s = Math.sin((i * Math.PI) / 360);
        const support = (key: string, width: number, height: number) =>
          (key === "R"
            ? width * c + height * s
            : Math.hypot(width * c, height * s)) / 50.8;
        d = Math.max(
          d,
          Math.abs(X - x) * c +
            Math.abs(Y - y) * s -
            support(a, w, h) -
            support(b, W, H),
        );
      }
      best = Math.min(best, d);
    }
  return best;
}

// Lower bound to ANY point of the opposing zone. A circle enclosing each
// oval slightly overstates enemy reach. Distances are measured to base edges.
export function lineGap(id: string, step: number) {
  const u = units.find((u) => u.id === id)!;
  return Math.min(
    ...at(u, step).map(
      ([x, y, w, h]) =>
        Math.min(y - 8, Math.hypot(Math.max(0, 30 - x), y - 14)) -
        Math.max(w, h) / 50.8,
    ),
  );
}
export function odds(
  distance: number,
  move: number,
  bonus: number,
  reroll: boolean,
  advance = false,
) {
  let total = 0;
  for (let d = 1; d <= 6; d++) {
    const gap = distance - move - (advance ? d : 0);
    let wins = 0;
    for (let i = 1; i <= 6; i++)
      for (let j = 1; j <= 6; j++)
        if (gap <= 12 + 1e-8 && i + j + bonus >= gap - 1e-8) wins++;
    const p = wins / 36;
    total += reroll ? p * (2 - p) : p;
  }
  return total / 6;
}
