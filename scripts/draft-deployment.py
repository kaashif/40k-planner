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
from shapely.affinity import scale, translate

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
            score[sh.distance(anchors, placed[key]) > limit + min(w, h) / 50.8 - MARGIN] = np.inf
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
        scale(sh.Point(p).buffer(w / 50.8, quad_segs=64), 1, h / w)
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
    for g in groups:
        if g.get("reserve"):
            continue
        goal = targets[g["goal"]]
        g["centres"] = place(
            g, zone, enemy, walls, occupied, goal, placed, checks, cover
        )
        shapes = bases(g)
        for base in shapes:
            if (
                not BOARD.contains(base)
                or base.distance(walls) < 0.05
                or any(base.distance(b) < 0.05 for b in occupied)
            ):
                raise ValueError(f"Clearance failed for {g['id']}")
            if "infiltrate" in g:
                if enemy.distance(base) <= g["infiltrate"]:
                    raise ValueError("Infiltration gap failed")
            elif not zone.contains(base):
                raise ValueError("Deployment zone failed")
            occupied.append(base)
        for wing in g.get("wings", []):
            occupied.append(translate(sh.Polygon(wing), *g["centres"][0]))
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
    for g in brief["groups"]:
        w, h = g["base"]
        if g.get("reserve"):
            continue
        svg.append(
            f'<g data-unit="{escape(g["id"])}"><title>{escape(g["name"])}</title>'
        )
        for x, y in g["centres"]:
            for wing in g.get("wings", []):
                coords = " ".join(f"{x + a:.2f},{y + b:.2f}" for a, b in wing)
                svg.append(
                    f'<polygon points="{coords}" fill="#316583" fill-opacity=".38" stroke="#084967" stroke-width=".08"/>'
                )
            if g.get("translation"):
                dx, dy = g["translation"]
                svg.append(
                    f'<g class="walk"><path d="M{x} {y}l{dx} {dy}" stroke="#008261" stroke-width=".17"/><ellipse cx="{x + dx}" cy="{y + dy}" rx="{w / 50.8}" ry="{h / 50.8}" fill="#009970" fill-opacity=".25" stroke="#008261" stroke-width=".1"/></g>'
                )
            svg.append(
                f'<ellipse cx="{x}" cy="{y}" rx="{w / 50.8}" ry="{h / 50.8}" fill="#084967"/><text x="{x}" y="{y + 0.29}" fill="white">{escape(g["id"])}</text>'
            )
        svg.append("</g>")
    for g in brief["groups"]:
        for (x, y), (a, b) in g.get("exposedFrom", []):
            svg.append(
                f'<path d="M{x} {y}L{a} {b}" stroke="#c02d22" stroke-width=".16" stroke-dasharray=".5 .22"/><circle cx="{x}" cy="{y}" r=".32" fill="#c02d22"/>'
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
        "Gold marks objectives and grey marks physical features. Blue deploys in the shaded blue zone. Measurements are shortest base-edge gaps in inches, before detours. Positive shifts go right and down. Test each walk separately with the rest stationary.",
        "",
    ]
    for g in b["groups"]:
        where = g.get("reserve")
        if not where:
            where = f"{g['goal']} gap {g['gapToGoal']}″ · Move {g['move']}″ · enemy zone {g['gapToEnemyZone']}″"
            if g["gapToGoal"] > g["move"]:
                where += " · beyond a normal move"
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
