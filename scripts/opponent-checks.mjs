import {
  defaultThreat,
  probabilityRange,
  reachChance,
} from "../app/planner/threat-utils.ts";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { custodes } from "../app/planner/custodes.ts";
import { units } from "../app/matchups/daemons-world-eaters/board.ts";

// Reviewed abilities belong to specific entries in these two rosters. A new
// entry must not inherit an army-wide "no Infiltrators" assumption.
const custodesNotes = {
  "allarus-1": "Test the smallest arriving unit, two 40 mm bases, behind home.",
  "allarus-2":
    "Trajann leads the trio. Check the second charge after a walker commits.",
  "allarus-3": "Test a second landing lane after the monsters advance.",
  achillus: "Measure the return charge through gaps beside the centre.",
  telemon:
    "Check the countercharge behind the Sisters and guns after movement.",
  caladius: "Recheck angles from the moved hull, including inside Wreathed.",
  witchseekers: "Block the actual Scout lane. Test diagonals and flamer reach.",
  "prosecutors-1": "Compare OC on the expansion.",
  "prosecutors-2": "Locate the cheap home holder before choosing an arrival.",
};

export function roster(input) {
  if (input === "custodes") {
    const rulesReview = JSON.parse(
      readFileSync(
        new URL("../plans/opponents/custodes.json", import.meta.url),
        "utf8",
      ),
    );
    return {
      ...custodes,
      rulesReview,
      units: custodes.units.map((u) => {
        if (!Object.hasOwn(custodesNotes, u.id)) return u;
        const dread = ["telemon", "achillus"].includes(u.id);
        const sister = [
          "witchseekers",
          "prosecutors-1",
          "prosecutors-2",
        ].includes(u.id);
        return {
          ...u,
          infiltrates: false,
          move: Math.max(...u.models.map((m) => m.move)),
          advanceCharge: !sister,
          chargeBonus: 0,
          advanceBonus: 0,
          extraMove: 0,
          rerollCharge: !sister,
          rerollAdvance: false,
          advanceCP: sister ? 0 : 1,
          // Both permissions target the unit in Movement. Core 15.01
          // prevents also targeting it with Command Re-roll that phase.
          advanceUsesMovementStratagem: !sister,
          permission: sister
            ? "No advance and charge or Dread Host reroll for these Sisters."
            : dread
              ? "Dread Host or Moritoi after advancing. Only Moritoi adds Assault."
              : u.id.startsWith("allarus-")
                ? "Dread Host after advancing. Their ranged weapons already have Assault."
                : "Dread Host after advancing. No Assault granted.",
          note: custodesNotes[u.id],
        };
      }),
    };
  }
  if (input === "world-eaters") {
    // The specific 1,995-point study, distinct from Joe's list with Spawn.
    const profiles = {
      A: ["Angron", 14],
      E1: ["Eightbound", 10, 6],
      E2: ["Eightbound", 10, 6],
      X1: ["Exalted-Eightbound", 10],
      X2: ["Exalted-Eightbound", 10],
      L1: ["Slaughterbound", 10],
      L2: ["Slaughterbound", 10],
      R: ["Chaos-Rhino", 12],
      F1: ["Forgefiend", 10],
      F2: ["Forgefiend", 10],
      M: ["Goremongers", 9],
      D: ["Jakhals", 7],
    };
    const url = "https://wahapedia.ru/wh40k11ed/factions/world-eaters/";
    const shared = {
      chargeBonus: 1,
      advanceBonus: 0,
      extraMove: 0,
      rerollCharge: false,
      rerollAdvance: false,
      advanceCharge: false,
      advanceCP: 0,
      permission:
        "Bloodlust active. No advance and charge or native charge reroll.",
    };
    const rows = units
      .filter((u) => u.enemy)
      .map((u) => {
        if (!profiles[u.id]) return u;
        const [slug, move, scout = 0] = profiles[u.id];
        const models = [];
        for (const [, , widthMm, heightMm] of u.b) {
          const prev = models.at(-1);
          if (prev?.widthMm === widthMm && prev.heightMm === heightMm)
            prev.count++;
          else
            models.push({
              name: u.name,
              count: 1,
              widthMm,
              heightMm,
              move,
              scout,
              ...(u.id === "R" ? { shape: "hull" } : {}),
            });
        }
        return {
          id: u.id,
          name: u.name,
          points: u.pts,
          source: url + slug,
          models,
          note: u.note,
          ...shared,
          move,
          scout,
          infiltrates: u.id === "M",
        };
      });
    // Use the same starting hull for a separate passenger threat. Their points
    // and model count are already included in the roster's transport entry.
    rows.push({
      ...shared,
      id: "passengers",
      originUnit: "R",
      name: "Khârn + ten Berzerkers",
      move: 8,
      scout: 0,
      infiltrates: false,
      extraMove: 3,
      advanceCharge: true,
      advanceCP: 1,
      permission: "Apoplectic Frenzy only for the Berzerker unit.",
      source: url + "Khorne-Berzerkers",
      note: "Tactical disembark before Rhino moves. Do not add its move to the charge.",
    });
    return {
      id: "world-eaters",
      name: "World Eaters · two Forgefiends",
      units: rows,
      rulesReview: JSON.parse(
        readFileSync(
          new URL("../plans/opponents/world-eaters.json", import.meta.url),
          "utf8",
        ),
      ),
    };
  }
  return JSON.parse(readFileSync(input, "utf8"));
}

