"""Deterministic formation constraints for a compact melee deployment.

A tactical brief supplies jobs, orientations, enemy contacts and planned moves.
Construct deployment centres from the map and bases, without a saved plan.
"""

import math

import numpy as np
import shapely as sh
from shapely.affinity import scale, translate


def body(group, x, y):
    w, h = group["base"]
    return scale(sh.Point(x, y).buffer(w / 50.8, quad_segs=32), 1, h / w)


def formation(group, points):
    return sh.union_all([body(group, *p) for p in points])


def home_l(side, rear, home, walls, zone):
    """Follow the two home edges facing away from the table centre."""
    x0, y0, x1, y1 = home.bounds
    sx = 1 if home.centroid.x > 22 else -1
    sy = 1 if home.centroid.y > 30 else -1
    x = x1 if sx > 0 else x0
    y = y1 if sy > 0 else y0

    def point(u, v):
        return [round(x - sx * u, 2), round(y - sy * v, 2)]

    short, long = (a / 25.4 for a in rear["base"])
    if side["base"] != rear["base"][::-1] or short > long:
        raise ValueError(
            "Orient the side pack across the flank and rear pack across the rear"
        )
    # The elbow is part of the rear pack. Reduce the pitch when home is short.
    gap = min(short + 0.19, (y1 - y0 - long - short - 0.25) / (side["models"] - 1))
    if gap < short + 0.06:
        raise ValueError("The flank of home is too short for this formation")
    taken = walls

    def fit(group, options):
        nonlocal taken
        for p in options:
            s = body(group, *p)
            if (
                zone.covers(s)
                and s.distance(taken) > 0.055
                and s.intersection(home).area > 0.08
                and s.distance(home.boundary) < 0.48
            ):
                taken = taken.union(s)
                return p
        raise ValueError(
            "The home L does not fit. Inspect the elbow and surrounding terrain."
        )

    side["centres"] = [
        fit(
            side,
            (
                point(u, y1 - y0 - short / 2 - 0.14 - i * gap)
                for u in (short, long / 2, 0.9, 0.6, 0.3, 0)
            ),
        )
        for i in range(side["models"])
    ]
    rear["centres"] = [fit(rear, (point(u, long) for u in (0.6, 0.3, 0)))]
    for i in range(rear["models"] - 1):
        rear["centres"].append(
            fit(
                rear,
                (
                    point(0.6 + i * (short + 0.24), -v)
                    for v in np.arange(0.14, long / 2, 0.05)
                ),
            )
        )


def rear_ranks(group, zone, board):
    """Pack infantry on the rear edge, with the two files facing the exit."""
    x0, _y0, _x1, y1 = zone.bounds
    columns = (group["models"] - 2) // 2
    if columns < 1 or 2 * columns + 2 != group["models"]:
        raise ValueError("Rear ranks need two equal rows")
    r = group["base"][0] / 50.8
    pitch = 2 * r + 0.06
    left = x0 + r + 0.11
    back = min(y1, board.bounds[3]) - r - 0.03
    front = back - pitch
    xs = [left + i * (pitch + 0.02) for i in range(columns)]
    points = [(left, front - pitch), (xs[-1] + 0.9 * pitch, front - 0.55 * pitch)]
    points.extend((x, y) for y in (front, back) for x in xs)
    group["centres"] = [[round(x, 2), round(y, 2)] for x, y in points]


