import {
  sisters,
  terminators,
  strikeTargets,
} from "../app/matchups/custodes-purge/melee.mjs";
import {
  centreRush,
  rearDrop,
  scout,
} from "../app/matchups/custodes-purge/rush.mjs";
import { walkingOptions } from "../app/matchups/custodes-purge/routes.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const index = readFileSync("app/film/games.ts", "utf8");
const percent = (n) => Number.isFinite(n) && n >= 0 && n <= 100;
for (const file of readdirSync("app/film/data").filter((f) =>
  f.endsWith(".json"),
)) {
  const game = JSON.parse(readFileSync(join("app/film/data", file), "utf8"));
  const key = file.slice(0, -5);
  test(game.title, () => {
    assert.ok(index.includes("./data/" + file));
    assert.ok(["Win", "Loss"].includes(game.outcome));
    assert.match(game.video, /^[a-zA-Z0-9_-]{11}$/);
    let last = -1;
    const ids = new Set();
    const dir = join("public/film", key);
    if (key === "war")
      assert.ok(!existsSync(dir), "Keep War Room stills local");
    for (const f of game.frames) {
      assert.ok(Number.isInteger(f.time) && last < f.time, "Event order");
      last = f.time;
      if (key !== "war") {
        const data = readFileSync(join(dir, f.time + ".jpg"));
        assert.equal(data.readUInt16BE(0), 0xffd8);
        assert.equal(data.readUInt16BE(data.length - 2), 0xffd9);
      }
      for (const entry of [f.caption, f.read, f.status, f.title, f.plan])
        assert.ok(entry.trim());
      for (const [id, x, y] of f.labels) {
        assert.ok(game.units[id], id);
        const [name, side] = game.units[id];
        assert.ok((f.names?.[id] ?? name).length > 1);
        assert.ok(["d", "e"].includes(side));
        assert.ok(percent(x) && percent(y));
        ids.add(id);
      }
      for (const [x, y, a, b, side] of f.arrows ?? []) {
        assert.ok([x, y, a, b].every(percent));
        assert.ok(["d", "e"].includes(side));
      }
    }
    assert.deepEqual(
      ids,
      new Set(Object.keys(game.units)),
      "All named formations should have at least one sighting",
    );
  });
}

const [deploy, hold, press, stage, attack, start, walk, fallback] = JSON.parse(
  readFileSync("app/matchups/custodes-purge/positions.json", "utf8"),
);
const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
const edge = (a, b, mm) =>
  Math.min(...a.flatMap((p) => b.map((q) => distance(p, q)))) - mm / 50.8;
// Test the actions in the historical diagrams. Optional support ranges,
// movement direction, die-roll preferences and target selection are tactical.
test("Hammer and Anvil deployment and opening movement", () => {
  for (const unit of [deploy.B, deploy.L]) assert.ok(unit[0][1] - 100 / 50.8 >= 42);
  for (const p of deploy.N) assert.ok(p[1] - 18 - 40 / 50.8 > 8);
  assert.ok(distance(deploy.B[0], press.B[0]) <= 10);
  hold.P.forEach((p,i) => assert.ok(distance(p, deploy.P[i]) <= 5));
});
test("Second turn landing gaps to the illustrated opposing units", () => {
  assert.ok(edge(attack.K, attack.A, 140) > 6);
  assert.ok(edge(stage.G, stage.D, 170) > 8);
});

test("Walking Great Unclean One deploys wholly in zone and can reach the shown endpoint", () => {
  assert.ok(60 - start.G[0][1] + 65 / 25.4 <= 18);
  assert.ok(distance(start.G[0], walk.G[0]) <= 7);
  assert.ok(distance(start.X[0], walk.X[0]) <= 9 + 6);
  for (const board of [walk, fallback]) assert.ok(edge(board.G, board.X, 190) > 2);
});

const [wait, open, push, punish, blocked] = walkingOptions([
  deploy,
  hold,
  press,
  stage,
  attack,
  start,
  walk,
  fallback,
]);
test("Walking options respect movement and separation", () => {
  for (const board of [wait, open, push, punish, blocked]) {
    assert.ok(Math.max(...board.P.map((p, i) => distance(p, start.P[i]))) <= 5);
    assert.ok(edge(board.B, board.G, 230) >= 0);
    assert.ok(edge(board.B, board.L, 200) >= 0);
  }
  assert.ok(distance(start.X[0], push.X[0]) <= 9);
  push.T.forEach((p, i) => assert.ok(distance(p, start.T[i]) <= (i ? 7 : 8)));
});
test("Denizens arrivals clear the Custodes screen", () => {
  for (const board of [blocked, punish]) {
    for (const [id, mm] of Object.entries({
      A: 40,
      D: 40,
      T: 40,
      X: 60,
      Y: 100,
      C: 150,
      W: 32,
      Q: 32,
      R: 32,
    })) {
      assert.ok(edge(board.K, board[id], 100 + mm) > 6, id);
    }
  }
});

