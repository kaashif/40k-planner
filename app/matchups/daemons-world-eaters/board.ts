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
    note: "Contest this lane early if Goremongers can take it. Otherwise wait for the Eightbound. The left Eightbound must finish Scouts more than 8″ away. OC 0 cannot claim a centre. If crowded out, screen in your zone instead.",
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
  "Exalted Eightbound + Slaughterbound (Berzerker Glaive)",
  260,
  [base(31.1, 3.2, 50), ...group(33.1, 3.2, 40, 3, 3, 1.8)],
  "Three Exalted Eightbound with the enhanced leader. No Scout. Scorn the Witch can protect this unit against charge mortals for 1 CP.",
);
foe(
  "X2",
  "Exalted Eightbound",
  135,
  group(39.5, 3.5, 40, 3, 3, 1.8),
  "Three Exalted Eightbound without a leader. Confirm whether these start in Deep Strike before setting up your rear screen.",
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
  "Chaos Rhino with Khârn and Khorne Berzerkers",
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
    body: "Place Nurglings first if Goremongers could deny this lane. Otherwise wait for the Scouts. Put Flesh Hounds on home, then the right wing. Wait for Angron before placing the monsters. If he lines up left, pull back from the front lip.",
    moves: {},
  },
  {
    title: "You go first",
    focus: "B",
    headline: "Touch one centre for 3 VP",
    body: "Only take this line if the return charge is manageable. Fly Be’lakor onto the near triangle, stage the Great Unclean One to his left and keep the Bloodthirster back. Walk the Plaguebearers onto the expansion and keep Screamers back.",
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
    body: "If Angron stayed here and your screen survived, fly Be’lakor toward centre and bring the Bloodthirster up behind him. Check the charge path before committing. If Angron made contact instead, target him with Rot if within 12″ and reassess from his real base.",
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
  {
    title: "My deployment",
    focus: "N",
    headline: "Deny the middle, keep three monsters back",
    body: "Contest the Goremongers early if legal. Without that threat, deploy Nurglings last. The gold bases show your starting positions. Skarbrand and the Skullmaster leading six Bloodcrushers start in Deep Strike. The blue formation is a forecast with Angron and the unled Exalted Eightbound in reserve. Ask which units he actually reserved.",
    moves: {},
  },
  {
    title: "I go first",
    focus: "P",
    headline: "Take only the objectives he leaves open",
    body: "These are two optional scoring moves. Advance the Plaguebearers 7″ onto the back of your natural if they can hold it. If the centre is empty and losing your rear screen is acceptable, fly the Screamers onto the near edge for 3 VP. Keep the monsters back. Check the actual Scout moves first.",
    moves: {},
  },
  {
    title: "He goes first",
    focus: "G",
    headline: "When he fills both lanes, check his home",
    body: "Example after his rush. The Nurglings have gone, the right Eightbound cover your natural, and Goremongers screen the Exalted Eightbound. If his home is empty, use The Realm of Chaos at the end of his turn to return the Great Unclean One there in your Movement phase. Skip the move if he can trap it. Keep Be’lakor and the Bloodthirster together.",
    moves: {},
  },
] as {
  title: string;
  focus: string;
  headline: string;
  body: string;
  moves: Record<string, number[]>;
}[];
// The opening views share one legal starting formation. Coordinates here run
// down from the top edge. The player-facing measurements run up from the bottom.
function openingBases(u: Unit, phase: number): Base[] {
  const rush = phase === 8;
  const first = phase === 7;
  switch (u.id) {
    case "K": case "J": case "A": case "X2": return [];
    case "N": return rush ? [] : group(15.5, 19.75, 40, 3, 3, 3);
    case "H": return Array.from({length:5}, (_,i) => base(5.75 + i*1.55, 37.7, 35.5, 60));
    case "G": return rush ? [base(44, 3.25, 130)] : [base(13.65, 41.32, 130)];
    case "T": return [base(8.55, 42, 120, 92)];
    case "B": return [base(18.5, 41.9, 100)];
    case "S": return first ? [base(29.5,28.9,32),base(31.5,31,32),base(33.5,33.25,32)] : group(31,40.65,32,3,3,3);
    case "P": return [...group(48,first ? 33.75 : 40.75,32,5,5,1.5), ...group(47.25,first ? 35.35 : 42.35,32,6,6,1.5)];
    case "E1": return rush ? group(18.5,19,40,3,3,1.75) : group(19.6,6.9,40,3,3,1.75);
    case "E2": return rush ? group(47.75,28.75,40,3,3,1.75) : group(45,13,40,3,3,1.8);
    case "X1": return rush
      ? [base(27.65,17.5,50),base(25.8,17.4,40),base(26.25,19.2,40),base(27.95,19.5,40)]
      : [base(31.25,12.8,50),...group(33.25,12.8,40,3,3,1.8)];
    case "L1": return [rush ? base(14.4,14.6,50) : base(14.6,5.7,50)];
    case "L2": return [rush ? base(56.65,22.4,50) : base(56.6,12.5,50)];
    case "R": return [rush ? base(36,17.6,80,120) : base(32.5,4.1,80,120)];
    case "F1": return [base(9,rush ? 5.7 : 3.4,120,92)];
    case "F2": return [rush ? base(57.3,14.4,120,92) : base(55.6,3,120,92)];
    case "M": return rush ? group(30.5,24.9,32,8,4,1.46) : u.b;
    case "D": return rush ? [...group(46.75,16.23,28.5,9,5,1.37),base(52.23,17.6,40)] : u.b;
    default: return u.b;
  }
}

export const openingNotes: Record<string,string> = {
  N: "Place the three bases 15½″, 18½″ and 21½″ across, 24¼″ up, if legal. They limit Scouts and Infiltrators. If he places Goremongers first, keep more than 8″ away and screen his shortest approach instead.",
  H: "Keep home and protect the left approach. A charge into the dogs can give him a pile-in or consolidation towards your monsters. Check both ends of the line.",
  G: "Start on the back line. If the Plaguebearers cannot hold your natural, test 53″ across and 8½″ up. If that drop is screened, check his vacated home. Use Nurgle’s Rot within 12″ at the end of your Movement phase.",
  T: "Start with the long side parallel to your edge. Keep him back against a screen. Punish the first valuable unit that reaches your half if his Exalted Eightbound cannot reply for free.",
  B: "Keep the 100 mm base at 18½″ across and 2.1″ up. Wreathed in Shadows can protect all three monsters from distant shooting. Move only for a valuable fight with a safe finish.",
  S: "Screen the rear against Deep Strike. If you spend the unit for the centre, check the 8″ Goremonger reaction, enemy control and which landing space opens behind you.",
  P: "Sloppity Bilepiper gives Move 6″ and an Advance reroll. A 7″ Advance move reaches your natural. Use Infected Outbreak at the end of your Command phase if you still control it.",
  K: "Start in Deep Strike. From round two, use Rapid Ingress at the end of his Movement phase for a move next turn. If you arrive in your own turn, charge from the landing spot.",
  J: "Reserve the Skullmaster with six Bloodcrushers. Test all seven bases before placing Skarbrand. Leave a separate lane for the Bloodthirster.",
  A: "Shown in reserve as a possibility. If Angron starts on the board, check his direct reach and landing space before exposing anything.",
  X2: "This example assumes the unled unit starts in Deep Strike. Keep a rear screen if he confirms it.",
  D: "Expect the Jakhals to secure his home and move forward. Check every base and the Forgefiend before planning the Great Unclean One drop.",
};
export function at(u: Unit, i: number): Base[] {
  if (i >= 6) return openingBases(u, i);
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
