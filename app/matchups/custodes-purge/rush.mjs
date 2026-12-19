// Diagram coordinates in inches from the left and top of the unrotated Layout A.
const column = (x, y, count = 5, step = 1.55) =>
  Array.from({ length: count }, (_, i) => [
    x,
    Number((y + i * step).toFixed(2)),
  ]);
export const scout = [
  [36.9, 34.85],
  [36.9, 36.4],
  [36.9, 37.95],
  [38.5, 36.55],
  [38.5, 38.1],
];
export function centreRush(start) {
  const deploy = Object.fromEntries(
    Object.entries(start).map(([key, row]) => [
      key,
      row.map(([y, x]) => [60 - x, y]),
    ]),
  );
  // Keep the rear screen in place even when the big bases move.
  deploy.N = [
    [5.5, 8.5],
    [5.5, 11.8],
    [5.5, 15.1],
  ];
  deploy.H = [
    [5, 29.5],
    [7.6, 31.5],
    [9, 34.5],
    [6.25, 36.5],
    [9, 38.5],
  ];
  deploy.Y = [[46.75, 25]];
  deploy.C = [[45.75, 40.75]];
  deploy.S = [
    [8.8, 41.75],
    [7.2, 41.75],
    [7.2, 40.1],
  ];
  const stage = {
    P: [
      [18.55, 3],
      [18.55, 4.5],
      [18.55, 6],
      [16.95, 5.6],
      [15.35, 6.65],
      [16.95, 2.4],
      [16.95, 4],
      [15.35, 2],
      [15.35, 3.55],
      [15.35, 5.1],
      [14, 5.1],
    ],
  };
  const rush = {
    X: [[29.75, 16.25]],
    Y: [[32, 24.25]],
    T: [
      [37.6, 16.5],
      [38.5, 18],
      [38.5, 19.75],
    ],
    A: [
      [38.75, 2],
      [38.75, 3.9],
      [38.75, 5.8],
    ],
  };
  const first = {
    ...deploy,
    ...stage,
    S: deploy.S.map(([x, y]) => [x + 5.5, y]),
    B: [[11.6, 21.4]],
    L: [[12.1, 25.65]],
  };
  const reply = { ...first, ...rush };
  const strike = {
    ...reply,
    G: [[20.45, 15.85]],
    B: [[21.5, 21.6]],
    L: [[13, 24]],
    K: [[29.75, 6.55]],
  };
  // High-roll scenario. Move the Witchseekers through their Scout positions first.
  const enemy = {
    ...deploy,
    X: rush.X,
    Y: rush.Y,
    A: column(31.5, 2, 3, 1.9),
    D: column(32, 28, 3, 1.9),
    T: [
      [33.75, 20.65],
      [35.05, 21.9],
      [36.8, 21.5],
    ],
    W: [...column(27.95, 34.95, 3), [27.6, 39.6], [27.6, 41.25]],
    Q: column(40.5, 3),
    R: column(41.25, 28),
    C: [[31.85, 40.5]],
  };
  const escape = { ...enemy, ...stage, G: [[17, 11.25]], B: deploy.G };
  const squeeze = {
    ...escape,
    X: [[21.65, 15.35]],
    T: [
      [25.3, 18.5],
      [26.95, 18.3],
      [28.6, 18.1],
    ],
    Y: [[25.3, 21.9]],
    A: [
      [24.75, 1.15],
      [24.75, 4.65],
      [24.75, 6.35],
    ],
    D: column(21, 27, 3, 1.75),
    W: column(16.1, 35.5),
    C: [[23.9, 40.95]],
    Q: column(29, 3),
    R: column(30, 28),
  };
  // Preserve pre-charge positions for the landing check. Recheck after fights.
  const flip = {
    ...squeeze,
    J: [
      [40.35, 32],
      [40.35, 35.9],
      [42.6, 32],
      [44.85, 32],
      [42.6, 35.9],
      [44.85, 35.9],
      [42.6, 39.8],
    ],
  };
  return { deploy, first, reply, strike, enemy, escape, squeeze, flip };
}

// A hypothetical landing behind Sloppity, measured from his base centre.
export function rearDrop(board) {
  const [x, y] = board.P[10];
  return column(x - 9.75, y, 3, 2);
}
