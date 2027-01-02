// Check a saved planner export. No generator output or cached results are trusted.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { validatePlan } from "../app/planner/plan-files.ts";
import { chargeChance, defaultThreat } from "../app/planner/threat-utils.ts";
import { wingsOf } from "../app/planner/sight.ts";
import { pathToFileURL } from "node:url";
import {
  assess,
  roster,
  chargeReport,
  chargeTable,
  describeThreat,
} from "./opponent-checks.mjs";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
export function check(briefPath, planPath, scoutX) {
  if (!planPath)
    throw Error(
      "Usage: node scripts/check-deployment.mjs BRIEF PLAN [SCOUT_X] [--json] [--strict]",
    );
  const brief = read(briefPath);
  const plan = validatePlan(read(planPath));
  const army = read(brief.army);
  const letter = plan.layoutId.slice(-1).toUpperCase();
  if (
    (brief.layout && brief.layout !== letter) ||
    !["A", "B", "C"].includes(letter) ||
    plan.layoutId !== brief.layoutPrefix + letter.toLowerCase()
  )
    throw Error("Planner layout does not match this brief");
  if (plan.side && plan.side !== "blue")
    throw Error("Check a blue-side deployment");
  if (plan.armyId && plan.armyId !== army.id)
    throw Error("Wrong roster for this plan");
  const layout = read("plans/maps/" + brief.matchup + ".json").layouts.find(
    (l) => l.id === brief.matchup + "-" + letter,
  );
  if (!layout) throw Error("Missing map for " + plan.layoutId);
  const adjustment = brief.adjustments?.[letter];
  for (const g of brief.groups) Object.assign(g, adjustment?.units?.[g.id]);
  const checks = { ...brief.checks, ...adjustment?.checks };
  if (scoutX !== undefined) {
    if (!checks.scoutLane || !Number.isFinite(Number(scoutX)))
      throw Error("Invalid Scout lane");
    checks.scoutLane.x = Number(scoutX);
  }
  const assessment = brief.opposingList
    ? assess(roster(brief.opposingList))
    : null;
  for (const m of plan.markers) {
    const u = army.units.find((u) => u.id === m.rosterUnitId);
    if (m.side === "blue" && u?.wings && !m.wings)
      throw Error("Missing wing profile for " + u.name);
    m.outlines = wingsOf({ ...m, x: m.x / 44, y: m.y / 60 });
  }
  const red = [...plan.markers, ...(plan.deepStrikeMarkers ?? [])].filter(
    (m) => m.side === "red",
  );
  const examples = [];
  for (const drop of checks.exampleDrops ?? []) {
    const u = assessment?.rows.find((u) => u.id === drop.unit);
    const models = u?.models?.flatMap((m) => Array(m.count).fill(m));
    const centres = drop.centres ?? [drop.at];
    if (!models?.length || models.length !== centres.length)
      throw Error(
        "Supply one example position for every model in " + drop.unit,
      );
    const key = assessment.id + ":" + u.id;
    if (red.some((m) => m.rosterUnitId === key)) continue;
    centres.forEach(([x, y], i) =>
      examples.push({
        ...models[i],
        x,
        y,
        angle: drop.angle ?? 0,
        key,
        unit: u.id,
        infiltrates: u.infiltrates,
      }),
    );
  }
  const lane = checks.scoutLane;
  if (lane?.id && lane.offsets) {
    const key = assessment.id + ":" + lane.id;
    const scout = assessment.rows.find((u) => u.id === lane.id);
    if (
      scout?.scout !== lane.move ||
      scout.models?.[0].count !== lane.offsets.length ||
      scout.models[0].widthMm !== lane.baseMm
    )
      throw Error("Scout example differs from the opposing profile");
    const onBoard = plan.markers.filter(
      (m) => m.side === "red" && m.rosterUnitId === key,
    );
    if (onBoard.length) {
      // Measure the actual leading model closest to the requested file.
      const lead = onBoard.sort((a, b) =>
        lane.delta?.[0]
          ? b.x - a.x || Math.abs(a.y - lane.y) - Math.abs(b.y - lane.y)
          : b.y - a.y || Math.abs(a.x - lane.x) - Math.abs(b.x - lane.x),
      )[0];
      lane.x = lead.x;
      lane.y = lead.y;
    } else if (red.some((m) => m.rosterUnitId === key)) {
      delete checks.scoutLane;
    } else {
      for (const [dx, dy] of lane.offsets)
        examples.push({
          ...scout.models[0],
          x: lane.x + dx,
          y: lane.y + dy,
          key,
          unit: lane.id,
        });
    }
  }
  const result = spawnSync("uv", ["run", "scripts/check_geometry.py"], {
    input: JSON.stringify({ army, brief, checks, plan, layout, examples }),
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw Error(result.stderr || "Geometry check failed");
  const report = JSON.parse(result.stdout);
  const metrics = report.measurements;
  if (metrics.heroic) {
    const settings = { ...defaultThreat, move: 0 };
    metrics.heroic.probability = chargeChance(metrics.heroic.charge, settings);
    metrics.heroic.withReroll = chargeChance(
      metrics.heroic.charge,
      settings,
      true,
    );
  }
  report.threshold = brief.likelyCharge ?? 0.5;
  report.rulesPending = assessment?.missingRules.slice() ?? [
    "No opposing roster and rule audit. Supply the actual list.",
  ];
  report.threats = [];
  report.chargeRanges = [];
  if (assessment) {
    metrics.dropOrder = assessment.order;
    if (
      assessment.unknown.length ||
      assessment.missingRules.includes("Confirm full roster and list ID")
    )
      report.rulesPending.push(
        "Incomplete pregame information. " + assessment.unknown.join(", "),
      );
    const rosterKeys = new Set(
      assessment.rows.map((u) => assessment.id + ":" + u.id),
    );
    for (const key of [
      ...Object.keys(metrics.enemyGaps),
      ...metrics.enemyReserves,
    ]) {
      if (!rosterKeys.has(key))
        report.rulesPending.push("Unmatched enemy marker " + key);
    }
    for (const u of assessment.rows) {
      const key = assessment.id + ":" + u.id;
      const markers = red.filter((m) => m.rosterUnitId === key);
      if (u.models && markers.length) {
        const size = (m) =>
          [m.widthMm, m.heightMm].sort((a, b) => a - b).join("x");
        const expected = u.models
          .flatMap((m) => Array(m.count).fill(size(m)))
          .sort();
        if (expected.join() !== markers.map(size).sort().join())
          report.rulesPending.push(
            "Check enemy count and base sizes for " + u.name,
          );
      }
      if (
        u.infiltrates &&
        !metrics.enemyGaps[key] &&
        !metrics.enemyReserves.includes(key)
      )
        report.rulesPending.push(
          "Place infiltrating " + u.name + " to measure charges",
        );
    }
    const charges = chargeReport(
      assessment,
      metrics,
      report.threshold,
      brief.availableCP,
    );
    report.chargeRanges = charges.ranges;
    report.threats = charges.threats;
    const bait = checks.bait;
    for (const t of report.threats)
      t.deliberate =
        t.target === bait?.unit &&
        !!bait.counter &&
        t.id === bait.attacker &&
        (!bait.stage || !!metrics.counterRoute) &&
        (!bait.heroic || !!metrics.heroic);
    const likely = new Map();
    for (const t of report.threats) {
      if (!t.likely) continue;
      const key = t.id + " → " + t.target;
      if (!likely.has(key) || likely.get(key).probability < t.probability)
        likely.set(key, t);
    }
    for (const t of likely.values()) {
      if (t.deliberate) continue;
      report.warnings.push("Likely charge · " + describeThreat(t));
    }
  }
  report.routes = report.routeErrors.length ? "failed" : "no errors reported";
  report.status = report.errors.length
    ? "failed"
    : report.rulesPending.length
      ? "provisional"
      : "checked";
  return report;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  let report;
  try {
    report = check(
      ...process.argv
        .slice(2)
        .filter((x) => !["--json", "--strict"].includes(x)),
    );
  } catch (e) {
    report = {
      status: "failed",
      errors: [e.message],
      warnings: [],
      rulesPending: [],
      threats: [],
      measurements: {},
    };
  }
  if (process.argv.includes("--json"))
    console.log(JSON.stringify(report, null, 2));
  else {
    for (const [key, value] of Object.entries(report.measurements))
      if (!key.startsWith("enemy")) console.log(key, JSON.stringify(value));
    if (report.chargeRanges?.length)
      console.log(chargeTable(report.chargeRanges));
    if (report.threats.length)
      console.log(
        "Open ground per unit, conditional on available CP. Zone uses the closest edge and full Scout. Verify paths, targeting and physical fit.",
      );
    for (const t of report.threats) console.log(describeThreat(t));
    for (const x of report.rulesPending) console.log("RULES PENDING", x);
    for (const e of report.routeErrors ?? []) console.log("ROUTE", e);
    for (const w of report.warnings) console.log("REVIEW", w);
    for (const e of report.errors) console.error("FAIL", e);
    console.log(report.status, "·", report.warnings.length, "review items");
  }
  if (
    report.errors.length ||
    (process.argv.includes("--strict") && (report.rulesPending.length || report.routeErrors?.length))
  )
    process.exitCode = 1;
}
