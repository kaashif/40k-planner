// Positions use [distance from upper long edge, distance from enemy short edge].
export function walkingOptions(positions) {
  const [, , , , , deploy, walk] = positions;
  // Move the three inside files around the corner so contact survives small mat offsets.
  const plaguebearers = walk.P.map(([y, x], i) =>
    i >= 2 && i <= 4 ? [[6.45, 8, 9.55][i - 2], 41.1] : [y, x],
  );
  const hold = { ...deploy, P: plaguebearers, N: walk.N, S: walk.S };
  const take = { ...hold, G: walk.G, B: walk.B };
  const pressure = {
    ...hold,
    X: [[13.95, 25.45]],
    T: [
      [16.5, 22.4],
      [18, 21.5],
      [19.75, 21.5],
    ],
  };
  const counter = { ...take, X: walk.X, K: [[4.9, 30.5]] };
  const screened = {
    ...counter,
    A: [
      [2, 23.5],
      [3.9, 23.5],
      [5.8, 23.5],
    ],
    K: [[21.55, 38.25]],
  };
  return [hold, take, pressure, counter, screened];
}
