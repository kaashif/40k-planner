# /// script
# dependencies = ["shapely>=2"]
# ///
"""Replay the wide C countercharge examples. Run from the repo root after draft.mjs.

This checks specific routes, not optimality. See docs/deployment-review/custodes-wide.md.
All centres in inches, origin at upper left after rotating the planner clockwise.
Optional third component is rotation in degrees relative to that model's opening.
"""

import json
import math
from functools import lru_cache
from itertools import combinations, pairwise
from pathlib import Path

import shapely as sh
from check_geometry import base, coherent, polygon
from shapely.affinity import rotate, translate


def wide(p):
    return 60 - p[1], p[0]


def rot(s):
    return translate(rotate(s, 90, origin=(0, 0)), 60, 0)


L = json.loads(Path("plans/maps/PF-TH.json").read_text())["layouts"][2]
W = sh.union_all([rot(polygon(t)) for t in L["terrain"] if t.get("feature")])
Z = rot(polygon(L["deploymentZones"][0]))
C = Path(".cache/draft/custodes-centre/C")
D = json.loads((C / "deployment.json").read_text())
M = json.loads((C / "planner.json").read_text())
groups = {g["id"]: g for g in D["groups"]}
start = {k: (*wide(g["centres"][0]), 0) for k, g in groups.items() if k in "BGTK"}
board = sh.box(0, 0, 60, 44)


@lru_cache(None)
def template(k, a=0, wing=False):
    if k in groups:
        marker = next(
            m
            for m in M["markers"] + M["deepStrikeMarkers"]
            if m["unitId"] == "cd-" + k.lower()
        )
        b = base({**marker, "x": 0, "y": 0})
        if wing:
            b = sh.union_all([b, *[sh.Polygon(v) for v in groups[k].get("wings", [])]])
        return rotate(b, 90 + a, origin=(0, 0))
    if k == "C":
        return base({"x": 0, "y": 0, "widthMm": 150, "heightMm": 95})
    return sh.Point(0, 0).buffer(
        {"A": 60, "D": 100, "V": 40, "L": 40, "R2": 40, "S": 32, "P1": 32, "P2": 32}[k]
        / 50.8,
        quad_segs=48,
    )


def at(k, p, full=False):
    return translate(template(k, p[2] if len(p) > 2 else 0, full), *p[:2])


def sweep(k, p, q):
    return sh.union_all([at(k, (*p[:2], *q[2:])), at(k, q)]).convex_hull


# V = Trajann's unit, L = three Allarus, R2 = pair. D = Telemon, A = Achillus.
# Keep the C brief's tank, two Prosecutor units and Witchseekers.
drops = {s["unit"]: list(map(wide, s["centres"])) for s in D["checks"]["exampleDrops"]}
static = {
    "C": drops["caladius"],
    "P1": drops["prosecutors-1"],
    "P2": drops["prosecutors-2"],
}
lane = D["checks"]["scoutLane"]
static["S"] = [wide((lane["x"] + x, lane["y"] + y)) for x, y in lane["offsets"]]
red = dict(
    V=[(31, 13.1), (32.7, 13.1), (34.4, 13.1), (34.45, 11.35)],
    A=[(37.8, 12.68)],
    D=[(41.15, 11.94)],
    L=[(23, 7.1), (21.25, 7.1), (19.55, 7.1)],
    R2=[(32.5, 6.5), (34.3, 6.5)],
    **static,
)


def units(d):
    return {k: sh.union_all([at(k, p) for p in ps]) for k, ps in d.items()}


