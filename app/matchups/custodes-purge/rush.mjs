// Diagram coordinates in inches from the left and top of the unrotated Layout A.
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
    S: [
      [21, 41.75],
      [19.4, 41.75],
      [21, 40.1],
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
  const first = { ...deploy, ...stage, B: [[11.6, 21.4]], L: [[12.1, 25.65]] };
  const reply = { ...first, ...rush };
  const strike = {
    ...reply,
    G: [[20.45, 15.85]],
    B: [[21.5, 21.6]],
    L: [[13, 24]],
    K: [[29.75, 6.55]],
  };
  const enemy = { ...deploy, ...rush };
  const escape = { ...enemy, ...stage, G: [[17, 11.25]], B: deploy.G };
  const squeeze = {
    ...escape,
    X: [[27.5, 16.25]],
    A: [
      [32, 2],
      [32, 3.9],
      [32, 5.8],
    ],
  };
  const flip = {
    ...squeeze,
    L: [[13, 24]],
    B: [[21.5, 21.6]],
    K: [[21.7, 26.4]],
  };
  return { deploy, first, reply, strike, enemy, escape, squeeze, flip };
}