function effectiveScout(unit) {
  // Record a reviewed unit-level override for granted abilities or transports.
  const distances =
    unit.scout !== undefined ? [unit.scout] : unit.models?.map((m) => m.scout);
  if (
    !distances?.length ||
    !distances.every((x) => Number.isFinite(x) && x >= 0)
  )
    return null;
  return Math.min(...distances);
}

const topics = [
  "reviewed",
  "scope",
  "army",
  "detachments",
  "enhancements",
  "attachments",
  "transports",
  "stratagems",
  "movement",
  "reserves",
  "shooting",
];
const nonempty = (x) => typeof x === "string" && x.trim().length > 0;
function missingFields(u) {
  const fields = ["id", "name", "source", "permission", "note"].filter(
    (k) => !nonempty(u[k]),
  );
  for (const k of [
    "infiltrates",
    "advanceCharge",
    "rerollCharge",
    "rerollAdvance",
  ])
    if (typeof u[k] !== "boolean") fields.push(k);
  for (const k of [
    "move",
    "scout",
    "extraMove",
    "advanceCP",
    "chargeBonus",
    "advanceBonus",
  ])
    if (!Number.isFinite(u[k]) || (!k.endsWith("Bonus") && u[k] < 0))
      fields.push(k);
  return fields;
}

// An open-ground upper estimate for a single legal combination of abilities.
// Units with non-standard dice need a separate calculation and explicit review.
function settings(u) {
  return {
    ...defaultThreat,
    ...u,
    move: u.move + u.extraMove,
    useScout: u.scout > 0,
    useAdvance: u.advanceCharge,
  };
}

// Furthest attainable edge gap at or above each cutoff, including exact ties.
// A zero cutoff asks probabilityRange for the last nonzero result.
export function chargeReach(u) {
  const s = settings(u);
  return {
    max: probabilityRange(s, "charge", 0),
    p20: probabilityRange(s, "charge", 0.2),
    p50: probabilityRange(s, "charge", 0.5),
    p80: probabilityRange(s, "charge", 0.8),
  };
}
export function chargeTest(gap, u) {
  const s = settings(u);
  const dice = Array.from({ length: u.advanceCharge ? 6 : 1 }, (_, i) => {
    const remaining = Math.max(
      2.000001,
      gap - s.move - s.scout - (u.advanceCharge ? i + 1 + u.advanceBonus : 0),
    );
    const roll = Math.max(2, Math.ceil(remaining - u.chargeBonus));
    return remaining > 12 || roll > 12 ? null : roll;
  });
  const probability = reachChance(gap, s, "charge");
  const withoutChargeReroll = reachChance(
    gap,
    { ...s, rerollCharge: false },
    "charge",
  );
  return { dice, probability, withoutChargeReroll };
}

