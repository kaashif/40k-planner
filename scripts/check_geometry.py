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
from deployment_routes import objective_search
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


def heroic_route(bait, placed, walls, enemy, wings, errors, warnings):
    """One straight, grounded response to a hypothetical end of Charge phase."""
    scenario = bait["heroic"]
    counter = bait["counter"]
    start = placed[counter]
    contacts = [
        sh.Point(x, y).buffer(mm / 50.8, quad_segs=96)
        for x, y, mm in scenario["contacts"]
    ]
    squad = sh.union_all(contacts)
    # This branch offers one unit and leaves every other friendly unit unengaged.
    if (
        not contacts
        or not coherent(contacts)
        or not BOARD.covers(squad)
        or squad.intersects(walls)
        or any(a.intersects(b) for a, b in combinations(contacts, 2))
        or any(squad.intersects(p) for p in [*placed.values(), *enemy])
        or squad.distance(placed[bait["unit"]]) > 1
        or any(squad.distance(p) <= 2 for k, p in placed.items() if k != bait["unit"])
    ):
        errors.append("Heroic requires a coherent charge finish engaging only the bait")
        return None
    dx, dy = (a - b for a, b in zip(scenario["land"], start.centroid.coords[0]))
    end = translate(start, dx, dy)
    path = start.union(end).convex_hull
    gap = start.distance(squad)
    travel = math.hypot(dx, dy)
    # No normal move, flight or pivot is included. The roll must allow both
    # selecting the charging unit and reaching the nominated landing.
    charge = math.ceil(max(gap, travel))
    obstacles = [walls, squad, *enemy, *(v for k, v in placed.items() if k != counter)]
    if (
        start.geom_type != "Polygon"
        or charge > 12
        or not BOARD.covers(path)
        or any(path.intersects(p) for p in obstacles)
        or any(min(start.distance(p), end.distance(p)) <= 2 for p in enemy)
        or end.distance(squad) > 1
    ):
        errors.append("Recheck the grounded Heroic route, charge distance and landing")
        return None
    for wing in wings:
        land = translate(wing, dx, dy)
        if not BOARD.covers(land) or any(land.intersects(p) for p in obstacles):
            warnings.append("Heroic landing has wing overhang. Check physical fit.")
    warnings.append(
        "Example Heroic only. Recheck actual charge ends, CP, free wings, pile-ins and their first activation."
    )
    aura_gap = None
    if scenario.get("aura"):
        source, radius = scenario["aura"]
        if (
            source not in placed
            or source == counter
            or placed[source].distance(end) > radius
        ):
            errors.append(f"Heroic landing loses {source} aura")
        else:
            aura_gap = round(placed[source].distance(end), 3)
    return {
        "auraGap": aura_gap,
        "gap": round(gap, 3),
        "travel": round(travel, 3),
        "charge": charge,
        "endGap": round(end.distance(squad), 3),
        "models": len(contacts),
    }


