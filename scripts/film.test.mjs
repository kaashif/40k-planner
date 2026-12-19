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

const [deploy, hold, press, stage, attack] = JSON.parse(
  readFileSync("app/matchups/custodes-purge/positions.json", "utf8"),
);
const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v);
const edge = (a, b, mm) =>
  Math.min(...a.flatMap((p) => b.map((q) => distance(p, q)))) - mm / 50.8;
test("Hammer and Anvil deployment and turn-one safety margins", () => {
  for (const unit of [deploy.B, deploy.L]) {
    assert.equal((unit[0][1] - 18 - 100 / 50.8).toFixed(2), "28.28");
    const closing = edge(unit, deploy.Y, 200) - 18;
    assert.ok(closing > 15 && closing <= 16);
  }
  assert.equal(edge(deploy.P, deploy.A, 72).toFixed(2), "26.58");
  assert.equal(edge(deploy.P, deploy.X, 92).toFixed(2), "27.34");
  assert.equal(edge(hold.P, hold.A, 72).toFixed(2), "23.63");
  for (const p of deploy.N) assert.ok(p[1] - 18 - 40 / 50.8 > 8);
  for (const b of [deploy, hold, press, stage, attack])
    assert.ok(edge(b.B, b.L, 200) <= 6);
  assert.ok(distance(deploy.B[0], press.B[0]) <= 10);
});
test("Second turn attack and stage are separate alternatives", () => {
  assert.equal(edge(attack.K, attack.A, 140).toFixed(2), "6.55");
  assert.equal(edge(stage.G, stage.D, 170).toFixed(2), "8.45");
  assert.equal(stage.J.length, 7);
  assert.ok(!attack.J);
});
