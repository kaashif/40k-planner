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
  assert.match(check(brief, file, 6.5).warnings.join(" "), /Scout endpoint open/);
  const moved = edit((ms) =>
    Object.assign(
      ms.find((m) => m.rosterUnitId === "cd-b"),
      { x: 5, y: 56 },
    ),
  );
  assert.match(moved.warnings.join(" "), /outside required aura/);
  assert.doesNotMatch(moved.errors.join(" "), /outside required aura/);
  const outside = edit(ms => {
    ms.find(m => m.rosterUnitId === "cd-g").y = 25;
  });
  assert.match(outside.errors.join(" "), /outside deployment zone/);
  const overlap = edit((ms) =>
    Object.assign(ms[1], { x: ms[0].x, y: ms[0].y, widthMm: 19 }),
  );
  assert.match(overlap.errors.join(" "), /overlaps/);
  assert.match(overlap.errors.join(" "), /base shape or size/);
  const lost = edit((ms) =>
    ms.splice(0, ms.length, ...ms.filter((m) => m.rosterUnitId !== "cd-f")),
  );
  assert.match(lost.warnings.join(" "), /rear screen/);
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
  assert.match(wrongFlank.warnings.join(" "), /Scout endpoint open/);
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


// Exercise all reviewed variants without freezing the tactical choice, die roll,
// aura, opponent response, exact model count on the table or objective score.
for (const [name, letters] of [
  ["world-eaters", "B"],
  ["world-eaters-skarbrand", "B"],
  ["custodes-search", "B"],
  ["custodes-centre", "ABC"],
]) {
  for (const letter of letters) {
    test(name + " " + letter + " respects reserve cap, unit placement and declared moves", (t) => {
      const dir = mkdtempSync(join(tmpdir(), "40k-rules-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const file = "plans/briefs/" + name + ".json";
      const brief = JSON.parse(readFileSync(file, "utf8"));
      execFileSync(process.execPath, [
        "--no-warnings", "scripts/draft.mjs", file, letter, dir,
      ]);
      const plan = join(dir, "planner.json");
      const {errors, routeErrors, measurements: m, threats} = check(file, plan);
      assert.deepEqual(errors, []);
      assert.deepEqual(routeErrors, []);
      assert.ok(m.reservePoints <= brief.reserveCap);
      if (m.heroic) {
        assert.ok(m.heroic.charge <= 12 && m.heroic.endGap <= 2);
        assert.ok(m.heroic.travel <= m.heroic.charge + 0.001);
      }
      if (m.middle) {
        for (const stop of m.middle.stops) {
          assert.ok(stop.advance >= 0 && stop.advance <= 6);
          assert.ok(stop.nextAdvance >= 0 && stop.nextAdvance <= 6);
        }
      }
      for (const threat of threats) {
        assert.ok(threat.probability >= 0 && threat.probability <= 1);
        if (brief.availableCP != null) assert.ok(threat.cp <= brief.availableCP);
      }
      if (name === "custodes-search") {
        // The starting deployment can be legal while the proposed path is blocked.
        delete brief.groups.find(g => g.id === "P").advanceAfterMiddle;
        const temp = join(dir, "unordered.json");
        writeFileSync(temp, JSON.stringify(brief));
        const changed = check(temp, plan);
        assert.deepEqual(changed.errors, []);
        assert.match(changed.routeErrors.join(" "), /cannot complete the specified Advance/);
      }
    });
  }
}