mid = dict(
    V=[(28.8, 22.8), (30.6, 22.8), (32.4, 22.8), (33.1, 21.2)],
    A=[(35.5, 23.7)],
    D=[(38.85, 23.9)],
    L=[(21.8, 16.7), (20.1, 16.7), (19.2, 15.2)],
    R2=[(29, 15.3), (30.8, 15.3)],
    **static,
)
walk = dict(
    mid,
    V=[(29.55, 19.75), (31.35, 19.75), (33.15, 19.75), (34.85, 18.1)],
    L=[(21.8, 13.8), (20.1, 13.8), (18.4, 13.8)],
    R2=[(30.2, 12), (32, 12.55)],
    A=[(35.7, 20.7)],
    D=[(38.95, 21.15)],
)
push = dict(
    mid,
    V=[(28.75, 23.75), (30.55, 23.75), (32.35, 23.75), (32.7, 22.05)],
    A=[(35.6, 24.25)],
    D=[(39.7, 24.65)],
    L=[(21.8, 17.85), (20.1, 17.85), (18.4, 17.85)],
)
left = dict(
    mid,
    V=[(26.4, 21.65), (28.2, 21.85), (29.95, 21.8), (31.65, 20.8)],
    A=[(33.6, 22.85)],
    D=[(37.5, 23.15)],
)
stack = dict(
    mid,
    V=[(29.3, 23.65), (31.4, 23.85), (33.5, 23.9), (33.95, 22.05)],
    A=[(36.1, 22.4)],
    D=[(39.7, 24.65)],
)
wall = dict(
    mid,
    V=[(27.9, 26.05), (29.6, 26.6), (31.3, 26.45), (32.2, 24.9)],
    A=[(34.65, 24.35)],
    D=[(39.8, 27)],
    L=[(23.05, 23.4), (21.4, 23.1), (20.55, 21.55)],
    R2=[(29, 21.3), (30.8, 21.3)],
)
seal = dict(
    wall,
    V=[(26.9, 25.15), (28.6, 25.3), (30.45, 25.4), (32.3, 24.9)],
    L=[(23.1, 25.7), (21.35, 25.5), (21.35, 23.8)],
    A=[(34.5, 24.35)],
    D=[(39.8, 28.2)],
)
pin = dict(
    wall,
    V=[(28.35, 29.75), (30.05, 29.65), (31.75, 29.55), (30.95, 27.85)],
    D=[(39.75, 28.3)],
)
refuse = dict(
    walk,
    V=[(29.5, 17.75), (31.3, 17.85), (32.75, 18.95), (34.8, 17.1)],
    A=[(35.8, 18.85)],
    D=[(39, 18)],
)
cases = [refuse, walk, left, mid, push, stack, wall, seal, pin]
stage = dict(start, G=(38.25, 37.75, 0), B=(30, 40, -60), T=(26.05, 35.3, 15))
# routes
g3 = ((39, 31.1), (39.7, 29.1), "D")
g4 = ((38.5, 32), (39.5, 30), "D")
t3 = ((23.95, 25.65, -135), (25.2, 23.1, -135), "V")
b3 = ((29.7, 30.15, -30), (30.7, 26.4, 105), "V", (29.75, 27.4))
b4 = (b3[0], (30.2, 27.3, 110), "V", (29.75, 27.85))
g7 = ((38, 35.25), (38.5, 33), "D")
routes = [
    {},
    {
        "T": ((23.75, 25.9, -105), (26.3, 20.5, -105), "V"),
        "G": ((39.1, 31.15), (40.7, 25.8), "D"),
    },
    {
        "T": ((23.5, 26.5, -165), (22.9, 22.65, -165), "V"),
        "G": ((39, 31.15), (40.3, 27.4), "D"),
    },
    {"T": t3, "B": b3, "G": g3},
    {"T": ((23.75, 25.9, -135), (25, 23.75, -135), "V"), "B": b4, "G": g4},
    {"T": ((23.5, 26.5, 0), (26.05, 23.65, 0), "V"), "G": g4},
    {
        "T": ((23.5, 28.75, -105), (23.4, 26.9, -105), "VL"),
        "B": ((30.4, 31.6, -180), (29.9, 30, -30), "V"),
        "G": ((37.2, 33.5), (38.4, 31.8), "D"),
    },
    {
        "T": ((21.25, 30.75, -45), (21.5, 28.75, -45), "L"),
        "B": ((31.25, 31.25, 165), (29.7, 28.7, -70), "V", (29.75, 29.7)),
        "G": g7,
    },
    {"T": ((23.75, 28.5, 165), (24.5, 29.75, 15), "V")},
    {"K": ((21.5, 27.95), (25.3, 23.15), "V"), "B": b3, "G": g3},
    {"K": ((23.9, 25.45, 90), (25.3, 23.15), "V"), "B": b3, "G": g3},
    {"T": t3, "B": ((29.7, 28.3, -165), b3[1], "V"), "G": g3},
]
cases.extend([mid, mid, mid])

