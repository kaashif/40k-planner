// Conditional damage for plans/briefs/custodes-centre.json and its cited profiles.
// Arrays index wounds lost. Preserve the whole distribution for combined attacks.
import { chargeChance, defaultThreat } from "../app/planner/threat-utils.ts";
const certain = [1];
const add = (a, b) =>
  Array.from(
    { length: Math.max(a.length, b.length) },
    (_, i) => (a[i] ?? 0) + (b[i] ?? 0),
  );
const weight = (p, a) => a.map((x) => p * x);
const mix = (p, a, b = certain) => add(weight(p, a), weight(1 - p, b));
function combine(...parts) {
  return parts.reduce((a, b) => {
    const out = Array(a.length + b.length - 1).fill(0);
    a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
    return out;
  }, certain);
}
const repeat = (n, dist) => combine(...Array(n).fill(dist));
// Endless Gift ignores each point of damage on 5+.
const damage = (n) => repeat(n, [1 / 3, 2 / 3]);
const die = (...values) =>
  weight(1 / values.length, values.map(damage).reduce(add));

// Stock Annihilator. One use each of the three Advanced Firepower rerolls
// for the entire volley. Resolve the carronade first, then the bolt cannon.
function caladius(fail) {
  const memo = new Map();
  const bolt = mix((1 - (5 / 6) ** 2) * fail, damage(2));
  function next(shots, hit, wound, dmg) {
    if (!shots) return certain;
    const key = [shots, hit, wound, dmg].join();
    if (memo.has(key)) return memo.get(key);
    const rest = (h, w = wound, d = dmg) => next(shots - 1, h, w, d);
    function landed(h) {
      if (shots <= 3)
        return combine(rest(h), mix(1 / 5, combine(bolt, bolt), bolt)); // sustained 1
      function save(w) {
        const other = rest(h, w);
        // Reroll the first natural damage die of 1–3.
        const high = combine(die(6, 7, 8), other);
        const low = dmg
          ? combine(die(3, 4, 5, 6, 7, 8), rest(h, w, false))
          : combine(die(3, 4, 5), other);
        return mix(fail, mix(0.5, high, low), other);
      }
      // S12 vs T13. A critical hit skips the wound roll.
      const miss = wound ? mix(1 / 3, save(false), rest(h, false)) : rest(h);
      return mix(1 / 5, save(wound), mix(1 / 3, save(wound), miss));
    }
    const miss = hit ? mix(5 / 6, landed(false), rest(false)) : rest(false);
    const out = mix(5 / 6, landed(hit), miss);
    memo.set(key, out);
    return out;
  }
  return next(7, true, true, true);
}

export function profiles(defend = false) {
  const fail = defend ? 5 / 12 : 0.5; // Daemonic Invulnerability, shooting only
  const gun = (n, p, d) => repeat(n, mix(p * fail, d));
  // Readied for Rendax. Trajann's unit also rerolls hit and wound rolls of 1.
  function melee(n, wound, d, led = false) {
    const rr = led ? 7 / 6 : 1;
    return repeat(n, mix(rr * (1 / 6 + (4 / 6) * wound * rr) * 0.5, damage(d)));
  }
  const ledShot = (5 / 6) * (1 / 6) * (7 / 6) ** 2;
  return {
    tank: caladius(fail),
    hull: repeat(4, mix(1 / 24, damage(1))),
    launcher: gun(6, 5 / 36, damage(1)),
    achillusGuns: combine(
      gun(2, 5 / 18, die(3, 4, 5)),
      gun(12, 5 / 36, damage(1)),
    ),
    telemonGuns: combine(gun(6, 5 / 36, damage(1)), gun(6, 5 / 9, damage(1))),
    ledGuns: combine(gun(16, ledShot, damage(2)), gun(9, ledShot, damage(1))),
    achillus: repeat(5, mix(0.25, die(4, 5, 6))), // Lance, lethal, then 4++
    telemon: melee(7, 8 / 9, 4),
    spears: combine(melee(9, 0.5, 4, true), melee(18, 0.5, 2, true)),
    axes: combine(melee(9, 0.5, 4, true), melee(9, 0.5, 4, true)),
  };
}
export function outcome(...parts) {
  const dist = combine(...parts);
  return {
    dead: dist.slice(20).reduce((x, y) => x + y, 0),
    mean: dist.reduce((x, p, i) => x + i * p, 0),
  };
}
// Measured single-walker approaches on B. Resolve the shots even on
// failed charges. A Telemon advancing 1 is outside 12" for the projectors.
export function beforeAdvance(p, walker) {
  const rolls = {
    achillus: [11, 10, 9, 8, 7, 7],
    telemon: [null, 12, 11, 10, 9, 8],
  }[walker];
  const chances = rolls.map((n) =>
    n == null ? 0 : chargeChance(n, { ...defaultThreat, move: 0 }, true),
  );
  const risks = chances.map((chance, i) => {
    const shooting =
      walker === "telemon" && i === 0 ? p.launcher : p[walker + "Guns"];
    return outcome(p.tank, shooting, mix(chance, p[walker])).dead;
  });
  const average = (values) => values.reduce((x, y) => x + y, 0) / values.length;
  return { charge: average(chances), dead: average(risks) };
}
if (import.meta.main) {
  for (const defend of [false, true]) {
    const p = profiles(defend);
    console.log(defend ? "1 CP shooting defence" : "No defensive CP");
    const rows = {};
    for (const [name, guns, fights] of [
      ["Tank", [], []],
      ["Tank also fights", [], [p.hull]],
      ["Achillus", [p.achillusGuns], [p.achillus]],
      ["Telemon", [p.telemonGuns], [p.telemon]],
      ["Both, Achillus shoots", [p.achillusGuns], [p.achillus, p.telemon]],
      ["Both, Telemon shoots", [p.telemonGuns], [p.achillus, p.telemon]],
      ["Both shoot", [p.telemonGuns, p.achillusGuns], [p.achillus, p.telemon]],
      ["Trajann + spears", [p.ledGuns], [p.spears]],
      ["Trajann + axes", [p.ledGuns], [p.axes]],
    ]) {
      const pc = (...args) => (100 * outcome(p.tank, ...args).dead).toFixed(3);
      rows[name] = {
        shooting: pc(...guns),
        tankPlusMelee: pc(...fights),
        all: pc(...guns, ...fights),
      };
    }
    console.table(rows);
    console.table(
      Object.fromEntries(
        ["achillus", "telemon"].map((w) => [w, beforeAdvance(p, w)]),
      ),
    );
  }
}
