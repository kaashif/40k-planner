# /// script
# dependencies = ["shapely>=2"]
# ///
"""Independent checks on actual planner markers, in inches. Called by check-deployment.mjs."""

import json
import math
import sys
from collections import Counter, defaultdict
from itertools import combinations

import shapely as sh
from shapely.affinity import rotate, scale, translate

BOARD = sh.box(0, 0, 44, 60)


def polygon(item):
    return sh.Polygon([(p["y"], p["x"]) for p in item["points"]]).buffer(0)


def base(m):
    x, y = m["x"], m["y"]
    w, h = m["widthMm"] / 50.8, m["heightMm"] / 50.8
    shape = (
        sh.box(x - w, y - h, x + w, y + h)
        if m.get("shape") == "hull"
        else scale(sh.Point(x, y).buffer(w, quad_segs=96), 1, h / w)
    )
    return rotate(shape, m.get("angle", 0), origin=(x, y))


def coherent(bases):
    seen = {0}
    while True:
        more = {
            i
            for i, b in enumerate(bases)
            if i not in seen and any(b.distance(bases[j]) <= 2.001 for j in seen)
        }
        if not more:
            break
        seen.update(more)
    return len(seen) == len(bases) and all(
        a.distance(b) <= 9.001 for a, b in combinations(bases, 2)
    )