# Keep the timing and assumptions beside the replay rather than modifying the saved openings.
labels = [
    (
        "Hold back",
        "No Advance",
        "Take the empty near marker if safe. Check the return charge before offering the Bloodthirster.",
    ),
    (
        "Normal move",
        "Walk",
        "Two sixes to make both fights. Commit only if clearing the centre is worth a split attack.",
    ),
    (
        "Shade left",
        "+3″",
        "Use the outside shoulder. The Bloodthirster needs the travel distance even with a shorter target gap.",
    ),
    (
        "Centre push",
        "+3″",
        "Fly over the first wall. Charge on foot. Bend Be’lakor’s route around the small lip. Keep the GUO on the right.",
    ),
    (
        "Press closer",
        "+4″",
        "Leave the neck for Be’lakor. Both old movement stops are covered. The GUO ties up the Telemon separately.",
    ),
    (
        "Stack the wall",
        "+4″",
        "Leave Be’lakor back. The tested second landing clips a wing. Send the Bloodthirster left if one activation is enough.",
    ),
    (
        "Fill the gap",
        "+4″ then walk",
        "The Bloodthirster must target both units. Check each gap after casualties. Keep Be’lakor right of him.",
    ),
    (
        "Screen both sides",
        "+4″ then +3″",
        "Split targets. The Bloodthirster takes the three Allarus. Be’lakor takes Trajann. Watch the interrupt.",
    ),
    (
        "Pin the GUO",
        "+4″ then walk",
        "Telemon makes a 6+ charge. Only use this reply if the position survives the fight. Fly on the Bloodthirster charge.",
    ),
    (
        "Lift Skarbrand",
        "+3″ · Realm",
        "Replace the Bloodthirster’s attack. Use Denizens for this landing unless Shadow covers the whole base. There is no further move.",
    ),
    (
        "Walk Skarbrand",
        "+3″ · west",
        "Advance through the narrow western gap on turn one. Physical clearance and exposure decide whether to use this route.",
    ),
    (
        "Surge Be’lakor",
        "+3″ · Surge",
        "A 2+ flying Advance reaches this stop. Spend 1 CP in Charge. On a 1 use the ordinary stop and Surge for the longer charge.",
    ),
]
WEST = [(20, 40.25), (18.15, 38.75), (18, 36.2), (18.65, 34.3), (19, 33.95, 90)]
PIN = (39.15, 32.5)
SUPPORT = {k: [wide(p) for p in groups[k]["centres"]] for k in "HFRNP"}
SUPPORT["P"] = [(x + 0.8, y - 2.45) for x, y in SUPPORT["P"]]
FIXED = sh.union_all(list(units(SUPPORT).values()))
RESERVE = [
    (2.5 + 3.7 * n, 26.65 + d * 2.18, 90)
    for d in range(3)
    for n in range(3 if d < 2 else 1)
]
EXIT = [(10.2 + 3.7 * n, 28.1 + d * 2.2, 90) for d in range(2) for n in range(3)] + [
    (6.5, 30.3, 90)
]


def dist(p, q):
    return math.dist(p[:2], q[:2])


def path(k, points, obstacles, fly=False):
    length = 0
    for p, q in pairwise(points):
        length += dist(p, q)
        if not fly:
            if k == "T":
                assert p[2] == q[2]  # no rotating oval swept with the wrong facing
            assert sweep(k, p, q).disjoint(obstacles), (k, p, q)
    return length


def footprint(k, p):
    return at(k, p, True)


def verify(parts, extra):
    for b in parts:
        assert board.covers(b) and b.disjoint(extra)
    for a, b in combinations(parts, 2):
        assert a.disjoint(b)


def check_red(d, positions, prior=None, adv=0, bend=None):
    blue = sh.union_all([FIXED, *[at(k, p) for k, p in positions.items()]])
    verify(
        [at(k, p) for k, ps in d.items() for p in ps],
        sh.union_all([W, FIXED, *[footprint(k, p) for k, p in positions.items()]]),
    )
    for k, ps in d.items():
        bs = [at(k, p) for p in ps]
        assert coherent(bs) and all(b.distance(blue) > 2 for b in bs)
        if prior is None:
            assert all(Z.covers(b) for b in bs)
        elif k not in static:
            for a, b in zip(prior[k], ps, strict=True):
                via = [bend] if k == "D" and bend else []
                # Infantry can cross these walls. Cap all four led models at the slower 7".
                walk = path(k, [a, *via, b], W, fly=k not in ("A", "D"))
                assert walk <= {"D": 10, "A": 9}.get(k, 7) + adv, (k, a, b, walk)


def check_reserve(enemy, blue, exit_test):
    # Optional alternative, never superimpose on the Bloodthirster's left approach.
    arrival = [at("J", p) for p in RESERVE]
    verify(arrival, sh.union_all([W, blue]))
    assert len(arrival) == len(M["deepStrikeMarkers"]) == 7 and coherent(arrival)
    gap = sh.union_all(arrival).distance(enemy)
    assert gap > 8
    if exit_test:
        ends = [at("J", p) for p in EXIT]
        verify(ends, sh.union_all([W, blue]))
        assert coherent(ends) and sh.union_all(ends).distance(enemy) > 2
        for a, b in zip(RESERVE, EXIT, strict=True):
            assert path("J", [a, b], sh.union_all([W, enemy])) <= 10
    return gap


