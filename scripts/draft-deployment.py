# /// script
# dependencies = ["numpy", "shapely>=2"]
# ///
"""Generate an editable deployment from a tactical brief and local terrain vectors."""

import json
import sys
from html import escape
from pathlib import Path

import numpy as np
import shapely as sh
from deployment_formations import compact_deployment
from shapely.affinity import rotate, scale, translate

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "plans/maps"
BOARD = sh.box(0, 0, 44, 60)
MARGIN = 0.12


def polygon(item):
    return sh.Polygon([(p["y"], p["x"]) for p in item["points"]]).buffer(0)


def formation(group, columns):
    width, height = (d / 25.4 for d in group["base"])
    count = group["models"]
    rows = (count + columns - 1) // columns
    return [
        (
            (i % columns - (min(columns, count - i // columns * columns) - 1) / 2)
            * (width + 0.24),
            (i // columns - (rows - 1) / 2) * (height + 0.24),
        )
        for i in range(count)
    ]


def sight_checks(enemy, walls, terrain):
    # Include the front of the zone and plausible forward gun positions.
    points = sh.points(np.mgrid[2:44:5, 2:60:5].reshape(2, -1).T)
    points = points[
        (sh.distance(points, enemy) <= 10)
        & (sh.distance(points, walls) > 1)
        & (sh.distance(points, enemy.boundary) < 11)
    ]
    checks = []
    for p in points:
        blockers = sh.union_all([t for t in terrain if not t.intersects(p)])
        sh.prepare(blockers)
        checks.append(([p.x, p.y], blockers))
    return checks


def exposure(group, x, y, checks):
    ends = np.array(group["samples"]) + [x, y]
    seen = []
    for start, blockers in checks:
        lines = sh.linestrings(
            np.stack([np.broadcast_to(start, ends.shape), ends], axis=1)
        )
        clear = ~sh.intersects(blockers, lines)
        if clear.any():
            seen.append([start, ends[clear][0].tolist()])
    return seen


def place(group, zone, enemy, walls, occupied, target, placed, checks, terrain):
    # Scale y so horizontal ovals become circles for the clearance calculation.
    w, h = group["base"]
    radius = w / 50.8
    ratio = w / h
    infiltrate = group.get("infiltrate")
    area = BOARD.difference(enemy.buffer(infiltrate)) if infiltrate else zone
    free = area.difference(sh.union_all([walls, *occupied]))
    stretched = scale(free, 1, ratio, origin=(0, 0))
    allowed = scale(stretched.buffer(-radius - MARGIN), 1, 1 / ratio, origin=(0, 0))
    sh.prepare(allowed)
    x, y = np.mgrid[0:44:0.25, 0:60:0.25].reshape(2, -1)
    best = None
    n = group["models"]
    for columns in range(1, min(n, 6) + 1):
        offsets = formation(group, columns)
        if max(np.hypot(a - c, b - d) for a, b in offsets for c, d in offsets) > 9:
            continue
        valid = np.ones(x.shape, dtype=bool)
        for dx, dy in offsets:
            valid &= sh.contains_xy(allowed, x + dx, y + dy)
        if not valid.any():
            continue
        xx, yy = x[valid], y[valid]
        anchors = sh.points(xx, yy)
        gap = sh.distance(anchors, enemy) - radius
        score = sh.distance(anchors, target.centroid)
        if group.get("walk"):
            nearest = np.minimum.reduce(
                [sh.distance(sh.points(xx + dx, yy + dy), target) for dx, dy in offsets]
            )
            score += 25 * np.maximum(0, nearest - radius - group["move"] + 0.5)
            if n == 1 and w == h:
                # Prefer a monster launch point with a clear straight walk.
                candidates = np.flatnonzero(nearest <= group["move"] + radius)
                angles = np.arange(48) * np.pi / 24
                rays = (
                    np.stack([np.cos(angles), np.sin(angles)], axis=1) * group["move"]
                )
                starts = np.stack([xx[candidates], yy[candidates]], axis=1)[:, None, :]
                ends = starts + rays
                paths = sh.linestrings(
                    np.stack([np.broadcast_to(starts, ends.shape), ends], axis=2)
                )
                corridor = BOARD.difference(sh.union_all([walls, *occupied])).buffer(
                    -radius - 0.1
                )
                sh.prepare(corridor)
                reachable = sh.contains(corridor, paths) & sh.intersects_xy(
                    target.buffer(radius - 0.1), ends[:, :, 0], ends[:, :, 1]
                )
                score[candidates[reachable.any(axis=1)]] -= 100
        if infiltrate:
            score += 2 * gap
        if "standoff" in group:
            score += 3 * np.maximum(0, group["standoff"] - gap)
        if "link" in group:
            key, limit = group["link"]
            score[
                sh.distance(anchors, placed[key]) > limit + min(w, h) / 50.8 - MARGIN
            ] = np.inf
        if group["goal"] == "home":
            score[~sh.intersects(anchors, target)] = np.inf
        if group.get("wings"):
            score[sh.intersects(anchors, terrain.buffer(radius + 0.1))] = np.inf
            taken = sh.union_all(occupied)
            best_cost = np.inf
            i = None
            # A half turn preserves the oval while reversing the wing sweep.
            for sign in (1, -1):
                candidate = {
                    **group,
                    "samples": (sign * np.array(group["samples"])).tolist(),
                    "wings": [
                        (sign * np.array(wing)).tolist() for wing in group["wings"]
                    ],
                }
                bounds = np.array(candidate["samples"])
                lo, hi = bounds.min(axis=0), bounds.max(axis=0)
                for j in np.argsort(score):
                    if score[j] >= best_cost:
                        break
                    x0, y0 = xx[j], yy[j]
                    if (
                        x0 + lo[0] < 0
                        or y0 + lo[1] < 0
                        or x0 + hi[0] > 44
                        or y0 + hi[1] > 60
                    ):
                        continue
                    if any(
                        translate(sh.Polygon(wing), x0, y0).intersects(taken)
                        for wing in candidate["wings"]
                    ):
                        continue
                    risks = exposure(candidate, x0, y0, checks)
                    cost = score[j] + 30 * len(risks)
                    if cost < best_cost:
                        i, best_cost = j, cost
                        winner = dict(
                            candidate,
                            exposedFrom=risks,
                            testedOrigins=len(checks),
                            angle=180 if sign < 0 else 0,
                        )
            if i is not None:
                group.update(winner)
            if i is None:
                continue
        else:
            i = score.argmin()
        if np.isfinite(score[i]) and (best is None or score[i] < best[0]):
            best = (
                score[i],
                [
                    [round(float(xx[i] + dx), 3), round(float(yy[i] + dy), 3)]
                    for dx, dy in offsets
                ],
            )
    if best is None:
        raise ValueError(
            f"No formation fits for {group['name']}. Revisit priorities or reserves."
        )
    return best[1]


def bases(group):
    w, h = group["base"]
    return [
        rotate(
            scale(sh.Point(p).buffer(w / 50.8, quad_segs=64), 1, h / w),
            group.get("baseAngle", 0),
            origin=p,
        )
        for p in group["centres"]
    ]


def opening(group, target, obstacles):
    """Find a straight translation that puts a base on the scoring footprint."""
    shapes = bases(group)
    start = sh.union_all(shapes)
    if start.intersects(target):
        return [0, 0]
    sh.prepare(obstacles)
    for length in np.arange(0.25, group["move"] + 0.01, 0.25):
        if length < group["gapToGoal"]:
            continue
        for angle in np.arange(48) * np.pi / 24:
            dx, dy = np.round([length * np.cos(angle), length * np.sin(angle)], 4)
            end = translate(start, dx, dy)
            if not end.intersects(target) or not BOARD.contains(end):
                continue
            if all(
                not obstacles.intersects(sh.union(b, translate(b, dx, dy)).convex_hull)
                for b in shapes
            ):
                return [float(dx), float(dy)]
    return None


def scout_block(lane, g, enemy, walls, occupied):
    """Front edge parallel to x. Match the file, allowing for corners and walls."""
    radius = g["base"][0] / 50.8
    scout = lane["baseMm"] / 50.8
    x, y = lane["x"], lane["y"]
    model = sh.Point(x, y).buffer(scout)
    if not enemy.contains(model) or walls.intersects(model):
        raise ValueError("Check the example Scout base against its zone and terrain")
    sideways = lane.get("delta") == [lane["move"], 0]
    if sideways:
        x, y = y, x
    line = enemy.bounds[2 if sideways else 3]
    zone = BOARD.difference(enemy.buffer(g["infiltrate"])).difference(
        sh.union_all([walls, *occupied])
    )
    allowed = zone.buffer(-radius - 0.09)
    # Try a broad line across the lane before tightening to fit a gap.
    for depth in np.arange(
        line + g["infiltrate"] + radius + 0.29,
        line + g["infiltrate"] + radius + 4,
        0.25,
    ):
        for spacing in [3.3, 2.8, 2.3, 1.9]:
            anchor = np.clip(
                x,
                spacing + radius + 0.2,
                (60 if sideways else 44) - spacing - radius - 0.2,
            )
            for shift in (0, -0.5, 0.5, -1, 1, -2, 2, -3, 3):
                pts = [
                    [
                        round(float(anchor + shift + i * spacing), 2),
                        round(float(depth), 2),
                    ]
                    for i in [-1, 0, 1]
                ]
                board_pts = [v[::-1] for v in pts] if sideways else pts
                if not all(allowed.contains(sh.Point(p)) for p in board_pts):
                    continue
                # Strict exclusion distance applies to model edges, not centres.
                reach = radius + scout + 8
                limits = [
                    v - y - np.sqrt(reach**2 - (u - x) ** 2)
                    for u, v in pts
                    if abs(u - x) < reach
                ]
                if limits and 0 < min(limits) < lane["move"]:
                    lane["forwardLimit"] = round(float(min(limits)), 3)
                    lane["example"] = [lane["x"], lane["y"]]
                    return board_pts
    raise ValueError("No direct Scout block found. Recheck the file or screen deeper.")


def home_fire(brief, home, enemy, walls, terrain, placed):
    """Bound every nearby shot, then verify a specific clear ray on this layout."""
    cfg = brief["checks"]
    fire = cfg["homeFire"]
    guns = [
        next(u for u in brief["assessment"]["rows"] if u["id"] == k)
        for k in fire["guns"]
    ]
    model = guns[0]["models"][0]
    w, h = model["widthMm"], model["heightMm"]
    if any(
        (u["models"][0]["widthMm"], u["models"][0]["heightMm"]) != (w, h) for u in guns
    ):
        raise ValueError("Check each different shooting footprint separately")
    span = max(w, h) / 25.4

    # Even pointing the long axis directly at a target, a base with any part
    # within R of home cannot get closer than distance(home,target) - R - span.
    def bound(obj):
        return round(max(0, home.distance(obj) - fire["radius"] - span), 3)

    fire["bounds"] = {k: bound(obj) for k, obj in placed.items()}
    fire["possible"] = [
        k
        for k, obj in placed.items()
        if bound(obj)
        <= (
            cfg["targetLimit"]
            if obj.distance(placed[cfg["aura"]]) <= cfg["radius"]
            else fire["range"]
        )
    ]
    mid = cfg["middle"]
    unit = placed[mid["unit"]]

    def stop(i):
        x, y = mid["waypoints"][i]
        return translate(unit, x - unit.centroid.x, y - unit.centroid.y)

    gun = rotate(
        bases({"base": [w, h], "centres": [fire["at"]]})[0],
        fire["angle"],
        origin=fire["at"],
    )
    target = stop(fire["stop"])
    ray = sh.LineString(fire["ray"])
    if (
        not enemy.covers(gun)
        or gun.intersects(walls)
        or gun.distance(home) > fire["radius"]
        or gun.distance(target) > min(cfg["targetLimit"], fire["range"])
        or gun.distance(sh.Point(ray.coords[0])) > 0.01
        or target.distance(sh.Point(ray.coords[-1])) > 0.01
        or ray.intersects(walls)
        or any(
            ray.intersects(t) and not (gun.intersects(t) or target.intersects(t))
            for t in terrain
        )
    ):
        raise ValueError("Recheck the near-home shot against this deployment")
    fire["gunBase"] = [w, h]
    fire["name"] = fire.get("name", model["name"].split(" · ")[0])
    fire["gap"] = round(gun.distance(target), 2)
    fire["fallbackMinimum"] = bound(stop(fire["fallback"]))
    fire["homeGap"] = round(gun.distance(home), 2)
    cfg["summary"].insert(
        0,
        f"{fire['name']} {fire['homeGap']}″ from its home edge · {fire['gap']}″ to the near landing. "
        f"At the short stop the illustrated gun is {gun.distance(stop(fire['fallback'])):.2f}″ away. "
        f"Other positions within {fire['radius']}″ of home are at least {fire['fallbackMinimum']:.2f}″ away. "
        + (
            "That bound alone cannot rule out a shot. "
            if fire["fallbackMinimum"] <= cfg["targetLimit"]
            else ""
        )
        + f"Check guns that move further up. Starting units potentially in range near home · {', '.join(fire['possible']) or 'none'}.",
    )


def check_gun_move(brief, fire, placed, walls, terrain):
    """Straight normal move after the leading units clear the lane."""
    cfg = brief["checks"]
    unit = next(u for u in brief["assessment"]["rows"] if u["id"] == fire["unit"])
    drop = next(d for d in cfg["exampleDrops"] if d["unit"] == fire["unit"])
    model = unit["models"][0]
    start, gun = bases(
        {
            "centres": [drop["centres"][0], fire["to"]],
            "base": [model["widthMm"], model["heightMm"]],
        }
    )
    target = placed[fire["target"]]
    ray = sh.LineString(fire["ray"])
    move = start.centroid.distance(gun.centroid)
    if (
        move > unit["move"]
        or start.union(gun).convex_hull.intersects(walls)
        or not BOARD.covers(gun)
        or gun.distance(target) > cfg["targetLimit"]
        or gun.distance(sh.Point(ray.coords[0])) > 0.01
        or target.distance(sh.Point(ray.coords[-1])) > 0.01
        or ray.intersects(walls)
        or any(
            ray.intersects(t) and not (gun.intersects(t) or target.intersects(t))
            for t in terrain
        )
    ):
        raise ValueError("Recheck the moving gun, targeting distance and ray")
    cfg["summary"].append(
        f"{unit['name']} · {move:.2f}″ straight move, then {gun.distance(target):.2f}″ to {fire['target']}. Move intervening units first. Check the actual Frame."
    )


def audit_position(brief, targets, zone, walls, placed, terrain, enemy):
    cfg = brief["checks"]
    aura = placed[cfg["aura"]]
    # Use individual base silhouettes. Terrain a target occupies cannot hide it.
    origins = sh.points(np.mgrid[0.5:44:1, 0:60:1].reshape(2, -1).T)
    origins = origins[
        (sh.distance(origins, enemy) <= 10)
        & (sh.distance(origins, enemy.boundary) <= 10)
    ]
    origins = origins[sh.distance(origins, walls) > 1]
    starts = sh.get_coordinates(origins)
    for g in brief["groups"]:
        if g.get("reserve") or g.get("infiltrate"):
            continue
        u = placed[g["id"]]
        gap = u.distance(aura)
        g["auraGap"] = round(gap, 2)
        g["inAura"] = gap <= cfg["radius"]
        visible = np.zeros(len(starts), dtype=bool)
        for base, (x, y) in zip(bases(g), g["centres"]):
            ends = np.array(
                list(base.exterior.coords[::8])
                + [(x + a, y + b) for a, b in g.get("samples", [])]
            )
            rays = sh.linestrings(
                np.stack(
                    np.broadcast_arrays(starts[:, None, :], ends[None, :, :]), axis=2
                )
            )
            clear = np.ones(rays.shape, dtype=bool)
            for piece in terrain:
                if piece.intersects(base):
                    continue
                sh.prepare(piece)
                eligible = ~sh.intersects(piece, origins) & clear.any(axis=1)
                clear[eligible] &= ~sh.intersects(piece, rays[eligible])
            visible |= clear.any(axis=1)
        allowed = (
            visible & (sh.distance(origins, u) <= cfg["targetLimit"])
            if g["inAura"]
            else visible
        )
        g["visibility"] = {
            "origins": len(origins),
            "clear": int(visible.sum()),
            "inRange": int(allowed.sum()),
        }
        if g.get("walkTo"):
            dest = sh.Point(g["walkTo"])
            dx, dy = dest.x - u.centroid.x, dest.y - u.centroid.y
            end = translate(u, dx, dy)
            path = sh.union(u, end).convex_hull
            others = sh.union_all([p for k, p in placed.items() if k != g["id"]])
            crossed = [p for p in sh.get_parts(walls) if p.intersects(path)]
            if (
                np.hypot(dx, dy) > g["move"]
                or not BOARD.contains(end)
                or end.intersects(walls)
                or path.intersects(others)
                or any(
                    not end.intersects(targets[k])
                    for k in g.get("walkGoals", ["expansion", "central"])
                )
            ):
                raise ValueError("Recheck objective route")
            g["translation"] = [round(dx, 3), round(dy, 3)]
            g["conditional"] = bool(crossed)
            g["endAuraGap"] = round(end.distance(aura), 2)
    # Conservative continuous coverage. Ignore walls and shrink exclusion
    # buffers slightly. Count even arrivals just straddling the zone boundary.
    r = cfg["arrivalMm"] / 50.8
    centres = BOARD.buffer(-r)

    def covered(area, keys):
        denial = sh.union_all([placed[k] for k in keys]).buffer(
            cfg["exclusion"] + r - 0.02, quad_segs=64
        )
        return bool(denial.covers(centres.intersection(area)))

    cfg["zoneCovered"] = covered(zone, placed)
    rear = sh.box(cfg.get("rearLeft", 0), 60 - cfg["rearDepth"], 44, 60)
    cfg["rearCovered"] = covered(rear, cfg["anchors"])
    if cfg.get("homeDiagonal"):
        cfg["corner"] = min(
            targets["home"].exterior.coords,
            key=lambda p: np.hypot(p[0] - 22, p[1] - 30),
        )
    lane = cfg["scoutLane"]
    cfg["summary"] = [
        f"Example Scout at ({lane['x']}, {lane['y']}). A straight {lane['move']}″ Scout fails. The first excluded endpoint is about {lane['forwardLimit']:.2f}″ ahead. Check other angles.",
        f"{cfg['arrivalMm']} mm arrivals · deployment zone {'closed' if cfg['zoneCovered'] else 'has gaps'} at setup. With {', '.join(cfg['anchors'])} in place, the rear {cfg['rearDepth']}″ from x = {cfg.get('rearLeft', 0)}″ to the right edge {'is covered' if cfg['rearCovered'] else 'has gaps'}. Recheck after losses or pickups.",
        (
            "The GUO walk depends on the short barricade. Verify height and contact. "
            if any(g.get("conditional") for g in brief["groups"])
            else ""
        )
        + "Wreathed only limits attacks from beyond 18″. Select each unit to check exposure.",
    ]
    cfg["critical"] = [
        k
        for k in cfg["anchors"]
        if not covered(rear, [j for j in cfg["anchors"] if j != k])
    ]


def generate(brief, layout, revision):
    groups = brief["groups"]
    if (
        len({g["id"] for g in groups}) != len(groups)
        or sum(g["points"] for g in groups) != brief["points"]
    ):
        raise ValueError("Check group IDs and total points")
    reserve = sum(g["points"] for g in groups if g.get("reserve"))
    if reserve > brief["reserveCap"]:
        raise ValueError("Over reserve cap")
    zones = {z["type"]: polygon(z) for z in layout["deploymentZones"]}
    zone, enemy = zones["player"], zones["opponent"]
    walls = sh.union_all([polygon(t) for t in layout["terrain"] if t.get("feature")])
    objectives = [
        (t["objective"], polygon(t)) for t in layout["terrain"] if t.get("objective")
    ]
    targets = {}
    for kind in ("home", "central", "expansion"):
        choices = sorted(
            [p for o, p in objectives if o["type"] == kind],
            key=lambda p: p.centroid.distance(zone),
        )
        if choices:
            targets[kind] = choices[0]
            if kind == "expansion":
                targets["farExpansion"] = choices[-1]
    terrain = [polygon(t) for t in layout["terrain"] if t.get("obscuring")]
    checks = sight_checks(enemy, walls, terrain)
    cover = sh.union_all(terrain)
    occupied, placed = [], {}
    if brief.get("formation") == "compactMelee":
        compact_deployment(brief, targets, zone, enemy, walls, BOARD)
    for g in groups:
        if g.get("reserve"):
            continue
        goal = targets[g["goal"]]
        if g.get("setup"):
            g["centres"] = g["setup"]
        elif g.get("infiltrate") and brief.get("checks", {}).get("scoutLane"):
            g["centres"] = scout_block(
                brief["checks"]["scoutLane"], g, enemy, walls, occupied
            )
        elif not g.get("centres"):
            g["centres"] = place(
                g, zone, enemy, walls, occupied, goal, placed, checks, cover
            )
        if len(g["centres"]) != g["models"]:
            raise ValueError("Reviewed placement no longer matches roster")
        shapes = bases(g)
        # Nearest neighbour alone can accept two separate clusters.
        connected = [shapes[0]]
        for current in connected:
            connected.extend(
                b for b in shapes if b not in connected and current.distance(b) <= 2
            )
        if len(connected) != len(shapes):
            raise ValueError(f"Disconnected formation for {g['id']}")
        for base in shapes:
            if (
                not BOARD.contains(base)
                or base.distance(walls) < 0.05
                or any(base.distance(b) < 0.05 for b in occupied)
            ):
                raise ValueError(f"Clearance failed for {g['id']} {base.centroid}")
            if "infiltrate" in g:
                if enemy.distance(base) <= g["infiltrate"]:
                    raise ValueError("Infiltration gap failed")
            elif not zone.contains(base):
                raise ValueError(
                    f"Deployment zone failed for {g['id']} {base.centroid}"
                )
            occupied.append(base)
        prior = occupied[: -len(shapes)]
        for wing in g.get("wings", []):
            outline = translate(sh.Polygon(wing), *g["centres"][0])
            if not BOARD.contains(outline) or any(outline.intersects(p) for p in prior):
                raise ValueError(f"Check wing clearance for {g['id']}")
            occupied.append(outline)
        unit = placed[g["id"]] = sh.union_all(shapes)
        g["gapToGoal"] = round(unit.distance(goal), 2)
        g["gapToEnemyZone"] = round(unit.distance(enemy), 2)
        if "link" in g:
            key, limit = g["link"]
            if unit.distance(placed[key]) > limit:
                raise ValueError("Support range failed")
    for g in groups:
        if g.get("walk"):
            blockers = sh.union_all(
                [walls, *(v for k, v in placed.items() if k != g["id"])]
            )
            g["translation"] = opening(g, targets[g["goal"]], blockers.buffer(0.06))
    if brief.get("checks", {}).get("reviewOverlay"):
        audit_position(brief, targets, zone, walls, placed, terrain, enemy)
        if fire := brief["checks"].get("movedGun"):
            check_gun_move(brief, fire, placed, walls, terrain)
        if brief["checks"].get("homeFire"):
            their_home = next(
                p for o, p in objectives if o["type"] == "home" and p != targets["home"]
            )
            home_fire(brief, their_home, enemy, walls, terrain, placed)
    brief.update(
        layout=layout["id"],
        primary=layout["missions"][brief["mission"]],
        revision=revision,
        reservePoints=reserve,
        targets={
            k: [round(p.centroid.x, 2), round(p.centroid.y, 2)]
            for k, p in targets.items()
        },
    )
    return zones, walls, objectives, cover


def audit_layers(svg, brief):
    cfg = brief["checks"]
    lane = cfg["scoutLane"]
    by_id = {g["id"]: g for g in brief["groups"]}

    def boundary(name, shape, colour):
        svg.append(f'<g class="{name}" pointer-events="none">')
        for part in sh.get_parts(shape.intersection(BOARD)):
            coords = " ".join(f"{x:.2f},{y:.2f}" for x, y in part.exterior.coords)
            svg.append(
                f'<polygon points="{coords}" fill="{colour}" fill-opacity=".12" stroke="{colour}" stroke-width=".12" stroke-dasharray=".42 .22"/>'
            )
        svg.append("</g>")

    boundary("aura", bases(by_id[cfg["aura"]])[0].buffer(cfg["radius"]), "#72529b")
    rear = sh.union_all([b for k in cfg["anchors"] for b in bases(by_id[k])])
    boundary(
        "screen", rear.buffer(cfg["exclusion"] + cfg["arrivalMm"] / 50.8), "#116965"
    )
    n = sh.union_all(bases(by_id["N"]))
    boundary("scout", n.buffer(8 + lane["baseMm"] / 50.8), "#b33b29")
    if cfg.get("homeDiagonal"):
        x, y = cfg["corner"]
        sign = 1 if (x - 22) * (y - 30) > 0 else -1
        svg.append(
            f'<g pointer-events="none"><path d="M0 {y + sign * x}L44 {y - sign * (44 - x)}" stroke="#883982" stroke-dasharray=".5 .22" stroke-width=".17"/><circle cx="{x}" cy="{y}" r=".3" stroke="#fff" stroke-width=".09" fill="#883982"/></g>'
        )
    if fire := cfg.get("homeFire"):
        x, y = fire["at"]
        w, h = fire["gunBase"]
        a, b = fire["ray"]
        mid = cfg["middle"]
        r = by_id[mid["unit"]]["base"][0] / 50.8
        svg.append(
            f'<g class="fire" pointer-events="none"><ellipse cx="{x}" cy="{y}" rx="{w / 50.8}" ry="{h / 50.8}" transform="rotate({fire["angle"]} {x} {y})" fill="#94231b"/><text x="{x}" y="{y + 0.29}" fill="white">{escape(fire["name"][0])}</text>'
        )
        for index, color in [(fire["stop"], "#b43625"), (fire["fallback"], "#00694f")]:
            u, v = mid["waypoints"][index]
            svg.append(
                f'<circle cx="{u}" cy="{v}" r="{r}" fill="{color}" fill-opacity=".18" stroke="{color}" stroke-width=".16"/>'
            )
        svg.append(
            f'<path d="M{a[0]} {a[1]}L{b[0]} {b[1]}" stroke="#b43625" stroke-width=".18"/></g>'
        )
    for drop in cfg.get("exampleDrops", []):
        if "centres" not in drop:
            continue
        unit = next(u for u in brief["assessment"]["rows"] if u["id"] == drop["unit"])
        for (x, y), model in zip(
            drop["centres"], [m for m in unit["models"] for _ in range(m["count"])]
        ):
            svg.append(
                f'<ellipse class="drops" cx="{x}" cy="{y}" rx="{model["widthMm"] / 50.8}" ry="{model["heightMm"] / 50.8}" fill="#a43529"/>'
            )
    if gun := cfg.get("movedGun"):
        unit = next(u for u in brief["assessment"]["rows"] if u["id"] == gun["unit"])
        drop = next(d for d in cfg["exampleDrops"] if d["unit"] == gun["unit"])
        x, y = drop["centres"][0]
        a, b = gun["to"]
        model = unit["models"][0]
        (sx, sy), (tx, ty) = gun["ray"]
        svg.append(
            f'<g class="fire" stroke="#a43529" stroke-width=".14" fill="#a43529" fill-opacity=".18">'
            f'<path d="M{x} {y}L{a} {b}" stroke-dasharray=".34 .17"/>'
            f'<ellipse cx="{a}" cy="{b}" rx="{model["widthMm"] / 50.8}" ry="{model["heightMm"] / 50.8}"/>'
            f'<path d="M{sx} {sy}L{tx} {ty}"/></g>'
        )
    for move in cfg.get("enemyMoves", []):
        drop = next(d for d in cfg["exampleDrops"] if d["unit"] == move["unit"])
        unit = next(u for u in brief["assessment"]["rows"] if u["id"] == move["unit"])
        x, y = drop["centres"][0]
        r = unit["models"][0]["widthMm"] / 50.8
        svg.append(
            f'<g class="reply" fill="#a43529" stroke="#a43529" stroke-width=".12"><title>{escape(unit["name"])}</title>'
        )
        for i, (a, b) in enumerate(move["stops"]):
            dash = ".38 .2" if i else "none"
            svg.append(
                f'<path d="M{x} {y}L{a} {b}" stroke-dasharray="{dash}"/><circle cx="{a}" cy="{b}" r="{r}" fill-opacity=".17" stroke-dasharray="{dash}"/>'
            )
            x, y = a, b
        svg.append("</g>")
    x, y = lane["example"]
    for dx, dy in lane.get("offsets", [])[1:]:
        svg.append(
            f'<circle class="scout" cx="{x + dx}" cy="{y + dy}" r="{lane["baseMm"] / 50.8}" fill="#ad5043" pointer-events="none"/>'
        )
    dx, dy = lane.get("delta", [0, lane["move"]])
    svg.append(
        f'<g class="scout" pointer-events="none"><path d="M{x} {y}l{dx} {dy}" stroke="#b33b29" stroke-width=".16" stroke-dasharray=".3 .2"/><circle cx="{x}" cy="{y}" r="{lane["baseMm"] / 50.8}" fill="#a43529"/><text x="{x}" y="{y + 0.29}" fill="white">{escape(lane["unit"][0])}</text><text x="{x + dx}" y="{y + dy + 0.35}" fill="#a43529" font-size="1.6">×</text></g>'
    )


def diagram(brief, zones, walls, objectives, cover):
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 60" width="704" height="960" font-family="sans-serif" text-anchor="middle" font-size=".85">',
        '<rect width="44" height="60" fill="#faf8ef"/>',
    ]

    def draw(shape, colour):
        for p in sh.get_parts(shape):
            points = " ".join(f"{x:.2f},{y:.2f}" for x, y in p.exterior.coords)
            svg.append(f'<polygon points="{points}" fill="{colour}"/>')

    draw(zones["player"], "#dcebf6")
    draw(zones["opponent"], "#fbe0db")
    draw(cover, "#d1d5d1")
    for i in range(2, 60, 2):
        svg.append(
            f'<path d="M0 {i}h44 M{i} 0v60" stroke="#405a65" stroke-opacity=".11" stroke-width=".04"/>'
        )
    for o, p in objectives:
        draw(p, "#ebcc79")
    draw(walls, "#525967")
    if brief.get("checks", {}).get("reviewOverlay"):
        audit_layers(svg, brief)
    for g in brief["groups"]:
        w, h = g["base"]
        if g.get("reserve"):
            continue
        svg.append(
            f'<g data-unit="{escape(g["id"])}"><title>{escape(g["name"])}</title>'
        )
        for i, (x, y) in enumerate(g["centres"]):
            for wing in g.get("wings", []):
                coords = " ".join(f"{x + a:.2f},{y + b:.2f}" for a, b in wing)
                svg.append(
                    f'<polygon points="{coords}" fill="#316583" fill-opacity=".38" stroke="#084967" stroke-width=".08"/>'
                )
            if g.get("translation") or g.get("advanceBy") or g.get("advanceTo"):
                if g.get("advanceTo"):
                    a, b = g["advanceTo"][i]
                    dx, dy = a - x, b - y
                else:
                    dx, dy = g.get("advanceBy") or g["translation"]
                svg.append(
                    f'<g class="walk"><path d="M{x} {y}l{dx} {dy}" stroke="#008261" stroke-width=".17"/><ellipse transform="rotate({g.get("baseAngle", 0)} {x + dx} {y + dy})" cx="{x + dx}" cy="{y + dy}" rx="{w / 50.8}" ry="{h / 50.8}" fill="#009970" fill-opacity=".25" stroke="#008261" stroke-width=".1"/></g>'
                )
            svg.append(
                f'<ellipse transform="rotate({g.get("baseAngle", 0)} {x} {y})" cx="{x}" cy="{y}" rx="{w / 50.8}" ry="{h / 50.8}" fill="#084967"/><text x="{x}" y="{y + 0.29}" fill="white">{escape(g["id"])}</text>'
            )
        svg.append("</g>")
    for g in brief["groups"]:
        for (x, y), (a, b) in g.get("exposedFrom", []):
            svg.append(
                f'<path d="M{x} {y}L{a} {b}" stroke="#c02d22" stroke-width=".16" stroke-dasharray=".5 .22"/><circle cx="{x}" cy="{y}" r=".32" fill="#c02d22"/>'
            )
    middle = brief.get("checks", {}).get("middle", {})
    for key, turn in middle.get("supportTurns", {}).items():
        g = next(g for g in brief["groups"] if g["id"] == key)
        x, y = middle["support"][key]
        a, b = g["centres"][0]
        w, h = g["base"]
        svg.append(
            f'<g class="middle" pointer-events="none"><path d="M{a} {b}L{x} {y}" stroke="#00664c" stroke-width=".13" stroke-dasharray=".28 .2"/>'
            f'<g transform="translate({x} {y}) rotate({turn})" fill="#00664c" fill-opacity=".15" stroke="#00664c" stroke-width=".09">'
        )
        for wing in g.get("wings", []):
            points = " ".join(f"{u:.2f},{v:.2f}" for u, v in wing)
            svg.append(f'<polygon points="{points}"/>')
        svg.append(
            f'<ellipse transform="rotate({g.get("baseAngle", 0)})" rx="{w / 50.8}" ry="{h / 50.8}" fill-opacity=".90"/></g>'
            f'<text x="{x}" y="{y + 0.29}" fill="white">{escape(key)}</text></g>'
        )
    return "\n".join(svg + ["</svg>"])


def report(b):
    lines = [
        f"# {b['name']} · {b['layout']}",
        "",
        f"Draft from {b['revision']} vectors. {b['primary']}. {b['points']} points, {b['reservePoints']} in reserve.",
        "",
        b["opponent"],
        "",
        b["intent"],
        "",
        "![Deployment](deployment.svg)",
        "",
        "Gold marks objectives and grey marks physical features. Blue deploys in the shaded blue zone. Measurements are shortest base-edge gaps in inches, before detours. Positive shifts go right and down. Follow any specified move order. Otherwise test each walk separately with the rest stationary.",
        "",
    ]
    if b.get("assessment"):
        lines.extend(
            [f"## {b['assessment']['order']}", "", b["assessment"]["reason"], ""]
        )
    lines.extend(b.get("checks", {}).get("summary", []))
    lines.extend(
        ["", "[Opponent rules, charge dice and pending checks](opponent.md)", ""]
    )
    lines.append("")
    for g in b["groups"]:
        where = g.get("reserve")
        if not where:
            where = f"{g['goal']} gap {g['gapToGoal']}″ · Move {g['move']}″ · enemy zone {g['gapToEnemyZone']}″"
            if g["gapToGoal"] > g["move"]:
                where += " · beyond a normal move"
        if "visibility" in g:
            v = g["visibility"]
            where += f" · Be’lakor gap {g['auraGap']}″ · {v['clear']}/{v['origins']} clear, {v['inRange']} after Wreathed"
        if "exposedFrom" in g:
            where += f" · {len(g['exposedFrom'])}/{g['testedOrigins']} sampled gun positions have a clear ray"
        if g.get("walk"):
            if g["translation"] is None:
                where += " · no straight walk found. Check a detour or Advance, otherwise stage and delay scoring"
            else:
                dx, dy = g["translation"]
                where += f" · shift every base by ({dx:+.2f}, {dy:+.2f}) to touch"
        lines.append(f"- **{g['id']} · {g['name']}** ({where}) — {g['job']}")
    evidence = b["evidence"]
    lines.extend(["", f"[{evidence['title']}]({evidence['url']}) — {evidence['note']}"])
    for title, body in b["branches"].items():
        lines.extend(["", f"## {title}", "", body])
    lines.extend(
        [
            "",
            "Check actual enemy positions, sight lines, coherency, movement paths and reserve landing space before play. Objective contact alone does not establish control.",
            "",
        ]
    )
    return "\n".join(lines)


if __name__ == "__main__":
    letter, directory = sys.argv[1:]
    out = Path(directory)
    brief = json.load(sys.stdin)
    geometry = json.loads((DATA / (brief["matchup"] + ".json")).read_text())
    layout = next(
        l for l in geometry["layouts"] if l["id"] == brief["matchup"] + "-" + letter
    )
    brief["mapSource"] = {k: geometry[k] for k in ("source", "sha256")}
    board = generate(brief, layout, geometry["revision"])
    out.mkdir(parents=True, exist_ok=True)
    (out / "deployment.json").write_text(json.dumps(brief, indent=2) + "\n")
    (out / "deployment.svg").write_text(diagram(brief, *board))
    (out / "plan.md").write_text(report(brief))
