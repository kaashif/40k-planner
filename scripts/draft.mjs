import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve, join } from "node:path";
import { stageArmy } from "../app/planner/army-utils.ts";
import { validatePlan } from "../app/planner/plan-files.ts";
import { coherencyIssues } from "../app/planner/planner-utils.ts";
import { check } from "./check-deployment.mjs";
import {
  assess,
  roster,
  checklist,
  describeThreat,
  chargeTable,
  threatReport,
} from "./opponent-checks.mjs";
import { samples, wingsOf } from "../app/planner/sight.ts";

const [file, letter, dir, scoutX] = process.argv.slice(2);
if (!file || !dir || !/^([ABC])$/.test(letter))
  throw Error(
    "Usage: node scripts/draft.mjs plans/briefs/custodes.json A OUTPUT_DIR",
  );
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const brief = read(file);
if (brief.layout && brief.layout !== letter)
  throw Error("This brief is scoped to layout " + brief.layout);
if (brief.opposingList) brief.assessment = assess(roster(brief.opposingList));
if (brief.formation === "compactMelee") {
  const rows = Array.from({ length: 45 }, (_, i) => [i + 1, i + 1]);
  const probe = {
    enemyGaps: {},
    enemyReserves: [],
    enemyZoneGaps: Object.fromEntries(rows),
  };
  const likely = threatReport(
    brief.assessment,
    probe,
    brief.likelyCharge,
    brief.availableCP,
  ).filter((t) => t.likely);
  brief.safeGap = Math.max(0, ...likely.map((t) => t.gap));
}
const adjustment = brief.adjustments?.[letter];
if (adjustment) {
  Object.assign(brief.branches, adjustment.branches);
  if (adjustment.checks)
    brief.checks = { ...brief.checks, ...adjustment.checks };
  brief.intent += " " + adjustment.reason;
  for (const group of brief.groups) {
    Object.assign(group, adjustment.units?.[group.id]);
    if (group.link === null) delete group.link;
  }
}
if (scoutX !== undefined) {
  if (!brief.checks?.scoutLane || !Number.isFinite(Number(scoutX)))
    throw Error("Expected Scout lane x in inches on a supported layout");
  brief.checks.scoutLane.x = Number(scoutX);
}
const army = read(brief.army);
const tray = stageArmy(army);
const all = [...tray.markers, ...tray.deepStrikeMarkers];
const assignments = new Map();
for (const g of brief.groups) {
  const unit = army.units.find((u) => u.label === g.id && !u.attachedTo);
  if (!unit) throw Error("Missing unit " + g.id);
  const members = army.units.filter((u) => (u.attachedTo ?? u.id) === unit.id);
  const models = all.filter((m) => m.unitId === unit.id);
  const first = models[0];
  if (
    models.some(
      (m) => m.widthMm !== first.widthMm || m.heightMm !== first.heightMm,
    )
  )
    throw Error("Mixed bases need manual deployment");
  Object.assign(g, {
    name: members.map((u) => u.name).join(" + "),
    models: models.length,
    // Python uses board-aligned diameters. The exported planner uses the
    // original base dimensions with its own rotation.
    base:
      Math.abs(g.angle) % 180 === 90
        ? [first.heightMm, first.widthMm]
        : [first.widthMm, first.heightMm],
    points: members.reduce((n, u) => n + u.points, 0),
    move: Math.min(...members.map((u) => u.movementInches)),
  });
  if (first.widthMm !== first.heightMm && (g.angle ?? 0) % 90) {
    if (!g.setup || brief.formation === "compactMelee")
      throw Error("Use quarter turns for automatic oval formations");
    g.baseAngle = g.angle;
  }
  if (first.wings) {
    const origin = {
      ...first,
      x: 0,
      y: 0,
      wings: { ...first.wings, angle: first.wings.angle + (g.angle ?? 0) },
    };
    g.wings = wingsOf(origin);
    g.samples = samples(origin).map((s) => s.p);
  }
  assignments.set(g.id, models);
}
if ([...assignments.values()].flat().length !== all.length)
  throw Error("Incomplete roster");