def play(i):
    d = cases[i]
    stage1 = dict(stage)
    if i == 10:
        stage1["K"] = WEST[-1]

    def monster_shapes(positions):
        return [footprint(k, p) for k, p in positions.items()]

    def friendly(positions):
        return sh.union_all([*monster_shapes(positions), FIXED])

    # Move the Bloodthirster before Be’lakor slides into his old space.
    working = dict(start)
    for k in "GTBK":
        way = WEST if k == "K" and i == 10 else [stage1[k]]
        length = path(k, [start[k], *way], W, fly=k in "TB")
        assert length <= groups[k]["move"] - (2 if k in "TB" else 0) + (
            1 if i == 10 and k == "K" else 0
        )
        working[k] = stage1[k]
        verify(monster_shapes(working), sh.union_all([W, FIXED]))
    blue = friendly(stage1)
    two = 6 <= i <= 8
    check_red(red, start)
    if two:
        check_red(push, start, red, 4, (38.75, 19))
    first = push if two else red
    bend = None if two or i in (0, 2) else (38.75, 19) if i in (4, 5) else (39, 18)
    adv = [0, 0, 3, 3, 4, 4, 0, 3, 0, 3, 3, 3][i]
    check_red(d, stage1, first, adv, bend)
    before = units(d)
    reserve_gap = check_reserve(sh.union_all(list(before.values())), blue, i == 7)
    if i == 8:
        # The return attack is conditional on this same board after the fight.
        d = dict(d, D=[PIN])
        finish = at("D", PIN)
        assert path("D", [pin["D"][0], PIN], W) <= 6
        assert 5 < before["D"].distance(at("G", stage["G"])) <= 6
        assert 0 < finish.distance(at("G", stage["G"])) < 1
        assert all(finish.distance(at(k, stage[k])) > 2 for k in "BTK")
        verify(
            [finish],
            sh.union_all([W, blue, *[b for k, b in before.items() if k != "D"]]),
        )
    enemies = units(d)
    enemy = sh.union_all(list(enemies.values()))
    block = sh.union_all([W, enemy, FIXED])
    order = routes[i]
    after = dict(stage1)
    moves = {k: v[0] for k, v in order.items()}
    if "B" in order and "K" not in order:
        moves["K"] = (32.5, 40.75, 0)
    if i == 0:
        moves["T"] = (29.5, 26.2, 30)
    if i == 9:
        del after["K"]
    result = {}
    for k, p in moves.items():
        if i == 9 and k == "K":
            assert at(k, p).distance(enemy) > 6
            length = None
        else:
            length = path(k, [after[k], p], sh.union_all([W, enemy]), fly=k in "TB")
            assert length <= groups[k]["move"] - (2 if k in "TB" else 0) + (
                2 if k == "B" and i == 11 else 0
            )
        assert at(k, p).distance(enemy) > 2
        after[k] = p
        verify(monster_shapes(after), block)
        result[k] = {"move": length}
    final = dict(after)
    for k, (m, f, targets, *via) in order.items():
        flying = i == 8 and k == "T"
        travel = path(k, [m, *via, f], sh.union_all([W, enemy]), fly=flying)
        gap = max(at(k, m).distance(enemies[j]) for j in targets)
        hit = {j for j, b in enemies.items() if at(k, f).distance(b) <= 2}
        assert hit == set(targets) and at(k, f).distance(enemy) < 1
        assert gap <= 12 and at(k, f).distance(enemy) < at(k, m).distance(enemy)
        roll = math.ceil(max(gap, travel)) + (2 if flying else 0)
        assert 3 <= roll <= 12
        result[k].update(
            gap=gap, travel=travel, roll=roll, targets=targets, via=via, fly=flying
        )
        final[k] = f
        # Both success and failure of earlier charges leave room for this endpoint.
        for j in final:
            if j != k:
                assert footprint(k, f).disjoint(footprint(j, after[j]))
        verify(monster_shapes(final), block)
    print(
        labels[i][0],
        ", ".join(f"{k} {v['roll']}+" for k, v in result.items() if "roll" in v),
        f"reserve {reserve_gap:.2f}",
    )
    return {
        "label": labels[i],
        "stage": stage1,
        "first": first,
        "red": d,
        "after": after,
        "final": final,
        "result": result,
        "second": two,
        "via": bend,
        "reserve": reserve_gap,
    }


