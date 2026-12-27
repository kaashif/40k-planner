"""Independent, bounded open-lane search for single round scoring models."""

from heapq import heappop, heappush
from itertools import pairwise, product
from math import ceil, dist, hypot, sqrt

import numpy as np
import shapely as sh


def objective_search(base, radius, move, goals, board, obstacles, enemies):
    """Find short candidate routes to each contact count without supplied waypoints.

    A conservative clearance margin covers the entire grid step. Recheck the
    swept disc directly after removing superfluous waypoints. A missed route
    on the grid is not proof that a route is impossible on the table.
    """
    start = tuple(round(v, 6) for v in base.centroid.coords[0])
    step = 0.125
    budget = move + 6
    span = ceil(budget / step)
    blocked = sh.union_all([*obstacles, *(p.buffer(2.005) for p in enemies)])
    free = board.difference(blocked).buffer(-radius - 0.01, quad_segs=64)
    if not free.covers(sh.Point(start)):
        return {"routes": [], "byRoll": [0] * 7, "blocked": True}
    # A grid edge can stray at most half a diagonal step from a vertex.
    safe = free.buffer(-step / sqrt(2))
    sh.prepare(safe)
    axis = np.arange(-span, span + 1) * step
    x, y = np.meshgrid(start[0] + axis, start[1] + axis, indexing="ij")
    valid = sh.contains_xy(safe, x, y)
    hits = np.zeros(x.shape, dtype=np.int16)
    for goal in goals:
        hits += sh.contains_xy(goal.buffer(radius - 0.04, quad_segs=64), x, y)

    def point(i, j):
        return (float(x[i, j]), float(y[i, j]))

    root = (span, span)
    paths = {root: None}
    cost = {root: 0}
    queue = [(0, root)]
    choices = {}
    steps = [
        (a, b, hypot(a, b) * step) for a, b in product((-1, 0, 1), repeat=2) if a or b
    ]
    while queue:
        length, cell = heappop(queue)
        if length > cost[cell]:
            continue
        i, j = cell
        n = int(hits[i, j])
        if n and n not in choices:
            rev = []
            curr = cell
            while curr is not None:
                rev.append(point(*curr))
                curr = paths[curr]
            route = [rev.pop()]
            while rev:
                for index, pt in enumerate(rev):
                    if free.covers(sh.LineString([route[-1], pt])):
                        route.append(pt)
                        del rev[index:]
                        break
                else:
                    break
            if not rev:
                travel = sum(dist(a, b) for a, b in pairwise(route))
                choices[n] = {
                    "contacts": n,
                    "travel": round(travel, 3),
                    "advance": max(0, ceil(travel - move - 1e-6)),
                    "path": route,
                }
        for a, b, d in steps:
            v = (i + a, j + b)
            total = length + d
            if total > budget + 1 or total >= cost.get(v, float("inf")):
                continue
            if min(v) < 0 or max(v) > 2 * span or not valid[v]:
                continue
            if cell == root and not free.covers(sh.LineString([start, point(*v)])):
                continue
            cost[v] = total
            paths[v] = cell
            heappush(queue, (total, v))
    routes = [r for r in choices.values() if r["advance"] <= 6]
    return {
        "routes": routes,
        "byRoll": [
            max([0, *[r["contacts"] for r in routes if r["advance"] <= d]])
            for d in range(7)
        ],
    }