export function assess(list) {
  if (!Array.isArray(list.units) || !list.units.length)
    throw Error("Supply a nonempty opponent roster");
  const rows = list.units.map((u) => ({ ...u, scout: effectiveScout(u) }));
  const review = list.rulesReview;
  const missingRules = [];
  if (!list.id || !list.name || list.complete === false)
    missingRules.push("Confirm full roster and list ID");
  if (!review) missingRules.push("No rule audit for this roster");
  else {
    for (const k of topics)
      if (!nonempty(review[k])) missingRules.push("Check " + k);
    if (!Array.isArray(review.sources) || !review.sources.some(nonempty))
      missingRules.push("Missing rules sources");
    if (review.confirmed !== true)
      missingRules.push(review.scope || "Confirm rules package");
  }
  const seen = new Set();
  for (const u of rows) {
    if (seen.has(u.id)) missingRules.push("Duplicate unit ID " + u.id);
    seen.add(u.id);
    const missing = missingFields(u);
    if (missing.length)
      missingRules.push(
        (u.name || u.id || "Unit") + " missing " + missing.join(", "),
      );
    if (u.manualReview) missingRules.push(u.name + " — " + u.manualReview);
  }
  const scouts = rows
    .filter((u) => u.scout > 0)
    .map((u) => u.name + " " + u.scout + "″");
  const infiltrators = rows
    .filter((u) => u.infiltrates === true)
    .map((u) => u.name);
  const unknown = rows
    .filter((u) => typeof u.infiltrates !== "boolean" || u.scout === null)
    .map((u) => u.name);
  let order, reason;
  if (infiltrators.length) {
    order = "Contest the lane early";
    reason =
      "If " +
      infiltrators.join(", ") +
      " can take the critical position, use your first available drop there. If they beat you to it, measure from their bases and block the best remaining lane. If there is no contest, wait for the Scouts.";
  } else if (unknown.length || list.complete === false) {
    order = "Confirm pregame abilities";
    reason =
      "Do not assume the blocking position will stay open. Check missing units, attachments, enhancements, transport passengers and granted abilities before deciding.";
  } else if (scouts.length) {
    order = "Nurglings last";
    reason =
      "No opposing Infiltrators on the reviewed list. Deploy opposite the most dangerous Scout route. If the Scouts are still undeployed, cover the route that would cost the most. Recheck after redeploys.";
  } else {
    order = "Screen the most valuable lane";
    reason =
      "No competing infiltrators or Scouts identified. Compare charge denial with protecting the rear from arrivals.";
  }
  return {
    id: list.id,
    name: list.name,
    review,
    missingRules,
    rows,
    scouts,
    infiltrators,
    unknown,
    order,
    reason,
  };
}

export function checklist(a) {
  const show = (xs) => xs.join(", ") || "None identified";
  return [
    "# " + a.name,
    "",
    "## " + a.order,
    "",
    a.reason,
    "",
    "- Scouts — " + show(a.scouts),
    "- Infiltrators — " + show(a.infiltrators),
    "- Check missing abilities — " + show(a.unknown),
    "",
    "## Rules audit",
    "",
    ...a.missingRules.map((x) => "**Open** — " + x),
    ...topics
      .filter((k) => a.review?.[k])
      .map((k) => "- " + k + " — " + a.review[k]),
    ...(a.review?.sources || []).map((url) => "- " + url),
    "",
    "## Unit checks",
    "",
    ...a.rows.map(
      (u) =>
        "- [ ] " +
        (u.source ? "[" + u.name + "](" + u.source + ")" : u.name) +
        " — " +
        (u.permission || "Check advance and charge.") +
        " " +
        (u.note || "Check reach, firing lanes, scoring and reserve options."),
    ),
    "",
    "## Before accepting the deployment",
    "",
    ...[
      "Confirm roster, leader groups, transports, reserve declarations and sources of granted moves.",
      "Read both primaries. Mark scoring times, safe objectives and the kill or flip that pays the opponent.",
      "Test each Scout endpoint, lateral escape and the unblocked lane against the final drops.",
      "For each unit verify advance and charge, advance and shoot, fixed or extra dice, rerolls, modifiers, reactive moves and fight movement. Include every source, trigger, keyword, stacking limit and CP cost.",
      "Measure charges and shooting after movement, including CP, special movement, wings, hulls and aura limits.",
      "Check base fit, connected coherency, exits, sacrificial screens and consolidation into valuable units.",
      "Fit the smallest legal arrival behind the army now and after the first move or a screen loss. Check both flanks.",
      "Fit our own reserves, check CP and timing, and mark the fallback if the first pocket closes.",
      "Test both turn orders and record the safer response if the key roll fails.",
    ].map((s) => "- [ ] " + s),
    "",
  ].join("\n");
}