def compact_deployment(brief, targets, zone, enemy, walls, board):
    """Solve backwards from the exits and Heroic. Try the tightest legal cluster."""
    cfg = brief["checks"]
    groups = {g["id"]: g for g in brief["groups"]}
    side, rear = (groups[k] for k in cfg["homeEdge"])
    home = targets["home"]
    home_l(side, rear, home, walls, zone)
    ranks = next(g for g in groups.values() if g.get("formation") == "rearRanks")
    rear_ranks(ranks, zone, board)
    fixed = sh.union_all([formation(g, g["centres"]) for g in (side, rear, ranks)])
    corner = min(home.exterior.coords, key=lambda p: math.dist(p, (22, 30)))
    sx, sy = (1 if a > b else -1 for a, b in zip(corner, (22, 30)))
    half = sh.Polygon(
        [
            (corner[0] + sx * a, corner[1] + sy * b)
            for a, b in [(100, -100), (100, 100), (-100, 100)]
        ]
    )
    area = zone.intersection(half)
    middle = cfg["middle"]
    bait = cfg["bait"]
    front = bait["unit"]
    counter = bait["counter"]
    support = cfg["aura"]
    contacts = sh.union_all(
        [sh.Point(x, y).buffer(mm / 50.8) for x, y, mm in bait["heroic"]["contacts"]]
    )
    limit = cfg["monsterCluster"]["maxGap"]

    def candidates(k, goal, reach, step):
        g = groups[k]
        w, h = g["base"]
        tangent = k == cfg.get("onDiagonal")
        if tangent:
            if w != h:
                raise ValueError("The line anchor requires a round base")
            x = np.arange(0, 44, 0.05)
            y = corner[1] + sy * (math.sqrt(2) * (w / 50.8) - sx * (x - corner[0]))
            # Round outwards by at most one millionth of an inch.
            y = sy * np.ceil(sy * y * 1e6) / 1e6
        else:
            x, y = np.mgrid[0:44:step, 0:60:step].reshape(2, -1)
        dx, dy = x - goal[0], y - goal[1]
        dist = np.hypot(dx, dy)
        # Bound the search by the required follow-up. Check full outlines below.
        keep = (dist <= reach) & sh.contains_xy(area, x, y)
        x, y = x[keep], y[keep]
        pts = sh.points(x, y)
        r = min(w, h) / 50.8
        keep = (
            (sh.distance(pts, zone.boundary if tangent else area.boundary) > r + 0.05)
            & (sh.distance(pts, walls) > r + 0.06)
            & (sh.distance(pts, fixed) > r + 0.06)
        )
        if k != front:
            keep &= sh.distance(pts, enemy) > r + brief["safeGap"]
        else:
            keep &= (sh.distance(pts, contacts) <= r + 1) & (
                sh.distance(pts, contacts) > r + 0.08
            )
        for a, b in zip(x[keep], y[keep]):
            a, b = round(float(a), 3), round(float(b), 6)
            obj = body(g, a, b)
            if (
                not area.covers(obj)
                or obj.distance(fixed) < 0.06
                or obj.distance(walls) < 0.06
            ):
                continue
            if k != front and (
                obj.distance(enemy) <= brief["safeGap"] or obj.distance(contacts) <= 2.1
            ):
                continue
            if k == front and not tangent and obj.distance(area.boundary) < 0.12:
                continue
            outline = sh.union_all(
                [obj, *[translate(sh.Polygon(v), a, b) for v in g.get("wings", [])]]
            )
            if (
                not board.covers(outline)
                or outline.distance(fixed) < 0.055
                or outline.distance(walls) < 0.055
            ):
                continue
            land = body(g, *goal)
            path = land.union(obj).convex_hull
            if path.intersects(walls) or path.intersects(fixed):
                continue
            if k == counter:
                response = obj.union(body(g, *bait["heroic"]["land"])).convex_hull
                if (
                    response.intersects(walls)
                    or response.intersects(fixed)
                    or response.distance(contacts) <= 0.02
                ):
                    continue
            yield ([a, b], obj, outline, path)

    # A coarse pass for the large circular base, finer steps for the winged models.
    fronts = list(
        candidates(front, middle["waypoints"][0], groups[front]["move"], 0.25)
    )
    defenders = list(candidates(counter, bait["heroic"]["land"], 4, 0.1))
    escorts = list(
        candidates(support, middle["support"][support], groups[support]["move"], 0.1)
    )
    best = None
    side_arm = formation(side, side["centres"])
    landing_wings = sh.union_all(
        [
            translate(sh.Polygon(v), *bait["heroic"]["land"])
            for v in groups[counter].get("wings", [])
        ]
    )
    for a, ga, wa, pa in fronts:
        if ga.distance(landing_wings) < 0.075:
            continue
        for t, gt, wt, pt in defenders:
            if (
                ga.distance(gt) > limit
                or min(ga.distance(wt), ga.distance(pt), pa.distance(wt)) < 0.055
            ):
                continue
            for b, gb, wb, pb in escorts:
                if max(ga.distance(gb), gt.distance(gb)) > limit:
                    continue
                if (
                    min(
                        wt.distance(wb),
                        wa.distance(wb),
                        pa.distance(wb),
                        pb.distance(gt),
                    )
                    < 0.055
                ):
                    continue
                if side_arm.distance(gb) > cfg["radius"]:
                    continue
                gaps = [ga.distance(gt), ga.distance(gb), gt.distance(gb)]
                score = (
                    math.dist(a, middle["waypoints"][0]),
                    max(gaps),
                    sum(gaps),
                    a,
                    t,
                    b,
                )
                if best is None or score < best[0]:
                    best = (
                        score,
                        {front: a, counter: t, support: b},
                        sh.union_all([wa, wt, wb]),
                    )
    if best is None:
        raise ValueError(
            f"No compact cluster for these routes ({len(fronts)} launch, {len(defenders)} Heroic, {len(escorts)} aura candidates)"
        )
    for k, p in best[1].items():
        groups[k]["centres"] = [p]
    # Shelter the short-range support unit behind the physical home ruin.
    guard = next(g for g in groups.values() if g.get("formation") == "sheltered")
    blocker = sh.union_all([fixed, walls, best[2]])
    aura = formation(groups[support], groups[support]["centres"])
    spacing = guard["base"][0] / 25.4 + 0.12
    x0, y0, x1, y1 = home.bounds
    options = []
    # Require the home wall to intercept the central approach to every base.
    for x in np.arange(x0 + 0.75, x1 - 0.75, 0.25):
        for y in np.arange(y0 + 0.75, y1 - 0.75, 0.25):
            pts = [
                [
                    round(float(x + spacing * (i % 2)), 2),
                    round(float(y + spacing * (i // 2)), 2),
                ]
                for i in range(guard["models"])
            ]
            if not all(
                home.contains(sh.Point(p))
                and blocker.distance(sh.Point(p)) > spacing / 2 + 0.02
                for p in pts
            ):
                continue
            unit = formation(guard, pts)
            if not area.covers(unit) or unit.distance(aura) > cfg["radius"]:
                continue
            if not all(
                sh.LineString([(22, 30), p]).intersects(walls.intersection(home))
                for p in pts
            ):
                continue
            options.append((-unit.distance(enemy), pts))
    if not options:
        raise ValueError("No sheltered home position. Recheck reserve choices.")
    guard["centres"] = min(options)[-1]
