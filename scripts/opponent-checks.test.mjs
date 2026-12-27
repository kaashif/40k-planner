import test from "node:test";
import assert from "node:assert/strict";
import { assess, roster } from "./opponent-checks.mjs";

test("the two actual lists call for different Nurgling drops", () => {
  const c = assess(roster("custodes"));
  assert.equal(c.order, "Nurglings last");
  assert.deepEqual(c.scouts, ["Witchseekers ×5 7″"]);
  const w = assess(roster("world-eaters"));
  assert.equal(w.order, "Contest the lane early");
  assert.deepEqual(w.infiltrators, ["Goremongers"]);
  assert.deepEqual(w.scouts, ["Eightbound · left 6″", "Eightbound · right 6″"]);
});
test("switch on the actual list, not faction, and flag missing model rules", () => {
  const list = roster("world-eaters");
  list.units = list.units.filter((u) => u.id !== "M");
  assert.equal(assess(list).order, "Nurglings last");
  list.units.push({ name: "Unknown", models: [{ scout: 6 }, {}] });
  assert.deepEqual(assess(list).unknown, ["Unknown"]);
  assert.equal(assess(list).order, "Confirm pregame abilities");
});
test("every model in an attached group needs Scout", () => {
  const u = {
    name: "Led unit",
    infiltrates: false,
    models: [{ scout: 6 }, { scout: 0 }],
  };
  assert.deepEqual(assess({ units: [u] }).scouts, []);
  u.models[1].scout = 8;
  assert.deepEqual(assess({ units: [u] }).scouts, ["Led unit 6″"]);
  assert.equal(
    assess({ units: [u], complete: false }).order,
    "Confirm pregame abilities",
  );
});

import {
  chargeReach,
  chargeReport,
  chargeTable,
  chargeTest,
  threatReport,
} from "./opponent-checks.mjs";

const telemon = assess(roster("custodes")).rows.find((u) => u.id === "telemon");
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-10, a + " differs from " + b);

test("9+ charge is below likely even with a full reroll. 8+ with the reroll crosses it", () => {
  const profile = { ...telemon, advanceCharge: false };
  const nine = chargeTest(19, profile);
  assert.deepEqual(nine.dice, [9]);
  near(nine.withoutChargeReroll, 10 / 36);
  near(nine.probability, 1 - (26 / 36) ** 2);
  assert.ok(nine.probability < 0.5);
  const eight = chargeTest(18, profile);
  near(eight.probability, 1 - (21 / 36) ** 2);
  assert.ok(eight.probability > 0.5);
  assert.equal(
    chargeTest(22.01, { ...profile, chargeBonus: 3 }).probability,
    0,
  );
});
test("reroll the charge at the rolled Advance distance, never the combined 3D6", () => {
  const t = chargeTest(18.6, telemon);
  assert.deepEqual(t.dice, [8, 7, 6, 5, 4, 3]);
  near(
    t.probability,
    1 - [21, 15, 10, 6, 3, 1].reduce((v, f) => v + (f / 36) ** 2, 0) / 6,
  );
  near(t.withoutChargeReroll, 160 / 216);
  const withAdvance = chargeTest(18.6, { ...telemon, rerollAdvance: true });
  near(withAdvance.probability, 0.9464163237311386);
  assert.deepEqual(chargeTest(25.67, telemon).dice, [
    null,
    null,
    null,
    12,
    11,
    10,
  ]);
});
test("use actual markers before zone and exclude reserves. Never charge twice for one reroll", () => {
  const list = assess(roster("custodes"));
  const m = {
    enemyZoneGaps: { G: 2.1 },
    enemyGaps: { "custodes:telemon": { G: 18.6 } },
    enemyReserves: ["custodes:achillus"],
  };
  const t = threatReport(list, m);
  assert.ok(!t.some((x) => x.id === "achillus"));
  assert.deepEqual(
    t.filter((x) => x.id === "telemon").map((x) => [x.cp, x.likely]),
    [
      [0, false],
      [1, true],
    ],
  );
  assert.ok(t.filter((x) => x.id === "telemon").every((x) => x.gap === 18.6));
  assert.deepEqual(
    t.filter((x) => x.id === "witchseekers").map((x) => [x.cp, x.rerollCharge]),
    [
      [0, false],
      [1, true],
    ],
  );
  assert.ok(
    !t.some((x) => x.id === "witchseekers" && x.mode.includes("Advance")),
  );
  assert.ok(
    !threatReport(list, m, 0.97).some((x) => x.id === "telemon" && x.likely),
  );
});
test("unexpected or incomplete rules keep a deployment provisional", () => {
  const list = roster("custodes");
  assert.equal(assess(list).missingRules.length, 1);
  list.rulesReview.confirmed = true;
  assert.deepEqual(assess(list).missingRules, []);
  delete list.rulesReview.stratagems;
  delete list.units[0].rerollCharge;
  delete list.units[1].advanceCharge;
  const missing = assess(list).missingRules.join(" ");
  for (const field of ["stratagems", "rerollCharge", "advanceCharge"])
    assert.ok(missing.includes(field));
});

