import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync, spawnSync } from "node:child_process";
import { check } from "./check-deployment.mjs";

test("validate the exported markers again after an edit", (t) => {
  const out = mkdtempSync(join(tmpdir(), "40k-plan-"));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const brief = "plans/briefs/custodes.json",
    file = join(out, "planner.json");
  execFileSync(process.execPath, [
    "--no-warnings",
    "scripts/draft.mjs",
    brief,
    "A",
    out,
  ]);
  const original = JSON.parse(readFileSync(file, "utf8"));
  function edit(fn) {
    const plan = structuredClone(original);
    fn(plan.markers);
    writeFileSync(file, JSON.stringify(plan));
    return check(brief, file);
  }
  assert.deepEqual(check(brief, file).errors, []);
  const strict = spawnSync(process.execPath, [
    "--no-warnings",
    "scripts/check-deployment.mjs",
    brief,
    file,
    "--json",
    "--strict",
  ]);
  assert.equal(strict.status, 1);
  assert.equal(JSON.parse(strict.stdout).status, "provisional");
  assert.match(check(brief, file, 6.5).errors.join(" "), /Scout endpoint open/);
  const moved = edit((ms) =>
    Object.assign(
      ms.find((m) => m.rosterUnitId === "cd-b"),
      { x: 5, y: 56 },
    ),
  );
  assert.match(moved.errors.join(" "), /outside required aura/);
  const overlap = edit((ms) =>
    Object.assign(ms[1], { x: ms[0].x, y: ms[0].y, widthMm: 19 }),
  );
  assert.match(overlap.errors.join(" "), /overlaps/);
  assert.match(overlap.errors.join(" "), /base shape or size/);
  const lost = edit((ms) =>
    ms.splice(0, ms.length, ...ms.filter((m) => m.rosterUnitId !== "cd-f")),
  );
  assert.match(lost.errors.join(" "), /rear screen/);
  assert.match(lost.errors.join(" "), /0 of 3 models/);
  const wrongFlank = edit((ms) =>
    ms.push({
      side: "red",
      id: 991,
      label: "Witchseeker",
      rosterUnitId: "custodes:witchseekers",
      x: 6.5,
      y: 17.25,
      widthMm: 32,
      heightMm: 32,
    }),
  );
  assert.match(wrongFlank.errors.join(" "), /Scout endpoint open/);
  assert.match(wrongFlank.rulesPending.join(" "), /enemy count/);
  const changed = edit((ms) =>
    ms.push({
      side: "red",
      id: 999,
      label: "Telemon",
      rosterUnitId: "custodes:telemon",
      x: 3,
      y: 5,
      widthMm: 100,
      heightMm: 100,
    }),
  );
  assert.ok(
    !changed.threats.some((t) => t.id === "telemon" && t.target === "G"),
  );
});

test("World Eaters B keeps a melee landing, a guarded home and a two-centre route", (t) => {
  const out = mkdtempSync(join(tmpdir(), "40k-melee-"));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const brief = "plans/briefs/world-eaters.json";
  execFileSync(process.execPath, [
    "--no-warnings",
    "scripts/draft.mjs",
    brief,
    "B",
    out,
  ]);
  const read = (name) => JSON.parse(readFileSync(join(out, name), "utf8"));
  const { errors, measurements: m, threats } = read("checks.json");
  assert.deepEqual(errors, []);
  assert.equal(m.diagonalClearance.G, 0);
  assert.deepEqual(m.homeContacts, { H: 5, R: 5 });
  assert.ok(Object.values(m.monsterGaps).every((g) => g < 2));
  assert.ok(
    m.rearCovered && Object.values(m.rearAfterMove).every((v) => v === null),
  );
  assert.equal(m.heroic.models, 11);
  assert.equal(m.heroic.charge, 4);
  assert.equal(m.heroic.probability, 33 / 36);
  assert.equal(m.middle.finishContacts, 2);
  assert.deepEqual(m.objectiveSearch.byRoll, [0, 0, 0, 0, 0, 1, 1]);
  assert.deepEqual(
    m.middle.stops.map((s) => s.nextAdvance),
    [2, 1, 0, 0],
  );
  const d = read("deployment.json");
  assert.equal(d.groups.find((g) => g.id === "F").visibility.inRange, 0);
  assert.deepEqual(d.checks.homeFire.possible, ["N"]);
  assert.ok(
    d.checks.homeFire.fallbackMinimum > 18 && d.checks.homeFire.gap < 18,
  );
  const rush = threats.find(
    (t) =>
      t.id === "passengers" &&
      t.target === "G" &&
      t.mode === "Advance + charge reroll",
  );
  assert.ok(rush.deliberate && rush.likely && rush.cp === 2);
  assert.deepEqual(rush.dice, [10, 9, 8, 7, 6, 5]);
  assert.ok(
    !threats.some(
      (t) => ["B", "T", "P", "F", "H", "R"].includes(t.target) && t.likely,
    ),
  );
  const plan = read("planner.json");
  const unit = (id) => plan.markers.find((m) => m.rosterUnitId === id);
  unit("cd-g").y -= 0.4;
  unit("cd-h").x += 3;
  unit("cd-t").x += 6;
  const file = join(out, "edited.json");
  writeFileSync(file, JSON.stringify(plan));
  const bad = check(brief, file);
  const issues = bad.errors.join(" ");
  for (const pattern of [
    /crosses home diagonal/,
    /bases on the home edge/,
    /Monster support gap/,
    /Heroic/,
  ])
    assert.match(issues, pattern);
  assert.ok(!bad.threats.some((r) => r.deliberate));
});

