import test from "node:test";
import assert from "node:assert/strict";
import { beforeAdvance, outcome, profiles } from "./custodes-guo.mjs";

function near(a, b, tol = 1e-10) {
  assert.ok(Math.abs(a - b) < tol, a + " differs from " + b);
}
test("20 lost wounds kill the GUO. All damage distributions conserve mass", () => {
  near(outcome([...Array(19).fill(0), 1]).dead, 0);
  near(outcome([...Array(20).fill(0), 1]).dead, 1);
  for (const defence of [false, true]) {
    const p = profiles(defence);
    for (const dist of Object.values(p)) {
      near(
        dist.reduce((a, b) => a + b, 0),
        1,
      );
      assert.ok(dist.every((x) => x >= 0));
    }
    near(outcome(p.achillus).mean, (5 * 0.25 * 5 * 2) / 3);
    near(
      outcome(p.telemon).mean,
      (7 * (1 / 6 + ((4 / 6) * 8) / 9) * 0.5 * 4 * 2) / 3,
    );
  }
});
test("shooting defence affects guns only. Weigh shooting even on failed charges", () => {
  const p = profiles(),
    d = profiles(true);
  assert.deepEqual(p.telemon, d.telemon);
  near(outcome(d.tank).mean / outcome(p.tank).mean, 5 / 6, 0.003);
  near(outcome(p.tank).dead, 0.00164, 0.00001);
  near(outcome(p.tank, p.achillusGuns, p.achillus).dead, 0.06286, 0.00001);
  near(outcome(p.tank, p.telemonGuns, p.telemon).dead, 0.14095, 0.00001);
  near(beforeAdvance(p, "achillus").dead, 0.03649, 0.00001);
  near(beforeAdvance(p, "telemon").dead, 0.04166, 0.00001);
  for (const key of ["telemon", "achillus"]) {
    const { dead, charge } = beforeAdvance(p, key);
    assert.ok(dead > charge * outcome(p.tank, p[key + "Guns"], p[key]).dead);
    assert.ok(dead > beforeAdvance(d, key).dead);
  }
});