def visible(gun, target):
    # Sample direct sight, including the wing proxy. Like the draft, this is a 2D screen.
    import numpy as np

    origins = np.array(gun.simplify(0.05).exterior.coords)
    ends = np.array(target.simplify(0.05).exterior.coords)
    rays = sh.linestrings(
        np.stack(np.broadcast_arrays(origins[:, None, :], ends[None, :, :]), axis=2)
    ).flatten()
    for piece in [*cover, W]:
        if piece is not W and (piece.intersects(gun) or piece.intersects(target)):
            continue
        rays = rays[~sh.intersects(piece, rays)]
        if not len(rays):
            return False
    return True


cover = [rot(polygon(t)) for t in L["terrain"] if t.get("obscuring")]


def tank_test():
    # Keep the illustrated Frame orientation and sample 1" translations. Test endpoints,
    # allowing a 10" ground route if clear or an 8" flight. Other units may move first.
    origin = static["C"][0]
    targets = {k: footprint(k, v) for k, v in stage.items()}
    targets["west"] = footprint("K", WEST[-1])
    targets.update(
        {k: sh.union_all([at(k, p) for p in ps]) for k, ps in SUPPORT.items()}
    )
    sightings = {}
    for dx, dy in sorted(
        ((x, y) for x in range(-10, 11) for y in range(-10, 11)),
        key=lambda p: math.hypot(*p),
    ):
        pt = origin[0] + dx, origin[1] + dy
        d = dist(origin, pt)
        if d > 10:
            continue
        tank = at("C", pt)
        if (
            not board.covers(tank)
            or tank.intersects(W)
            or (d > 8 and sweep("C", origin, pt).intersects(W))
        ):
            continue
        for k, b in targets.items():
            if k in sightings or tank.distance(b) > (18 if k in stage else 48):
                continue
            if any(visible(tank, p) for p in sh.get_parts(b)):
                sightings[k] = (round(d, 2), pt)
    print("Sampled tank exposures", sightings)


def points(shape):
    return [
        [round(x, 3), round(y, 3)] for x, y in shape.simplify(0.009).exterior.coords
    ]


def check_rear(positions):
    # Clip plausible centres of an arriving 40 mm base in the rear 10 inches.
    radius = 40 / 50.8
    area = (
        board.buffer(-radius)
        .intersection(sh.box(0, 34, 60, 44))
        .difference(W.buffer(radius))
    )
    for b in [*units(SUPPORT).values(), *[at(k, p) for k, p in positions.items()]]:
        area = area.difference(b.buffer(8 + radius, quad_segs=64))
    return area


def main():
    assert D["revision"] == "December 2026" and L["id"] == "PF-TH-C"
    data = [play(i) for i in range(len(cases))]
    tank_test()
    for p, q in zip(groups["P"]["centres"], SUPPORT["P"], strict=True):
        assert path("P", [wide(p), q], W) < groups["P"]["move"]
    assert check_rear(dict(data[3]["final"], K=start["K"])).area > 1
    for i in (3, 4, 6, 7, 11):
        for moment in ["after", "final"]:
            assert check_rear(data[i][moment]).is_empty, (i, moment)
    near = next(
        rot(polygon(t))
        for t in L["terrain"]
        if t.get("objective", {}).get("type") == "central"
        and rot(polygon(t)).centroid.y > 22
    )
    for i in (3, 4, 6):
        assert at("G", data[i]["final"]["G"]).intersects(near)
    for i in (3, 4):
        for k in "TB":
            old = {"T": (29.05, 25.8), "B": (36.05, 23.6)}[k]
            assert (
                at(k, old).distance(sh.union_all(list(units(cases[i]).values()))) <= 2
            )
    keys = set(red) | set(SUPPORT) | set(start) | {"J"}
    shapes = {
        k: {"base": points(template(k)), "outline": points(template(k, 0, True))}
        for k in sorted(keys)
    }
    obj = [points(rot(polygon(t))) for t in L["terrain"] if t.get("objective")]
    packet = {
        "cases": data,
        "walls": [points(w) for w in W.geoms],
        "cover": [points(s) for s in cover],
        "zones": [points(rot(polygon(z))) for z in L["deploymentZones"]],
        "obj": obj,
        "shapes": shapes,
        "start": start,
        "red": red,
        "support": SUPPORT,
        "west": WEST,
        "arrival": RESERVE,
        "exit": EXIT,
    }
    html = Path(__file__).with_suffix(".html").read_text()
    dest = C / "countercharge.html"
    dest.write_text(
        html.replace("REPLAY_PLACEHOLDER", json.dumps(packet, separators=(",", ":")))
    )
    print(dest)


if __name__ == "__main__":
    main()
