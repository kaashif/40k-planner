# /// script
# dependencies = ["shapely>=2"]
# ///
"""Tabletop checks for the actions depicted in Twin Rhinos. No tactical thresholds.

Assume a level board, the marked features, the listed base sizes and the opponents
actually depicted. Does not certify visibility, physical overhang, CP or reactions.
Run using npm run test:legality from the repository root.
"""
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path
import json
import unittest

import shapely as sh
from check_geometry import BOARD, base, coherent, polygon


def load(name):
    return json.loads(Path(name).read_text(encoding="utf8"))


boards = load("app/planner/twin-rhinos.json")
army = load("armies/daemons-2000.json")
units = {u["id"]: u for u in army["units"]}
foes = {"newyear:" + u["id"]: u for u in load("plans/opponents/twin.json")["units"]}
layout = next(v for v in load("plans/maps/PF-TH.json")["layouts"] if v["id"] == "PF-TH-A")
walls = sh.union_all([polygon(t) for t in layout["terrain"] if t.get("feature")])
zones = {z["type"]: polygon(z) for z in layout["deploymentZones"]}
pieces = {k: {m["id"]: base(m) for m in v["markers"]} for k, v in boards.items()}


def models(key, group):
    return [pieces[key][m["id"]] for m in boards[key]["markers"] if m["unitId"] == group]


def side(key, colour):
    return sh.union_all([pieces[key][m["id"]] for m in boards[key]["markers"] if m["side"] == colour])