export function threatReport(...args) {
  return chargeReport(...args).threats;
}
export function chargeReport(a, measurements, threshold = 0.5, availableCP) {
  if (
    availableCP !== undefined &&
    (!Number.isInteger(availableCP) || availableCP < 0)
  )
    throw Error("Invalid opposing CP budget");
  if (!(Number.isFinite(threshold) && threshold > 0 && threshold <= 1))
    throw Error("Invalid likelyCharge probability");
  const threats = [],
    ranges = [];
  for (const u of a.rows) {
    if (missingFields(u).length || u.manualReview) continue;
    const key = a.id + ":" + (u.originUnit ?? u.id);
    if (measurements.enemyReserves.includes(key)) continue;
    const after = measurements.afterScout?.[key];
    const actual = after ?? measurements.enemyGaps[key];
    if (u.infiltrates && !actual) continue;
    const variants = [{ ...u, advanceCharge: false, cp: 0, mode: "normal" }];
    if (u.advanceCharge)
      variants.push({ ...u, cp: u.advanceCP, mode: "Advance" });
    // Core Command Re-roll is optional. Show its marginal effect separately.
    for (const v of variants.slice()) {
      if (
        u.commandReroll !== false &&
        v.advanceCharge &&
        !v.rerollAdvance &&
        !v.advanceUsesMovementStratagem
      )
        variants.push({
          ...v,
          cp: v.cp + 1,
          mode: v.mode + " + Advance reroll",
          rerollAdvance: true,
        });
    }
    for (const v of variants.slice()) {
      if (u.commandReroll !== false && !v.rerollCharge)
        variants.push({
          ...v,
          cp: v.cp + 1,
          mode: v.mode + " + charge reroll",
          rerollCharge: true,
        });
    }
    const gaps = actual || measurements.enemyZoneGaps;
    for (const v of variants) {
      if (availableCP !== undefined && v.cp > availableCP) continue;
      const profile = after ? { ...v, scout: 0 } : v;
      const option = {
        id: u.id,
        name: u.name,
        origin: after
          ? "after Scout"
          : measurements.exampleKeys?.includes(key)
            ? "example"
            : actual
              ? "markers"
              : "zone",
        mode: v.mode,
        cp: v.cp,
        rerollCharge: v.rerollCharge,
      };
      // Show reach even if all current targets are outside the maximum.
      const label =
        v.rerollCharge && !v.mode.includes("charge reroll")
          ? v.mode + " + charge reroll"
          : v.mode;
      ranges.push({ ...option, label, gaps, reach: chargeReach(profile) });
      for (const [target, gap] of Object.entries(gaps)) {
        const { dice, probability, withoutChargeReroll } = chargeTest(
          gap,
          profile,
        );
        if (!probability) continue;
        threats.push({
          ...option,
          target,
          gap,
          dice,
          probability,
          withoutChargeReroll,
          likely: probability + 1e-12 >= threshold,
        });
      }
    }
  }
  return { threats, ranges };
}

export function chargeTable(ranges) {
  if (!ranges.length) return "";
  const inches = (n) => (n ? n + "″" : "–");
  return [
    "Open ground, measured from base edge to base edge. Each percentage shows the furthest gap with at least that chance. Max is the longest possible reach. Options compete for CP.",
    "",
    "| Attacker | Move | CP | Max | 20% | 50% | 80% |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: |",
    ...ranges.map(({ name, origin, label, cp, reach }) => {
      const source = origin === "after Scout" ? " (after Scout)" : "";
      const distances = [reach.max, reach.p20, reach.p50, reach.p80].map(
        inches,
      );
      return (
        "| " +
        [name.replaceAll("|", "\\|") + source, label, cp, ...distances].join(
          " | ",
        ) +
        " |"
      );
    }),
  ].join("\n");
}
export function describeThreat(t) {
  return (
    (t.deliberate ? "Planned bait · " : "") +
    t.name +
    " → " +
    t.target +
    " · " +
    t.gap.toFixed(2) +
    "″ from " +
    t.origin +
    " · " +
    t.mode +
    " (" +
    t.cp +
    " CP) · " +
    (t.dice.length > 1 ? "Advance 1–6 needs " : "needs ") +
    t.dice.map((n) => (n === null ? "–" : n + "+")).join(" / ") +
    (t.rerollCharge
      ? " on 2D6 · " +
        (100 * t.withoutChargeReroll).toFixed(1) +
        "% before charge reroll"
      : " on 2D6") +
    " · " +
    (100 * t.probability).toFixed(1) +
    "%" +
    (t.rerollCharge ? " with charge reroll" : "")
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (!process.argv[2])
    throw Error("Supply custodes, world-eaters or an opponent JSON file");
  console.log(checklist(assess(roster(process.argv[2]))));
}