const out = resolve(dir);
const run = spawnSync(
  "uv",
  ["run", "scripts/draft-deployment.py", letter, out],
  { input: JSON.stringify(brief), stdio: ["pipe", "inherit", "inherit"] },
);
if (run.error) throw run.error;
if (run.status) process.exit(run.status);
const draft = read(join(out, "deployment.json"));
const plan = {
  schemaVersion: 1,
  armyId: army.id,
  layoutId: brief.layoutPrefix + letter.toLowerCase(),
  name: brief.name + " " + letter,
  intent: brief.intent,
  side: "blue",
  markers: [],
  deepStrikeMarkers: [],
};
for (const g of draft.groups) {
  assignments.get(g.id).forEach((m, i) => {
    const [x, y] = g.reserve ? [m.x * 44, m.y * 60] : g.centres[i];
    if (g.angle) {
      m.angle = g.angle;
      if (m.wings)
        m.wings.angle = ((m.wings.angle + g.angle + 540) % 360) - 180;
    }
    (g.reserve ? plan.deepStrikeMarkers : plan.markers).push({ ...m, x, y });
  });
}
validatePlan(plan);
if (
  coherencyIssues(plan.markers.map((m) => ({ ...m, x: m.x / 44, y: m.y / 60 })))
    .size
)
  throw Error("Incoherent formation");
writeFileSync(join(out, "planner.json"), JSON.stringify(plan, null, 2) + "\n");
const report = check(file, join(out, "planner.json"), scoutX);
writeFileSync(join(out, "checks.json"), JSON.stringify(report, null, 2) + "\n");
if (report.errors.length || report.routeErrors.length)
  throw Error([...report.errors, ...report.routeErrors].join("\n"));
draft.audit = {
  status: report.status,
  routeErrors: report.routeErrors,
  threshold: report.threshold,
  pending: report.rulesPending,
  scoutLimit: report.measurements.scoutForwardLimit,
  diagonal: report.measurements.diagonalClearance,
  protectedRear: report.measurements.behindDiagonalCovered,
  heroic: report.measurements.heroic,
  middle: report.measurements.middle,
  rearAfterMove: report.measurements.rearAfterMove,
  monsterGaps: report.measurements.monsterGaps,
  homeContacts: report.measurements.homeContacts,
  chargeRanges: report.chargeRanges,
  threats: report.threats.map((t) => ({
    id: t.id,
    mode: t.mode,
    probability: t.probability,
    target: t.target,
    likely: t.likely,
    deliberate: t.deliberate,
    line: describeThreat(t),
  })),
};
writeFileSync(
  join(out, "opponent.md"),
  [
    brief.assessment ? checklist(brief.assessment) : "# Opponent unconfirmed",
    "## Deployment checks · " + report.status,
    ...report.rulesPending.map((s) => "- " + s),
    ...report.routeErrors.map((s) => "- ROUTE " + s),
    ...report.warnings.map((s) => "- " + s),
    "",
    "## Turn-one charge reach",
    "",
    chargeTable(report.chargeRanges),
    "",
    "<details><summary>Target gaps and dice rolls</summary>",
    "",
    "Single-target open-ground estimates. Check legal routes, resource competition and actual positions. A dash means that Advance cannot put the target within reach.",
    ...draft.audit.threats.map((t) => "- " + t.line),
    "",
    "</details>",
    "",
  ].join("\n"),
);
console.log(
  plan.name,
  plan.markers.length,
  "deployed,",
  draft.reservePoints,
  "points in reserve",
);
const template = readFileSync("scripts/draft-view.html", "utf8");
writeFileSync(
  join(out, "index.html"),
  template
    .replace("BOARD_SVG", () =>
      readFileSync(join(out, "deployment.svg"), "utf8"),
    )
    .replace("PLAN_DATA", () => JSON.stringify(plan).replaceAll("<", "\\u003c"))
    .replace("DRAFT_DATA", () =>
      JSON.stringify(draft).replaceAll("<", "\\u003c"),
    ),
);