test("Skarbrand keeps the Bloodthirster in Rage Embodied on the illustrated Heroic", (t) => {
  const out = mkdtempSync(join(tmpdir(), "40k-skarbrand-"));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const brief = "plans/briefs/world-eaters-skarbrand.json";
  execFileSync(process.execPath, [
    "--no-warnings",
    "scripts/draft.mjs",
    brief,
    "B",
    out,
  ]);
  const read = (name) => JSON.parse(readFileSync(join(out, name), "utf8"));
  const { errors, measurements: m } = read("checks.json");
  assert.deepEqual(errors, []);
  assert.equal(m.reservePoints, 295);
  assert.equal(m.diagonalClearance.G, 0);
  assert.deepEqual(m.homeContacts, { H: 5, R: 5 });
  assert.ok(m.rearCovered);
  assert.equal(m.heroic.charge, 4);
  assert.ok(Math.abs(m.heroic.auraGap - 4.01) < 0.01);
  assert.ok(m.middle.stops.every((s) => s.supportGaps.K <= 6));
  assert.equal(m.middle.finishContacts, 2);
  assert.ok(m.FWalk <= 9 && m.FEndAuraGap > 6);
  const plan = read("planner.json");
  Object.assign(
    plan.markers.find((m) => m.rosterUnitId === "cd-k"),
    { x: 41, y: 40 },
  );
  const file = join(out, "edited.json");
  writeFileSync(file, JSON.stringify(plan));
  assert.match(
    check(brief, file).errors.join(" "),
    /Heroic landing loses K aura/,
  );
});

test("Custodes B keeps the expansion tail in Wreathed once the Bloodthirster moves", (t) => {
  const out = mkdtempSync(join(tmpdir(), "40k-custodes-"));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const brief = "plans/briefs/custodes-search.json";
  execFileSync(process.execPath, [
    "--no-warnings",
    "scripts/draft.mjs",
    brief,
    "B",
    out,
  ]);
  const read = (name) => JSON.parse(readFileSync(join(out, name), "utf8"));
  const { errors, measurements: m, status } = read("checks.json");
  assert.deepEqual(errors, []);
  assert.equal(status, "provisional");
  assert.equal(m.dropOrder, "Nurglings last");
  assert.ok(m.scoutForwardLimit < 4);
  assert.deepEqual(m.homeContacts, { H: 5, R: 5 });
  assert.equal(m.heroic.charge, 4);
  assert.equal(m.PAdvance, 3);
  assert.ok(m.PEndAuraGap <= 6);
  assert.ok(
    m.middle.stops.every((s) => s.supportGaps.B <= 6 && s.supportGaps.T <= 6),
  );
  assert.ok(
    m.rearCovered && Object.values(m.rearAfterMove).every((v) => v === null),
  );
  const fire = read("deployment.json").checks.homeFire;
  assert.deepEqual(fire.possible, ["N"]);
  assert.ok(fire.gap < 18 && fire.fallbackMinimum < 18);
  const html = readFileSync(join(out, "index.html"), "utf8");
  assert.doesNotMatch(html, /Forgefiend|Goremongers|Exalted/);
  const edited = JSON.parse(readFileSync(brief, "utf8"));
  delete edited.groups.find((g) => g.id === "P").advanceAfterMiddle;
  const temp = join(out, "unordered.json");
  writeFileSync(temp, JSON.stringify(edited));
  assert.ok(
    check(temp, join(out, "planner.json")).errors.includes(
      "P cannot complete the specified Advance",
    ),
  );
});

for (const letter of "ABC")
  test(
    "Custodes centre push on " +
      letter +
      " keeps the home L and four monsters on the board",
    (t) => {
      const dir = mkdtempSync(join(tmpdir(), "centre-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const brief = "plans/briefs/custodes-centre.json";
      execFileSync(process.execPath, [
        "--no-warnings",
        "scripts/draft.mjs",
        brief,
        letter,
        dir,
      ]);
      const read = (name) => JSON.parse(readFileSync(join(dir, name), "utf8"));
      const { errors, measurements: m, status, threats } = read("checks.json");
      assert.deepEqual(errors, []);
      assert.equal(status, "provisional");
      assert.equal(m.reservePoints, 295);
      assert.deepEqual(m.homeContacts, { H: 5, R: 5 });
      assert.ok(
        m.rearCovered &&
          Object.values(m.rearAfterMove).every((x) => x === null),
      );
      assert.equal(m.exampleKeys.length, 9);
      assert.ok(m.scoutForwardLimit < 4);
      assert.ok(!threats.some((t) => t.mode.includes("Advance reroll")));
      for (const key of "GBTK") assert.ok(m.auraGaps[key] <= 6);
      const { markers } = read("planner.json");
      assert.equal(markers.length, 30);
      assert.ok(
        markers.every((m) => !m.wings || Math.abs(m.wings.angle) <= 180),
      );
      if (letter === "B") {
        assert.equal(m.PAdvance, 2);
        assert.ok(m.PEndAuraGap <= 6);
        assert.deepEqual(
          m.middle.stops.map((s) => [s.advance, s.contacts]),
          [
            [0, 1],
            [4, 2],
          ],
        );
        assert.ok(
          read("deployment.json").checks.summary.some((x) =>
            x.includes("17.35″"),
          ),
        );
      } else {
        assert.equal(m.PAdvance, 0);
        assert.ok(m.GWalk < 7);
        if (letter === "C") {
          assert.ok(m.scoutForwardLimit < 1);
          assert.deepEqual(m.objectiveSearch.byRoll, [1, 1, 1, 2, 2, 2, 2]);
        }
      }
    },
  );
