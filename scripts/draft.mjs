import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve, join } from "node:path";
import { stageArmy } from "../app/planner/army-utils.ts";
import { validatePlan } from "../app/planner/plan-files.ts";
import { coherencyIssues } from "../app/planner/planner-utils.ts";
import { samples, wingsOf } from "../app/planner/sight.ts";

const [file, letter, dir] = process.argv.slice(2);
if (!file || !dir || !/^([ABC])$/.test(letter))
  throw Error(
    "Usage: node scripts/draft.mjs plans/briefs/custodes.json A OUTPUT_DIR",
  );
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const brief = read(file);
const adjustment = brief.adjustments?.[letter];
if (adjustment) {
  brief.intent += " " + adjustment.reason;
  for (const group of brief.groups) {
    Object.assign(group, adjustment.units?.[group.id]);
    if (group.link === null) delete group.link;
  }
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
    base: [first.widthMm, first.heightMm],
    points: members.reduce((n, u) => n + u.points, 0),
    move: Math.min(...members.map((u) => u.movementInches)),
  });
  if (first.wings) {
    const origin = { ...first, x: 0, y: 0 };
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
      m.wings.angle += g.angle;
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
