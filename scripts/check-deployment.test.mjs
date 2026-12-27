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
