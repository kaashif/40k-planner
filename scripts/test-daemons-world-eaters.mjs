// Run with Node 22.18+ or node --experimental-strip-types.
import {
  units,
  at,
  steps,
  odds,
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
  assert(units.filter(u => !u.b.length).reduce((n,u) => n + u.pts, 0) <= 1000);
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
test("opening movement budgets", () => {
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
});
test("declaration cap, full re-roll, D6 Advance", () => {
  const near = (n, k) => assert(Math.abs(n - k) < 1e-7);
  near(odds(26, 14, 1, false), 3 / 36);
  near(odds(26.01, 14, 1, true), 0);
  near(odds(28, 16, 0, false), 1 / 36);
  near(odds(28, 16, 1, true), 1 - (33 / 36) ** 2);
  near(odds(29, 11, 1, false, true), 3 / 216);
});