def check(army, brief, checks, plan, layout, examples):
    errors, warnings = [], []
    results = {"layout": layout["id"]}
    zones = {z["type"]: polygon(z) for z in layout["deploymentZones"]}
    walls = sh.union_all([polygon(t) for t in layout["terrain"] if t.get("feature")])
    objectives = defaultdict(list)
    for t in layout["terrain"]:
        if t.get("objective"):
            objectives[t["objective"]["type"]].append(polygon(t))
    goals = {
        k: min(v, key=lambda p: p.centroid.distance(zones["player"]))
        for k, v in objectives.items()
    }
    units = {u["id"]: u for u in army["units"]}
    groups = {g["id"]: g for g in brief["groups"]}
    if sum(u["points"] for u in units.values()) != brief["points"]:
        errors.append("Roster points differ from the brief")
    counts = Counter()
    reserved = set()
    on_table = set()
    footprints = defaultdict(list)
    table = []
    enemy = []
    enemy_units = defaultdict(list)
    enemy_reserves = set()
    positions = {}
    for reserve, markers in [
        (False, plan["markers"]),
        (True, plan.get("deepStrikeMarkers", [])),
    ]:
        for m in markers:
            if m["side"] == "red":
                key = m.get("rosterUnitId", "unidentified")
                if reserve:
                    enemy_reserves.add(key)
                else:
                    piece = base(m)
                    if (
                        not BOARD.covers(piece)
                        or piece.intersects(walls)
                        or any(piece.intersection(p).area > 1e-6 for p in enemy)
                    ):
                        errors.append("Check opposing marker placement for " + key)
                    enemy.append(piece)
                    enemy_units[key].append(enemy[-1])
                continue
            uid = m.get("rosterUnitId")
            if uid not in units:
                errors.append(f"Unknown friendly roster entry at marker {m['id']}")
                continue
            u = units[uid]
            counts[uid] += 1
            parent = u.get("attachedTo", uid)
            key = units[parent]["label"]
            if key not in groups:
                errors.append(f"{key} absent from brief")
            if m.get("unitId") != parent:
                errors.append(f"{uid} has incorrect attachment or group ID")
            if sorted([u["baseMm"], u.get("heightMm", u["baseMm"])]) != sorted(
                [m["widthMm"], m["heightMm"]]
            ) or m.get("shape") != u.get("shape"):
                errors.append(f"{uid} base shape or size changed")
            if m.get("moveInches", u["movementInches"]) != u["movementInches"]:
                errors.append(f"{uid} movement changed")
            if reserve:
                reserved.add(key)
                continue
            on_table.add(key)
            shape = base(m)
            if not BOARD.covers(shape):
                errors.append(f"{key} off board")
            if shape.intersection(walls).area > 1e-6:
                errors.append(f"{key} on a terrain feature")
            elif shape.distance(walls) < 0.1:
                warnings.append(f"{key} within 0.1″ of a terrain feature")
            for other, p in table:
                if shape.intersection(p).area > 1e-6:
                    errors.append(f"{key} overlaps {other}")
            footprints[key].append(shape)
            table.append((key, shape))
            for wing in m.get("outlines", []):
                if not BOARD.covers(sh.Polygon(wing)):
                    warnings.append(f"{key} wing overhangs the board")
    results["exampleKeys"] = []
    for drop in examples:
        piece = base(drop)
        if (
            not zones["opponent"].covers(piece)
            or piece.intersects(walls)
            or any(piece.intersects(x) for x in enemy)
        ):
            errors.append("Illegal example drop for " + drop["unit"])
        enemy_units[drop["key"]].append(piece)
        enemy.append(piece)
        if drop["key"] not in results["exampleKeys"]:
            results["exampleKeys"].append(drop["key"])
    for key, shapes in enemy_units.items():
        if key != "unidentified" and not coherent(shapes):
            errors.append("Incoherent opposing group " + key)
    if examples:
        warnings.append(
            "Example enemy positions. Replace with actual drops and recheck both lanes."
        )
    for uid, u in units.items():
        if counts[uid] != u["models"]:
            errors.append(f"{uid} has {counts[uid]} of {u['models']} models")
    for k in on_table & reserved:
        errors.append(f"{k} split between deployment and reserves")
    expected = {k for k, g in groups.items() if g.get("reserve")}
    if reserved != expected:
        errors.append("Reserve choices differ from brief")
    points = sum(
        u["points"]
        for u in units.values()
        if units[u.get("attachedTo", u["id"])]["label"] in reserved
    )
    results["reservePoints"] = points
    if points > brief["reserveCap"]:
        errors.append("Reserve cap exceeded")
    placed = {k: sh.union_all(v) for k, v in footprints.items()}
    positions.update(placed)
    for m in plan["markers"]:
        if m["side"] != "blue" or m.get("rosterUnitId") not in units:
            continue
        k = units[m["rosterUnitId"]]["label"]
        for wing in m.get("outlines", []):
            for other, u in placed.items():
                if other != k and sh.Polygon(wing).intersects(u):
                    warnings.append(f"{k} wing above {other}. Check physical fit.")
    for k, u in placed.items():
        g = groups.get(k, {})
        if not coherent(footprints[k]):
            errors.append(f"{k} disconnected or beyond coherency")
        if g.get("infiltrate"):
            if (
                min(u.distance(x) for x in [zones["opponent"], *enemy])
                <= g["infiltrate"] + 0.0001
            ):
                errors.append(f"{k} inside enemy infiltration exclusion")
            if not enemy:
                warnings.append(
                    "Enemy positions absent. Recheck infiltration after actual drops."
                )
        elif not zones["player"].covers(u):
            errors.append(f"{k} outside deployment zone")
        if any(u.intersection(p).area > 1e-6 for p in enemy):
            errors.append(f"{k} overlaps an enemy")
        if g.get("goal") == "home" and not u.intersects(goals["home"]):
            errors.append(f"{k} misses home")
        if g.get("link"):
            other, limit = g["link"]
            if other not in placed or u.distance(placed[other]) > limit:
                errors.append(f"{k} outside {other} support")
        if g.get("advanceBy"):
            delta = g["advanceBy"]
            end = translate(u, *delta)
            paths = [
                shape.union(translate(shape, *delta)).convex_hull
                for shape in footprints[k]
            ]
            move = next(m["movementInches"] for m in units.values() if m["label"] == k)
            needed = math.ceil(math.hypot(*delta) - move)
            results[k + "Advance"] = needed
            if (
                needed > 6
                or not BOARD.covers(end)
                or not end.intersects(goals[g["goal"]])
                or any(
                    path.intersects(walls)
                    or any(path.intersects(p) for j, p in placed.items() if j != k)
                    for path in paths
                )
            ):
                errors.append(f"{k} cannot complete the specified Advance")
        if g.get("walkTo"):
            x, y = g["walkTo"]
            end = translate(u, x - u.centroid.x, y - u.centroid.y)
            positions[k + " after walk"] = end
            path = u.union(end).convex_hull
            move = next(m["movementInches"] for m in units.values() if m["label"] == k)
            distance = u.centroid.distance(end.centroid)
            results[k + "Walk"] = round(distance, 3)
            if (
                distance > move + 0.0001
                or not BOARD.covers(end)
                or end.intersects(walls)
                or any(path.intersects(v) for j, v in placed.items() if k != j)
                or any(
                    not end.intersects(goals[goal])
                    for goal in g.get("walkGoals", ["expansion", "central"])
                )
            ):
                errors.append(f"{k} cannot complete the specified objective walk")
            if path.intersects(walls):
                warnings.append(
                    f"{k} walk crosses terrain. Check height and movement permission."
                )
            if checks.get("aura") in placed:
                results[k + "EndAuraGap"] = round(
                    end.distance(placed[checks["aura"]]), 3
                )
                if results[k + "EndAuraGap"] > checks["radius"]:
                    warnings.append(f"{k} leaves aura on the walk")
    results["enemyReserves"] = sorted(enemy_reserves)
    results["enemyZoneGaps"] = {
        k: v.distance(zones["opponent"]) for k, v in positions.items()
    }
    results["enemyGaps"] = {
        key: {k: min(v.distance(b) for b in shapes) for k, v in positions.items()}
        for key, shapes in enemy_units.items()
    }
    if enemy_reserves.intersection(enemy_units):
        errors.append("An opposing unit is split across table and reserves")
    if checks.get("bait"):
        bait = checks["bait"].get("unit")
        counter = checks["bait"].get("counter")
        if counter == bait or counter not in placed or bait not in placed:
            errors.append("Bait requires a separate deployed countercharger")
        else:
            distance = placed[bait].distance(placed[counter])
            results["counterGapToBait"] = round(distance, 3)
            if (
                distance
                > min(
                    u["movementInches"]
                    for u in units.values()
                    if units[u.get("attachedTo", u["id"])]["label"] == counter
                )
                + 12
            ):
                errors.append("Countercharger out of reach of bait")
            scenario = checks["bait"]
            attacker = next(
                (m for m in examples if m["unit"] == scenario.get("attacker")), None
            )
            if attacker:
                contact = base(
                    {
                        **attacker,
                        "x": scenario["contact"][0],
                        "y": scenario["contact"][1],
                    }
                )
                corridor = base(attacker).union(contact).convex_hull
                if (
                    contact.distance(placed[bait]) > 1
                    or corridor.intersects(walls)
                    or any(corridor.intersects(u) for u in placed.values())
                    or any(
                        corridor.distance(u) <= 2
                        for k, u in placed.items()
                        if k != bait
                    )
                ):
                    errors.append("Recheck the example attacker's route to bait")
                start = placed[counter]

                def at(point):
                    return translate(
                        start, point[0] - start.centroid.x, point[1] - start.centroid.y
                    )

                stage = at(scenario["stage"])
                land = at(scenario["land"])
                penalty = scenario["flyPenalty"]
                travel = start.centroid.distance(stage.centroid)
                move = next(
                    u["movementInches"] for u in units.values() if u["label"] == counter
                )
                charge = math.ceil(
                    max(stage.distance(contact), stage.centroid.distance(land.centroid))
                    + penalty
                )
                results["counterRoute"] = {
                    "move": round(travel, 3),
                    "gap": round(stage.distance(contact), 3),
                    "charge": charge,
                    "endGap": round(land.distance(contact), 3),
                }
                if (
                    travel > move - penalty
                    or stage.distance(contact) <= 2
                    or charge > 12
                    or land.distance(contact) > 1
                    or any(
                        not BOARD.covers(p)
                        or p.intersects(walls)
                        or p.intersects(contact)
                        or any(
                            p.intersects(v) for k, v in placed.items() if k != counter
                        )
                        for p in (stage, land)
                    )
                ):
                    errors.append("Recheck flying countercharge endpoints and dice")
            warnings.append(
                "Check countercharge after placing the attacker, including screens, terrain, pile-in and consolidation."
            )
    if checks.get("aura"):
        source = checks["aura"]
        if source not in placed:
            errors.append("Missing aura source")
        else:
            results["auraGaps"] = {
                k: round(u.distance(placed[source]), 3) for k, u in placed.items()
            }
            for k in checks.get("protect", []):
                if (
                    k not in placed
                    or placed[k].distance(placed[source]) > checks["radius"]
                ):
                    errors.append(f"{k} outside required aura")
    if checks.get("arrivalMm"):
        r = checks["arrivalMm"] / 50.8

        def gap(region, keys):
            denial = sh.union_all([placed[k] for k in keys if k in placed]).buffer(
                checks["exclusion"] + r - 0.02, quad_segs=64
            )
            hole = region.intersection(BOARD.buffer(-r)).difference(denial)
            if hole.is_empty:
                return None
            p = hole.representative_point()
            return [round(p.x, 2), round(p.y, 2)]

        rear = sh.box(checks.get("rearLeft", 0), 60 - checks["rearDepth"], 44, 60)
        for name, area, keys in [
            ("zone", zones["player"], placed),
            ("rear", rear, checks["anchors"]),
        ]:
            hole = gap(area, keys)
            results[name + "Covered"] = hole is None
            if hole:
                errors.append(
                    f"{name} screen has an unchecked pocket near {hole}. Test terrain and full enemy unit."
                )
        results["screenLosses"] = {
            k: gap(rear, [j for j in checks["anchors"] if j != k])
            for k in checks["anchors"]
        }
    if checks.get("scoutLane"):
        lane = checks["scoutLane"]
        x, y = lane["x"], lane["y"]
        start = sh.Point(x, y).buffer(lane["baseMm"] / 50.8, quad_segs=64)
        if not zones["opponent"].covers(start) or start.intersects(walls):
            errors.append("Invalid example Scout origin")
        end = translate(start, *lane.get("delta", [0, lane["move"]]))
        blocker = lane.get("blocker", "N")
        if blocker not in placed or placed[blocker].distance(end) > 8:
            errors.append("Scout endpoint open for the specified lane")
        key = next(
            (k for k in enemy_units if k.endswith(":" + lane.get("id", ""))), None
        )
        if key and blocker in placed:
            # For circular Scouts, overestimate the move disk and slightly shrink
            # denial. Every legal endpoint is included, even through walls.
            radius = lane["baseMm"] / 50.8
            possible = sh.union_all(
                [
                    b.centroid.buffer(lane["move"] + 0.002, quad_segs=96)
                    for b in enemy_units[key]
                ]
            )
            legal = possible.intersection(BOARD.buffer(-radius)).difference(
                placed[blocker].buffer(8 + radius - 0.002, quad_segs=96)
            )
            if legal.is_empty:
                errors.append("No Scout endpoints found. Recheck starting positions.")
            else:
                results["afterScout"] = {
                    key: {
                        k: max(
                            8.000001 if k == blocker else 0, p.distance(legal) - radius
                        )
                        for k, p in positions.items()
                    }
                }
                results["scoutForwardLimit"] = (
                    math.ceil(
                        1000
                        * (
                            legal.bounds[3]
                            - max(b.centroid.y for b in enemy_units[key])
                        )
                    )
                    / 1000
                )
                warnings.append(
                    "Scout bound includes lateral endpoints. Check group coherency, walls and redeploys."
                )
        else:
            warnings.append(
                "Scout test covers a single file. Recheck diagonals and the other flank."
            )
    return {
        "errors": sorted(set(errors)),
        "warnings": sorted(set(warnings)),
        "measurements": results,
    }


if __name__ == "__main__":
    print(json.dumps(check(**json.load(sys.stdin))))