class TwinLegality(unittest.TestCase):
    def test_footprints_and_coherency(self):
        for name, board in boards.items():
            with self.subTest(name=name):
                groups = defaultdict(list)
                for m in board["markers"]:
                    shape = pieces[name][m["id"]]
                    self.assertTrue(BOARD.covers(shape), m["id"])
                    self.assertLess(shape.intersection(walls).area, 1e-6, m["id"])
                    groups[m["side"], m["unitId"]].append(shape)
                for (i, a), (j, b) in combinations(pieces[name].items(), 2):
                    if a.intersects(b):
                        self.assertLess(a.intersection(b).area, 1e-6, (i, j))
                for unit, group in groups.items():
                    self.assertTrue(coherent(group), unit)

    def test_opening_zones_infiltration_and_reserves(self):
        for key in ("deploy", "buffer", "scout", "onboard", "angright", "belakor", "skstart", "theirline",
                    "opening", "openingang", "opensk", "table", "tableang"):
            with self.subTest(name=key):
                b = boards[key]
                initial = b["markers"]
                reserves = b.get("deepStrikeMarkers", [])
                roster = [m for m in initial + reserves if m["side"] == "blue"]
                self.assertEqual(Counter(m["rosterUnitId"] for m in roster),
                                 Counter({i: u["models"] for i, u in units.items()}))
                for m in roster:
                    u = units[m["rosterUnitId"]]
                    self.assertEqual(m["unitId"], u.get("attachedTo", u["id"]))
                    self.assertEqual(sorted([m["widthMm"], m["heightMm"]]),
                                     sorted([u["baseMm"], u.get("heightMm", u["baseMm"])]))
                self.assertTrue({m["unitId"] for m in initial}.isdisjoint(m["unitId"] for m in reserves))
                for colour, catalogue in (("blue", units), ("red", foes)):
                    ids = {m["rosterUnitId"] for m in reserves if m["side"] == colour}
                    self.assertLessEqual(sum(catalogue[i]["points"] for i in ids), army["pointsLimit"]/2)
                for m in initial:
                    us = m["side"] == "blue"
                    own, other = ("player", "opponent") if us else ("opponent", "player")
                    shape = pieces[key][m["id"]]
                    if zones[own].covers(shape):
                        continue
                    self.assertIn(m["unitId"], ("cd-n", "newyear:gm"))
                    self.assertGreater(shape.distance(zones[other]), 8)
                    self.assertGreater(shape.distance(side(key, "red" if us else "blue")), 8)

    def test_reinforcement_exclusions_and_warp_rifts(self):
        for key, group, gap in [
            ("pounce", "cd-t", 8), ("tempo", "cd-t", 6), ("ingress", "cd-k", 8),
            ("denizens", "cd-k", 6), ("switch", "cd-k", 6),
            ("strike", "cd-k", 8), ("strike", "cd-j", 8), ("turn2", "cd-k", 8),
            ("turn2", "cd-j", 8), ("arrive", "newyear:A", 8),
            ("rearskar", "cd-k", 6), ("minskar", "cd-k", 6), ("skreturn", "cd-k", 6),
            ("mainfirst", "cd-k", 6), ("afterskar", "cd-k", 6), ("otherfirst", "cd-k", 6),
            ("looseskar", "cd-k", 6), ("invside", "newyear:inv", 8), ("invboth", "newyear:A", 8),
            ("mainreturn", "cd-r", 8), ("afterreturn", "cd-r", 8),
            ("oneskar", "cd-k", 6), ("foedrop", "cd-k", 6), ("doublefirst", "cd-k", 6),
            ("angreturn", "cd-k", 6),
        ]:
            arrivals = models(key, group)
            self.assertTrue(arrivals, key)
            enemy = side(key, "blue" if group.startswith("newyear:") else "red")
            self.assertGreater(sh.union_all(arrivals).distance(enemy), gap, key)
        for key in ("stays", "early", "late", "away", "frontall", "rearall", "minall",
                    "mainall", "afterall", "otherall", "looseall", "doubleall"):
            # The near reaction precedes the Bloodcrushers in 'early' and follows them in 'late'.
            positions = pieces[key]
            anchor = positions[2]
            self.assertGreater(anchor.distance(side("denizens" if key in ("early", "late", "away") else key, "red")), 6)
            riders = models(key, "cd-j")
            self.assertEqual(len(riders), units["cd-j"]["models"] + units["cd-l"]["models"])
            enemy = side("stays" if key == "late" else key, "red")
            for oval in riders:
                self.assertGreater(oval.distance(enemy), 6, key)
                self.assertTrue(anchor.buffer(6, quad_segs=96).covers(oval), key)

    def test_exit_permissions_and_distances(self):
        for key, trigger in [("early", "cd-k"), ("away", "cd-k"), ("late", "cd-j")]:
            hull = pieces[key][39]
            self.assertLessEqual(sh.union_all(models(key, trigger)).distance(hull), 8)
            squad = models(key, "newyear:moe")
            self.assertEqual(len(squad), sum(m["count"] for m in foes["newyear:moe"]["models"]))
            for model in squad:
                self.assertTrue(hull.buffer(3).covers(model), key)
                self.assertGreater(model.distance(side(key, "blue")), 2, key)
        for key, before in [("wreck", "contact"), ("frontwreck", "frontboth"), ("escape", "impact"), ("catch", "impact")]:
            hull = pieces[before][39]
            for model in models(key, "newyear:moe"):
                self.assertTrue(hull.buffer(6).covers(model), key)
                self.assertLessEqual(model.distance(hull), 3, key)
                self.assertLess(model.intersection(hull).area, 1e-6)
                self.assertGreater(model.distance(side(key, "blue")), 2, key)

    def test_countercharge_and_charger_paths(self):
        # Normal moves on a flat board and the specific flight shown in the guide.
        for start, finish, group, budget in [
            ("second", "deny", "cd-n", 5), ("arrive", "answer", "cd-t", 10),
            ("deploy", "first", "cd-p", 5), ("deploy", "second", "cd-p", 5),
        ]:
            for a, b in zip(models(start, group), models(finish, group), strict=True):
                self.assertLessEqual(a.centroid.distance(b.centroid), budget + 1e-6)
                self.assertGreater(b.distance(side(finish, "red")), 2)
        for start, finish, budget in [("stays", "contact", 7), ("wreck", "close", 3),
                                      ("frontall", "frontboth", 7), ("frontwreck", "frontpile", 3),
                                      ("mainreturn", "mainhit", 7), ("mainwreck", "mainpile", 3),
                                      ("afterreturn", "afterhit", 7), ("afterwreck", "afterpile", 3),
                                      ("otherall", "otherhit", 7), ("otherwreck", "otherpile", 3)]:
            active = dict(pieces[start])
            charge = 39 in active
            target = active[39] if charge else sh.union_all(models(start, "newyear:moe"))
            for group in ("cd-k", "cd-j"):
                unit = sh.union_all(models(start, group))
                self.assertLessEqual(unit.distance(target), budget if charge else 5)
                self.assertLessEqual(sh.union_all(models(finish, group)).distance(target), 2)
            for i in (2, 5, 6, 7, 8, 9, 10, 11):
                a, b = active.pop(i), pieces[finish][i]
                path = [a, b]
                if charge and i == 6:
                    m = next(m for m in boards[start]["markers"] if m["id"] == i)
                    path.insert(1, base(dict(m, x=22.9, y=31.7)))
                length = sum(x.centroid.distance(y.centroid) for x, y in zip(path, path[1:]))
                self.assertLessEqual(length, budget + 1e-6)
                if length > 1e-6:
                    self.assertLess(b.distance(target), a.distance(target))
                for x, y in zip(path, path[1:]):
                    sweep = x.union(y).convex_hull
                    self.assertFalse(sweep.intersects(walls), (finish, i))
                    self.assertFalse(any(sweep.intersects(z) for z in active.values()), (finish, i))
                active[i] = b

    def test_nurglings_movement_and_engagement(self):
        # The three published scenarios show different rolls. No prescribed
        # staging spot, charge probability or number of protected units.
        for start, end, maximum in [("deploy", "nadvance", 5+3), ("nadvance", "nwalk", 5)]:
            for a, b in zip(models(start, "cd-n"), models(end, "cd-n"), strict=True):
                self.assertLessEqual(a.centroid.distance(b.centroid), maximum)
                self.assertGreater(b.distance(side(end, "red")), 2)
        for model in models("nhide", "cd-n"):
            self.assertGreater(model.distance(side("nhide", "red")), 8)
        for start, end, roll in [("nwalk", "ntag", 3), ("nwait", "nlast", 6), ("nnear", "ncatch", 7)]:
            target = sh.union_all(models(end, "newyear:moe"))
            before = models(start, "cd-n")
            self.assertLessEqual(sh.union_all(before).distance(target), min(12, roll))
            self.assertLessEqual(sh.union_all(models(end, "cd-n")).distance(target), 2)
            for a, b in zip(before, models(end, "cd-n"), strict=True):
                self.assertLessEqual(a.centroid.distance(b.centroid), roll)
                self.assertLess(b.distance(target), a.distance(target))
                self.assertLess(a.union(b).convex_hull.intersection(side(end, "red")).area, 1e-6)
                for hull in models(end, "newyear:R2"):
                    self.assertGreater(b.distance(hull), 2)

    def test_scout_and_transport_moves(self):
        for start, end in [("scout", "scoutreply"), ("opening", "firstscout"), ("theirline", "theirpush"),
                           ("intervene", "redpush"), ("redpush", "redwave"), ("redpush", "chargewave"),
                           ("redwave", "oneleaves"), ("oneleaves", "bothleave"), ("opening", "themfirst"),
                           ("theirpush", "theirgap"), ("theirline", "theirex"), ("theirex", "theirmin")]:
            for m in boards[start]["markers"]:
                if m["side"] != "red":
                    continue
                i = m["id"]
                a, b = pieces[start][i], pieces[end][i]
                if a.equals(b):
                    continue
                scout = end in ("scoutreply", "firstscout")
                distance = m.get("scoutInches", 0) if scout else m["moveInches"]
                self.assertLessEqual(a.centroid.distance(b.centroid), distance, (end, i))
                self.assertGreater(b.distance(side(end, "blue")), 8 if scout else 2, (end, i))
                if m.get("shape") == "hull":
                    self.assertFalse(a.union(b).convex_hull.intersects(walls), (end, i))

    def test_skarbrand_ground_route(self):
        for start, end, waypoints, limit in [
            ("skpush", "skwalk", [(14.72, 41.36), (15.46, 39.62), (15.46, 35.6), (15.75, 34.15)], 10+4),
            ("skwalk", "skcharge", [], 7), ("skreturn", "skhit", [], 7),
            ("rearall", "rearhit", [], 8),
        ]:
            a, b = pieces[start][2], pieces[end][2]
            route = sh.LineString([a.centroid.coords[0], *waypoints, b.centroid.coords[0]])
            sweep = route.buffer(units["cd-k"]["baseMm"]/50.8, quad_segs=96)
            self.assertLessEqual(route.length, limit, end)
            self.assertFalse(sweep.intersects(walls), end)
            self.assertFalse(sweep.intersects(side(start, "red")), end)
            if end == "skwalk":
                self.assertGreater(sweep.distance(side(start, "red")), 2)
            else:
                group = "newyear:jak" if end == "rearhit" else "newyear:R2"
                target = sh.union_all(models(start, group))
                self.assertLessEqual(a.distance(target), limit, end)
                self.assertLessEqual(b.distance(target), 2, end)

    def test_normal_move_and_heroic(self):
        # Layout A light features T10-feat1 and T06-feat1 allow horizontal passage (13.06).
        # Keep all obstacles in the separate end-position checks.
        dense_or_unknown = sh.union_all([polygon(t) for t in layout["terrain"] if t.get("feature")
                                         and polygon(t).bounds[:2] not in ((16.83, 42.09), (17.49, 36.12))])
        for first, last, flown in [("firstscout", "score", ()), ("score", "intervene", (4,)),
                                   ("theirpickup", "ownreply", ())]:
            for m in boards[first]["markers"]:
                i = m["id"]
                if m["side"] != "blue":
                    continue
                a, b = pieces[first][i], pieces[last][i]
                if a.equals(b):
                    continue
                self.assertLessEqual(a.centroid.distance(b.centroid), m["moveInches"] - (2 if i in flown else 0))
                self.assertGreater(b.distance(side(last, "red")), 2)
                if i in (1, 3, 4) and i not in flown:
                    self.assertFalse(a.union(b).convex_hull.intersects(dense_or_unknown), (last, i))
        target = pieces["chargewave"][1]
        self.assertLessEqual(sh.union_all(models("chargewave", "newyear:eight")).distance(target), 7)
        for i in range(51, 55):
            a, b = pieces["chargewave"][i], pieces["guohit"][i]
            self.assertLessEqual(a.centroid.distance(b.centroid), 7)
            self.assertLess(b.distance(target), a.distance(target))
            self.assertFalse(a.union(b).convex_hull.intersects(side("guohit", "blue")))
        chargers = sh.union_all(models("guohit", "newyear:eight"))
        self.assertLessEqual(chargers.distance(target), 2)
        a, b = pieces["guohit"][4], pieces["hero"][4]
        self.assertGreater(a.distance(side("guohit", "red")), 2)
        self.assertLessEqual(a.distance(chargers), min(4, 12))
        self.assertLessEqual(a.centroid.distance(b.centroid), 4)
        self.assertLessEqual(b.distance(chargers), 1)
        sweep = a.union(b).convex_hull
        self.assertFalse(sweep.intersects(dense_or_unknown))
        for i, g in pieces["guohit"].items():
            if i != 4:
                self.assertFalse(sweep.intersects(g), i)
        for key in ("redwave", "hero", "themfirst"):
            self.assertGreater(sh.union_all(models(key, "cd-r")).distance(side(key, "red")), 2)

    def test_pickups_and_split_charges(self):
        for before, after in (("auditgap", "sololift"), ("bothshift", "doublelift"),
                              ("foemass", "foelift"), ("angloss", "angpick")):
            left = set(pieces[before]) - set(pieces[after])
            reserves = {m["id"] for m in boards[after]["deepStrikeMarkers"]}
            self.assertTrue(left <= reserves)
            for m in boards[before]["markers"]:
                if m["id"] not in left:
                    continue
                self.assertGreater(pieces[before][m["id"]].distance(side(before, "red")), 2)
                if m["unitId"] != "cd-r" and after == "doublelift":
                    self.assertTrue(zones["player"].covers(pieces[before][m["id"]]))
                self.assertTrue(all(o["id"] in left for o in boards[before]["markers"]
                                    if o["unitId"] == m["unitId"]))
        for first, last in (("tablehold", "mass"), ("anghold", "angmass")):
            for i in range(51, 63):
                start, end = pieces[first][i], pieces[last][i]
                self.assertLessEqual(start.centroid.distance(end.centroid), 10 if i < 55 else 14)
                self.assertGreater(end.distance(side(last, "blue")), 2)
        attackers = sh.union_all(models("mass", "newyear:eight"))
        targets = [pieces["mass"][i] for i in (1, 4)]
        for target in targets:
            self.assertLessEqual(attackers.distance(target), 10)
            self.assertLessEqual(sh.union_all(models("doubletag", "newyear:eight")).distance(target), 2)
        defenders = side("mass", "blue")
        for i in range(51, 55):
            start, end = pieces["mass"][i], pieces["doubletag"][i]
            self.assertLessEqual(start.centroid.distance(end.centroid), 10)
            self.assertLessEqual(min(end.distance(t) for t in targets), 1)
            self.assertFalse(start.union(end).convex_hull.intersects(defenders))
            for m in boards["mass"]["markers"]:
                if m["side"] == "blue" and m["id"] not in (1, 4):
                    self.assertGreater(end.distance(pieces["mass"][m["id"]]), 2)
        for first, last, i in [("anghold","angmass",82), ("sololift","leftwing",4), ("angpick","angcounter",3),
                               ("leftwing","darkmaster",3), ("foehit","foethen",3), ("foehit","foethen",4)]:
            start, end = pieces[first][i], pieces[last][i]
            self.assertLessEqual(start.centroid.distance(end.centroid), 12 if i == 82 else 10)
            self.assertGreater(end.distance(side(last, "blue" if i == 82 else "red")), 2)
        for first, last in (("darkmaster","rightwing"), ("foelift","foereply")):
            for i in range(5, 12):
                start, end = pieces[first][i], pieces[last][i]
                self.assertLessEqual(start.centroid.distance(end.centroid), 10)
                self.assertFalse(start.union(end).convex_hull.intersects(walls))
                self.assertGreater(end.distance(side(last, "red")), 2)
        for first, last, unit, enemy, roll in [
                ("angmass","angslam","newyear:A","cd-g",8),
                ("angreturn","angcommit","cd-b","newyear:A",3),
                ("angreturn","angcommit","cd-k","newyear:R2",7),
                ("angreturn","angcommit","cd-j","newyear:bl",3),
                ("oneskar","allcharges","cd-k","newyear:R2",7),
                ("oneskar","allcharges","cd-b","newyear:ex",6),
                ("oneskar","allcharges","cd-t","newyear:R",5),
                ("oneskar","allcharges","cd-j","newyear:bl",3),
                ("foedrop","foehit","cd-k","newyear:R2",7),
                ("foedrop","foehit","cd-j","newyear:bl",3)]:
            target = sh.union_all(models(first, enemy))
            self.assertLessEqual(sh.union_all(models(first, unit)).distance(target), min(roll, 12))
            self.assertLessEqual(sh.union_all(models(last, unit)).distance(target), 2)
            for m in boards[first]["markers"]:
                if m["unitId"] != unit:
                    continue
                a, b = pieces[first][m["id"]], pieces[last][m["id"]]
                self.assertLessEqual(a.centroid.distance(b.centroid), roll)
                self.assertLess(b.distance(target), a.distance(target))
                if a.distance(target) <= roll + 1:
                    self.assertLessEqual(b.distance(target), 1)
                sweep = a.union(b).convex_hull
                self.assertFalse(sweep.intersects(walls))
                for other in boards[first]["markers"]:
                    if other["side"] == m["side"]:
                        continue
                    shape = pieces[first][other["id"]]
                    self.assertFalse(sweep.intersects(shape))
                    if other["unitId"] != enemy:
                        self.assertGreater(b.distance(shape), 2)

    def test_coherency_thresholds(self):
        # 03.03 requires a neighbour and a maximum separation, not an extra chain test.
        def group(xs):
            return [sh.Point(x, 10).buffer(.5) for x in xs]
        self.assertTrue(coherent(group([1, 4, 8, 11])))
        self.assertFalse(coherent(group([1, 4.01])))
        self.assertFalse(coherent(group([1, 4, 8.01, 11.01])))


if __name__ == "__main__":
    unittest.main(verbosity=2)
