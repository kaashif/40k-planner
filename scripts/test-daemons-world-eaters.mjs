// Run with Node 22.18+ or node --experimental-strip-types.
import {
  units,
  at,
  steps,
  closest,
  odds,
  lineGap,
} from "../app/matchups/daemons-world-eaters/board.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
const dist = ([x, y, w, h], [a, b, W, H]) => {
  let best = -Infinity;
  for (let i = 0; i <= 180; i++) {
    const c = Math.cos((i * Math.PI) / 360),
      s = Math.sin((i * Math.PI) / 360);
    best = Math.max(
      best,
      Math.abs(x - a) * c +
        Math.abs(y - b) * s -
        (Math.hypot(w * c, h * s) + Math.hypot(W * c, H * s)) / 50.8,
    );
  }
  return best;
};
test("lists and reserves", () => {
  for (const enemy of [false, true])
    assert.equal(
      units.filter((u) => !!u.enemy === enemy).reduce((n, u) => n + u.pts, 0),
      enemy ? 1995 : 1990,
    );
  assert.equal(
    units.filter((u) => !u.b.length).reduce((n, u) => n + u.pts, 0),
    625,
  );
});
for (const [i, step] of steps.entries())
  test(step.title, () => {
    const seen = [];
    for (const u of units) {
      const bases = at(u, i);
      for (const p of bases) {
        const [x, y, w, h] = p,
          r = w / 50.8,
          s = h / 50.8;
        assert(x >= r && x + r <= 60 && y >= s && y + s - 1e-8 <= 44, u.id);
        if (!i || i === 4) {
          if (u.id === "N" || u.id === "M") {
            const dy = u.enemy ? 44 - y : y,
              dx = u.enemy ? 60 - x : x;
            assert(
              dy - r > 16 && Math.hypot(Math.max(0, 30 - dx), dy - 14) - r > 8,
              u.id,
            );
            for (const e of units)
              if (!!e.enemy !== !!u.enemy)
                for (const q of at(e, i))
                  assert(dist(p, q) > 8, u.id + " vs " + e.id);
          } else
            assert(
              u.enemy
                ? y + s - 1e-8 <= (x - r >= 30 - 1e-8 ? 14 : 8)
                : y - s >= (x + r <= 30 ? 30 : 36),
              u.id,
            );
        }
        for (const [key, q] of seen)
          assert(dist(p, q) >= 0, key + " overlaps " + u.id);
        seen.push([u.id, p]);
        if (bases.length > 1) {
          const gaps = bases.filter((q) => p !== q).map((q) => dist(p, q));
          assert(Math.min(...gaps) <= 2 && Math.max(...gaps) <= 9, u.id);
        }
      }
    }
  });
test("opening movement budgets and charge thresholds", () => {
  for (const [step, key, limit] of [
    [1, "B", 10],
    [1, "G", 7],
    [1, "P", 6],
    [2, "A", 14],
    [2, "E2", 16],
    [3, "T", 10],
  ]) {
    const u = units.find((v) => v.id === key),
      [x, y] = u.b[0],
      [a, b] = at(u, step)[0];
    assert(Math.hypot(x - a, y - b) <= limit, key);
  }
  assert(closest("E1", "N", 0) > 9 && closest("E1", "N", 0) < 9.1);
  assert(closest("A", "P", 2) > 12);
  assert.equal(Math.ceil(closest("E2", "P", 2)), 11);
});
test("declaration cap, full re-roll, D6 Advance and line distances", () => {
  const near = (n, k) => assert(Math.abs(n - k) < 1e-7);
  near(odds(26, 14, 1, false), 3 / 36);
  near(odds(26.01, 14, 1, true), 0);
  near(odds(28, 16, 0, false), 1 / 36);
  near(odds(28, 16, 1, true), 1 - (33 / 36) ** 2);
  near(odds(29, 11, 1, false, true), 3 / 216);
  for (const k of "GBT") assert(lineGap(k, 4) > 29);
  for (const k of "HS") assert(lineGap(k, 4) > 28);
  assert(lineGap("P", 4) > 27 && lineGap("P", 4) < 28);
});
test("every possible Scout endpoint that could reach P is inside the Nurgling exclusion", () => {
  const n = at(
      units.find((u) => u.id === "N"),
      4,
    ),
    p = at(
      units.find((u) => u.id === "P"),
      4,
    );
  const r = 40 / 50.8,
    limit = 22 + r + 32 / 50.8,
    top = 14 + 6 - r;
  // Intersect the reachable y strip with each target model’s charge disk.
  // Bound the intersection by a rectangle, covered by the three 8″ exclusion disks.
  const y0 = Math.min(...p.map((q) => q[1])) - limit;
  assert(n.every((q) => q[1] === 25));
  const dx = Math.sqrt(
    limit ** 2 - (Math.min(...p.map((q) => q[1])) - top) ** 2,
  );
  const xs = p.map((q) => q[0]);
  const furthest = Math.max(
    n[0][0] - Math.min(...xs) + dx,
    Math.max(...xs) + dx - n[2][0],
    (n[1][0] - n[0][0]) / 2,
    (n[2][0] - n[1][0]) / 2,
  );
  assert(Math.hypot(furthest, 25 - y0) < 8 + 2 * r);
});
