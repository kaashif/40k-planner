import test from "node:test";
import assert from "node:assert/strict";
import { clock, closest, searchText, unpack, watch } from "./timeline.ts";

test("keep the tournament broadcast clock for links and screenshots", () => {
  assert.equal(clock(17913), "04:58:33");
  assert.equal(watch("2H1br6PBSIk", 17913), "https://www.youtube.com/watch?v=2H1br6PBSIk&t=17913s");
  const times = [17932, 18470, 19730];
  assert.deepEqual([15505, 17932, 18201, 18465, 26453].map(t => closest(times,t)), [0,0,0,1,2]);
  assert.equal(closest([],0), -1);
});

test("match caption variants for unit names", () => {
  for (const [name, heard] of [["Skarbrand","Scar Brand"],["Be’lakor","Bellacor"],
    ["Bloodcrushers","Blood Crushers"],["GUO","Great Unclean One"],["Bloodthirster","Blood thirstster"]]) {
    assert.equal(searchText(name), searchText(heard));
  }
});

test("companion data is scoped to the match and accepts embedded JPEGs only", () => {
  function load(src: string, time: number) {
    const info = { version:1, games:{ game:{ kind:"Auto", cues:[[time,"A line"]], photos:{10:src} } } };
    return unpack('<script type="application/json" id="local-data">' + JSON.stringify(info) +
      '</script><script>throw Error()</script>', [{video:"game", start:10, end:20}]);
  }
  const jpeg="data:image/jpeg;base64,/9j/2Q==";
  assert.equal(load(jpeg, 11).games.game.cues[0][1],"A line");
  assert.throws(() => load(jpeg, 21));
  assert.throws(() => load("https://example.com/tracking", 15));
  assert.throws(() => load("data:image/svg+xml;base64,QQ==", 15));
});