test("CP budget and reroll restrictions remove unavailable branches", () => {
  const list = assess(roster("custodes"));
  const gaps = { enemyZoneGaps: { G: 16 }, enemyGaps: {}, enemyReserves: [] };
  const zero = threatReport(list, gaps, 0.5, 0);
  assert.ok(zero.every((t) => t.cp === 0));
  assert.equal(zero.find((t) => t.id === "telemon").rerollCharge, true);
  assert.equal(zero.find((t) => t.id === "witchseekers").rerollCharge, false);
  list.rows.find((u) => u.id === "witchseekers").commandReroll = false;
  assert.ok(
    !threatReport(list, gaps).some(
      (t) => t.id === "witchseekers" && t.rerollCharge,
    ),
  );
});

test("charge reach reports the last possible gap and inclusive 20%, 50%, 80% cutoffs", () => {
  const advance = chargeReach(telemon);
  assert.deepEqual(advance, { max: 28, p20: 24, p50: 22, p80: 20 });
  assert.deepEqual(chargeReach({ ...telemon, advanceCharge: false }), {
    max: 22,
    p20: 20,
    p50: 18,
    p80: 17,
  });
  const noReroll = { ...telemon, rerollCharge: false };
  near(chargeTest(21, noReroll).probability, 0.5);
  assert.equal(chargeReach(noReroll).p50, 21);
  for (const u of [
    telemon,
    noReroll,
    { ...telemon, chargeBonus: 2, rerollAdvance: true, extraMove: 3 },
  ]) {
    const reach = chargeReach(u);
    assert.ok(chargeTest(reach.max, u).probability > 0);
    assert.equal(chargeTest(reach.max + 0.01, u).probability, 0);
    for (const p of [20, 50, 80]) {
      const gap = reach["p" + p];
      assert.ok(chargeTest(gap, u).probability + 1e-10 >= p / 100);
      assert.ok(chargeTest(gap + 0.01, u).probability < p / 100);
    }
  }
});

test("range table keeps unreachable attackers, respects CP and counts Scout only once", () => {
  const list = assess(roster("custodes"));
  const m = {
    enemyZoneGaps: { G: 40 },
    enemyGaps: {},
    enemyReserves: ["custodes:achillus"],
  };
  const { ranges, threats } = chargeReport(list, m, 0.5, 0);
  assert.equal(threats.length, 0);
  assert.ok(ranges.every((r) => r.cp === 0 && r.id !== "achillus"));
  assert.equal(ranges.find((r) => r.id === "witchseekers").reach.max, 26);
  m.afterScout = { "custodes:witchseekers": { G: 33 } };
  const scout = chargeReport(list, m, 0.5, 0).ranges.find(
    (r) => r.id === "witchseekers",
  );
  assert.equal(scout.reach.max, 19);
  assert.equal(scout.gaps.G, 33);
  assert.match(chargeTable(ranges), /Max \| 20% \| 50% \| 80%/);
});