const tracks = centreRush(start);
test("The example rear drop is denied by Nurglings and clears the other bases", () => {
  for (const scene of Object.values(tracks)) {
    const drop = rearDrop(scene);
    assert.equal(drop.length, 3);
    assert.ok(edge(drop, scene.N, 80) < 8);
    for (const [unit, mm] of Object.entries({
      H: 60,
      P: 32,
      G: 130,
      B: 100,
      L: 100,
      S: 32,
      K: 100,
    })) {
      if (scene[unit]) assert.ok(edge(scene[unit], drop, mm + 40) > 8);
    }
  }
});
test("Centre rush routes and reserve clearance", () => {
  const { deploy, first, reply, strike, escape, flip } = tracks;
  const path = [deploy.X[0], [33, 14.25], [30.5, 14.5], reply.X[0]];
  assert.ok(path.slice(1).reduce((n,p,i) => n + distance(path[i],p), 0) <= 9 + 6);
  assert.ok(distance(deploy.Y[0], reply.Y[0]) <= 10 + 6);
  assert.ok(distance(first.B[0], strike.B[0]) <= 10);
  assert.ok(edge(strike.K, strike.X, 160) > 6);
  assert.ok(edge(strike.K, strike.A, 140) > 6);
  assert.ok(distance(deploy.G[0], escape.G[0]) <= 7);
  assert.ok(edge(flip.X, flip.G, 190) > 2);
  assert.ok(edge(flip.A, flip.P, 72) > 2);
  assert.equal(flip.J.length, 7);
  // Against the nearest Prosecutors use the horizontal gap between the vertical
  // 90 x 52 mm ovals and 32 mm circles. Other units clear even 90 mm circles.
  for (const [x] of flip.J)
    for (const [u] of flip.R) assert.ok(x - u - (52 + 32) / 50.8 > 8);

  for (const [key, size] of Object.entries({
    X: 60,
    Y: 100,
    T: 40,
    A: 40,
    D: 40,
    C: 150,
    W: 32,
    Q: 32,
  }))
    assert.ok(edge(flip.J, flip[key], 90 + size) > 8, key);
});
test("Custodes Scout and Advance distances stay within the available movement", () => {
  const { deploy, enemy, escape, squeeze } = tracks;
  const steps = (a, b, max) =>
    a.forEach((p, i) => {
      assert.ok(distance(p, b[i]) <= max, `${p} to ${b[i]} exceeds ${max}`);
    });
  steps(deploy.W, scout, 7);
  for (const [k, m] of Object.entries({
    X: 9,
    Y: 10,
    T: 7,
    A: 7,
    D: 7,
    W: 7,
    Q: 7,
    R: 7,
    C: 8,
  })) {
    steps(k === "W" ? scout : deploy[k], enemy[k], m + 6);
    steps(escape[k], squeeze[k], m + 6);
  }
  assert.ok(edge(enemy.W, deploy.S, 64) > 2);
  assert.ok(edge(enemy.X, deploy.G, 190) > 2);
});
test("Full strength melee, damage breakpoints and no damage spill", () => {
  const chance = (p) => (p * 100).toFixed(2);
  assert.equal(chance(sisters()[0]), "60.29");
  assert.equal(chance(sisters()[4]), "0.11");
  assert.equal(sisters(1)[4], 0);
  assert.equal(terminators(5 / 6, true).mean.toFixed(2), "1.31");
  assert.equal(terminators(5 / 6, true, false, true).mean.toFixed(2), "1.80");
  assert.equal(terminators(5 / 6, true, true).three, 0);
  assert.equal(chance(terminators(5 / 6, false).three), "65.62");
  const { achillus, caladius, telemon } = strikeTargets(5 / 6);
  assert.deepEqual([achillus, caladius, telemon].map(chance), [
    "76.15",
    "70.84",
    "25.93",
  ]);
});