def middle_routes(spec, placed, units, objectives, walls, enemy, errors):
    """Test a round model's route prefixes and a shared next-turn scoring spot."""
    key = spec["unit"]
    data = next(u for u in units.values() if u["label"] == key)
    if (
        key not in placed
        or data["models"] != 1
        or data.get("heightMm", data["baseMm"]) != data["baseMm"]
    ):
        errors.append("Middle routes need a single deployed round base")
        return {}, {}
    start = placed[key].centroid.coords[0]
    radius = data["baseMm"] / 50.8
    move = data["movementInches"]
    mid = objectives["central"]

    def at(point):
        return sh.Point(point).buffer(radius, quad_segs=96)

    def touches(base):
        return sum(base.intersection(o).area > 1e-6 for o in mid)

    def measure(points, others):
        line = sh.LineString(points)
        if (
            not BOARD.buffer(-radius).covers(line)
            or line.distance(walls) < radius
            or any(line.distance(o) < radius for o in others)
            or any(line.distance(o) <= radius + 2 for o in enemy)
        ):
            errors.append(f"Blocked middle route for {key} to {points[-1]}")
        return line.length

    # A lower bound ignores obstacles. A point in both buffered footprints
    # can reach both objectives with the same base. Never infer a legal path.
    sectors = [o.buffer(radius + 0.001, quad_segs=96) for o in mid]
    both = sh.union_all([a.intersection(b) for a, b in combinations(sectors, 2)])
    result = {"move": move, "stops": [], "finishContacts": touches(at(spec["finish"]))}
    if not both.is_empty:
        result["twoMinimum"] = round(sh.Point(start).distance(both), 3)
    if result["finishContacts"] < 2:
        errors.append("Middle finish does not touch two central objectives")
    others = {k: p for k, p in placed.items() if k != key}
    moved = {}
    # Move the scoring model first. Check straight grounded support moves
    # in the stated order. Check any specified rotation at the landing.
    for i in spec["stops"]:
        route = [start, *spec["waypoints"][: i + 1]]
        finish = route[-1]
        distance = measure(route, others.values())
        roll = max(0, math.ceil(distance - move))
        if roll > 6:
            errors.append(f"Unreachable middle stop for {key} on a D6 Advance")
        spot = at(finish)
        after = {**placed, key: spot}
        gaps = {}
        for k, (x, y) in spec.get("support", {}).items():
            if k not in after:
                errors.append(f"Missing middle support {k}")
                continue
            a = after[k]
            dx, dy = x - a.centroid.x, y - a.centroid.y
            end = translate(a, dx, dy)
            path = a.union(end).convex_hull
            turn = spec.get("supportTurns", {}).get(k, 0)
            if turn:
                # Enclose the entire rotation of an oval by its major radius.
                turn_radius = max(math.dist((x, y), p) for p in end.exterior.coords)
                path = path.union(
                    sh.Point(x, y).buffer(turn_radius + 0.001, quad_segs=96)
                )
                end = rotate(end, turn, origin=(x, y))
            allowance = next(
                u["movementInches"] for u in units.values() if u["label"] == k
            )
            if (
                math.hypot(dx, dy) > allowance
                or not BOARD.covers(path)
                or path.intersects(walls)
                or any(path.intersects(p) for j, p in after.items() if j != k)
                or any(path.distance(p) <= 2 for p in enemy)
            ):
                errors.append(f"Blocked middle support route for {k} at stop {i}")
            after[k] = end
        for k in spec.get("support", {}):
            if k not in after:
                continue
            target = spec.get("supportTarget", {}).get(k, key)
            if target == k or target not in after:
                errors.append(f"Invalid support target for {k}")
                continue
            gaps[k] = round(after[k].distance(after[target]), 3)
            if gaps[k] > 6:
                errors.append(f"{target} loses close support from {k} at stop {i}")
        onward = measure(
            [finish, spec["finish"]], [v for k, v in after.items() if k != key]
        )
        next_roll = max(0, math.ceil(onward - move))
        if next_roll > 6:
            errors.append(f"Middle finish unreachable after stop {i}")
        moved[f"{key} stop {i}"] = after
        result["stops"].append(
            {
                "index": i,
                "travel": round(distance, 3),
                "advance": roll,
                "contacts": touches(spot),
                "supportGaps": gaps,
                "nextTravel": round(onward, 3),
                "nextAdvance": next_roll,
            }
        )
    # Cover a normal move and every possible D6 result. Prefer immediate
    # contacts, then the shortest remaining route to the shared finish.
    result["byRoll"] = []
    for die in range(7):
        choices = [v for v in result["stops"] if v["advance"] <= die]
        if not choices:
            errors.append(f"No middle fallback for {key} with {move + die}″")
            continue
        best = max(choices, key=lambda v: (v["contacts"], -v["nextTravel"]))
        result["byRoll"].append(best["index"])
    # All prefixes share the same escort positions. These second moves use
    # Take to the Skies, so only the endpoints and reduced allowance apply.
    if spec.get("flyTo") and moved:
        final = {**next(iter(moved.values())), key: at(spec["finish"])}
        result["flySupport"] = {}
        for k, (x, y) in spec["flyTo"].items():
            if k not in final:
                continue
            a = final[k]
            dx, dy = x - a.centroid.x, y - a.centroid.y
            end = translate(a, dx, dy)
            allowance = (
                next(u["movementInches"] for u in units.values() if u["label"] == k) - 2
            )
            distance = math.hypot(dx, dy)
            if (
                distance > allowance
                or not BOARD.covers(end)
                or end.intersects(walls)
                or any(end.intersects(p) for j, p in final.items() if j != k)
                or any(end.distance(p) <= 2 for p in enemy)
                or end.distance(final[key]) > 6
            ):
                errors.append(f"Recheck flying support from {k} at the middle finish")
            result["flySupport"][k] = {
                "distance": round(distance, 3),
                "gap": round(end.distance(final[key]), 3),
            }
            final[k] = end
    return result, moved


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
    if checks.get("homeDiagonal"):
        # A 45 degree line in portrait inches through the inward footprint corner.
        corner = min(
            goals["home"].exterior.coords, key=lambda p: math.dist(p, (22, 30))
        )
        sx, sy = (1 if a > b else -1 for a, b in zip(corner, (22, 30)))
        results["homeCorner"] = corner
        results["diagonalClearance"] = {}
        behind = sh.Polygon(
            [
                (corner[0] + sx * a, corner[1] + sy * b)
                for a, b in [(100, -100), (100, 100), (-100, 100)]
            ]
        )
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
            (
                not zones["opponent"].covers(piece)
                if not drop.get("infiltrates")
                else not BOARD.covers(piece) or piece.distance(zones["player"]) <= 8
            )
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
    wings = defaultdict(list)
    for m in plan["markers"]:
        if m["side"] != "blue" or m.get("rosterUnitId") not in units:
            continue
        k = units[m["rosterUnitId"]]["label"]
        for wing in m.get("outlines", []):
            wings[k].append(sh.Polygon(wing))
            for other, u in placed.items():
                if other != k and sh.Polygon(wing).intersects(u):
                    warnings.append(f"{k} wing above {other}. Check physical fit.")
    moved = {}
    if spec := checks.get("middle"):
        results["middle"], moved = middle_routes(
            spec, placed, units, objectives, walls, enemy, errors
        )
        for label, after in moved.items():
            positions[label] = after[spec["unit"]]
        warnings.append(
            "Middle routes assume an open lane. Check actual opposition, wing fit and support before committing."
        )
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
        if checks.get("homeDiagonal") and not g.get("infiltrate"):
            margin = min(
                (sx * (x - corner[0]) + sy * (y - corner[1])) / math.sqrt(2)
                for x, y in sh.get_coordinates(u)
            )
            results["diagonalClearance"][k] = round(margin, 3)
            if k == checks.get("onDiagonal") and margin > 0.01:
                errors.append(
                    f"{k} must touch the home diagonal, currently {margin:.2f}″ behind"
                )
            if margin < -0.0001:
                errors.append(f"{k} crosses home diagonal by {-margin:.2f}″")
        if any(u.intersection(p).area > 1e-6 for p in enemy):
            errors.append(f"{k} overlaps an enemy")
        if g.get("goal") == "home" and not u.intersects(goals["home"]):
            errors.append(f"{k} misses home")
        if k in checks.get("homeEdge", []):
            n = sum(
                b.intersection(goals["home"]).area > 1e-6
                and b.distance(goals["home"].boundary) <= 0.5
                for b in footprints[k]
            )
            results.setdefault("homeContacts", {})[k] = n
            if n != len(footprints[k]):
                errors.append(
                    f"{k} has only {n}/{len(footprints[k])} bases on the home edge"
                )
        if g.get("link"):
            other, limit = g["link"]
            if other not in placed or u.distance(placed[other]) > limit:
                errors.append(f"{k} outside {other} support")
        if g.get("advanceBy") or g.get("advanceTo"):
            starts = footprints[k]
            if g.get("advanceTo"):
                if len(g["advanceTo"]) != len(starts):
                    errors.append(f"{k} needs one Advance endpoint per model")
                    continue
                deltas = [
                    (x - b.centroid.x, y - b.centroid.y)
                    for (x, y), b in zip(g["advanceTo"], starts)
                ]
            else:
                deltas = [g["advanceBy"]] * len(starts)
            ends = [translate(b, *d) for b, d in zip(starts, deltas)]
            end = sh.union_all(ends)
            paths = [a.union(b).convex_hull for a, b in zip(starts, ends)]
            move = next(m["movementInches"] for m in units.values() if m["label"] == k)
            needed = max(
                0, math.ceil(max(math.hypot(*d) for d in deltas) - move - 1e-6)
            )
            results[k + "Advance"] = needed
            positions[k + " after Advance"] = end
            # Some scoring routes pass through the countercharger's old position.
            # Check each possible end of the middle move before advancing the tail.
            boards = [placed]
            if g.get("advanceAfterMiddle"):
                if not moved:
                    errors.append(f"{k} needs a checked middle move first")
                else:
                    boards = list(moved.values())
                source = checks.get("aura")
                if source in placed:
                    gap = max(end.distance(b[source]) for b in boards)
                    results[k + "EndAuraGap"] = round(gap, 3)
                    if gap > checks["radius"]:
                        warnings.append(f"{k} leaves aura after the middle move")
            if (
                needed > 6
                or not BOARD.covers(end)
                or not coherent(ends)
                or any(a.intersection(b).area > 1e-6 for a, b in combinations(ends, 2))
                or not end.intersects(goals[g["goal"]])
                or any(
                    path.intersects(walls)
                    or any(
                        path.intersects(p)
                        for board in boards
                        for j, p in board.items()
                        if j != k
                    )
                    or any(path.distance(p) <= 2 for p in enemy)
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
    if checks.get("homeEdge"):
        home = goals["home"]
        x0, y0, x1, y1 = home.bounds
        x = x1 if home.centroid.x > 22 else x0
        y = y1 if home.centroid.y > 30 else y0
        flank = sh.LineString([(x, y0), (x, y1)])
        rear = sh.LineString([(x0, y), (x1, y)])
        arms = [b for k in checks["homeEdge"] for b in footprints[k]]
        counts = [sum(b.distance(edge) <= 0.5 for b in arms) for edge in (flank, rear)]
        results["homeArms"] = counts
        if (
            any(min(b.distance(flank), b.distance(rear)) > 0.5 for b in arms)
            or min(counts) < len(arms) // 2 - 1
            or not arms
            or min(
                (
                    a.distance(b)
                    for a in footprints[checks["homeEdge"][0]]
                    for b in footprints[checks["homeEdge"][-1]]
                ),
                default=math.inf,
            )
            > 2
        ):
            errors.append(
                "Home L needs two connected arms on the flank and rear objective edges"
            )
    search = checks.get("searchMiddle", checks.get("middle", {}).get("unit"))
    if search in placed:
        model = next(u for u in units.values() if u["label"] == search)
        if (
            model["models"] != 1
            or model.get("heightMm", model["baseMm"]) != model["baseMm"]
        ):
            errors.append("Automatic middle search requires a single round base")
        else:
            results["objectiveSearch"] = objective_search(
                placed[search],
                model["baseMm"] / 50.8,
                model["movementInches"],
                objectives["central"],
                BOARD,
                [walls, *(p for k, p in placed.items() if k != search)],
                enemy,
            )
            if results.get("middle"):
                reviewed = {
                    s["index"]: s["contacts"] for s in results["middle"]["stops"]
                }
                for die, (found, index) in enumerate(
                    zip(
                        results["objectiveSearch"]["byRoll"],
                        results["middle"]["byRoll"],
                    )
                ):
                    if found > reviewed[index]:
                        warnings.append(
                            f"More central contacts possible with {model['movementInches'] + die}″. Inspect objectiveSearch."
                        )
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
    if cluster := checks.get("monsterCluster"):
        gaps = {}
        for a, b in combinations(cluster["units"], 2):
            if a not in placed or b not in placed:
                errors.append(f"Missing monster in {a}/{b} pair")
                continue
            distance = placed[a].distance(placed[b])
            gaps[a + "-" + b] = round(distance, 3)
            if distance > cluster["maxGap"]:
                errors.append(f"Monster support gap {a}/{b} is {distance:.2f}″")
        results["monsterGaps"] = gaps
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
            if scenario.get("heroic"):
                results["heroic"] = heroic_route(
                    scenario, placed, walls, enemy, wings[counter], errors, warnings
                )
            elif attacker and scenario.get("stage"):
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
            if not scenario.get("heroic"):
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

        def gap(region, keys, occupancy=placed):
            denial = sh.union_all(
                [occupancy[k] for k in keys if k in occupancy]
            ).buffer(checks["exclusion"] + r - 0.02, quad_segs=64)
            hole = region.intersection(BOARD.buffer(-r)).difference(denial)
            if hole.is_empty:
                return None
            p = hole.representative_point()
            return [round(p.x, 2), round(p.y, 2)]

        rear = sh.box(checks.get("rearLeft", 0), 60 - checks["rearDepth"], 44, 60)
        areas = [("zone", zones["player"], placed), ("rear", rear, checks["anchors"])]
        if checks.get("homeDiagonal"):
            areas.append(
                ("behindDiagonal", zones["player"].intersection(behind), placed)
            )
        for name, area, keys in areas:
            hole = gap(area, keys)
            results[name + "Covered"] = hole is None
            if hole:
                # The fast melee plan expressly concedes the forward part of the zone.
                forward = name == "zone" or (
                    name == "behindDiagonal"
                    and checks.get("reviewForwardFlank")
                    and hole[1] < rear.bounds[1]
                )
                review = (checks.get("homeDiagonal") and forward) or (
                    name == "zone"
                    and checks.get("reviewForwardFlank")
                    and hole[1] < rear.bounds[1]
                )
                issues = warnings if review else errors
                issues.append(
                    f"{name} screen has an unchecked pocket near {hole}. Test terrain and full enemy unit."
                )
        for label, end in positions.items():
            if label in placed:
                continue
            after = moved.get(label, {**placed, label.split(" ")[0]: end})
            hole = gap(rear, after, after)
            results.setdefault("rearAfterMove", {})[label] = hole
            if hole:
                warnings.append(f"{label} opens rear near {hole}")
        if moved:
            advances = {
                k.split(" ")[0]: v
                for k, v in positions.items()
                if k.endswith(" after Advance")
            }
            if advances:
                combined = {**next(reversed(moved.values())), **advances}
                hole = gap(rear, combined, combined)
                results["rearAfterMove"]["middle and Advance"] = hole
                if hole:
                    warnings.append(
                        f"Middle and Advance together open rear near {hole}"
                    )
        if results.get("heroic"):
            key = checks["bait"]["counter"]
            point = checks["bait"]["heroic"]["land"]
            u = placed[key]
            after = {
                **placed,
                key: translate(u, point[0] - u.centroid.x, point[1] - u.centroid.y),
            }
            hole = gap(rear, after, after)
            results.setdefault("rearAfterMove", {})["Heroic"] = hole
            if hole:
                warnings.append(f"Heroic opens rear near {hole}")
        results["screenLosses"] = {
            k: gap(rear, [j for j in checks["anchors"] if j != k])
            for k in checks["anchors"]
        }
    if checks.get("enemyInfiltratorMm"):
        r = checks["enemyInfiltratorMm"] / 50.8
        # Any model can lead. Ignore terrain and the rest of its squad to bound
        # enemy reach. The Nurgling exclusion only exists if we win first drop.
        for first in [False, True]:
            forbidden = zones["player"]
            if first and "N" in placed:
                forbidden = forbidden.union(placed["N"])
            possible = BOARD.buffer(-r).difference(
                forbidden.buffer(8 + r - 0.002, quad_segs=96)
            )
            results["infiltratorIfWeFirst" if first else "infiltratorIfTheyFirst"] = {
                k: round(max(0, p.distance(possible) - r), 3)
                for k, p in placed.items()
                if k != "N"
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
                axis = 0 if lane.get("delta", [0])[0] else 1
                results["scoutForwardLimit"] = (
                    math.ceil(
                        1000
                        * (
                            legal.bounds[2 + axis]
                            - max(b.centroid.coords[0][axis] for b in enemy_units[key])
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
