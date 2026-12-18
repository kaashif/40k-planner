"""uv run --with reportlab --with shapely --with numpy python scripts/custodes-priority.py"""

import hashlib
import json
import re
from io import BytesIO
from itertools import combinations
from math import atan2, comb, cos, dist, sin
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfgen.canvas import Canvas
from shapely.affinity import scale
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry import box as bounds_box
from shapely.ops import unary_union

out = Path(__file__).resolve().parents[1] / "public/matchups/custodes-priority.pdf"
c = Canvas(str(out), pagesize=(842, 595), invariant=1)
c.setTitle("Monster Mash  |  Take and Hold vs Priority Assets")
navy, blue, red, green, gold, ink = [
    "#112D40",
    "#195C97",
    "#A74336",
    "#006957",
    "#F9C65F",
    "#1A3444",
]


def fill(col):
    c.setFillColor(HexColor(col))


def label(x, y, msg, size=11, col=ink, bold=False, center=False):
    fill(col)
    c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
    (c.drawCentredString if center else c.drawString)(x, 595 - y, msg)


def para(x, y, msg, width=387, size=11.4):
    lines = simpleSplit(msg, "Helvetica", size, width)
    for j, line in enumerate(lines):
        label(x, y + j * 14, line, size)
    return y + len(lines) * 14


def box(x, y, w, h, col):
    fill(col)
    c.rect(x, 595 - y - h, w, h, fill=1, stroke=0)


def badge(x, y, n):
    fill(gold)
    c.setStrokeColor(HexColor(navy))
    c.setLineWidth(1.5)
    c.circle(x, 595 - y, 10, fill=1)
    label(x, y + 3.7, str(n), 11, navy, True, True)


def header(k, title):
    box(0, 0, 842, 595, "#FCFBF7")
    box(0, 0, 842, 61, navy)
    label(
        24,
        21,
        "MONSTER MASH    /    TAKE AND HOLD     vs     CUSTODES    /    PRIORITY ASSETS",
        10,
        gold,
        True,
    )
    label(24, 48, title, 21, "#FFFFFF", True)
    label(786, 41, k, 21, gold, True, True)


def footer(links):
    box(0, 564, 842, 31, navy)
    x = 23
    for name, url in links:
        label(x, 583, name, 9.5, "#FFFFFF", True)
        w = c.stringWidth(name, "Helvetica-Bold", 9.5)
        c.linkURL(url, (x, 6, x + w, 24), relative=0)
        x += w + 23
    assert x < 849, x
    c.showPage()


wiki = "https://wahapedia.ru/wh40k11ed/"
core = wiki + "the-rules/core-rules/"
mission = wiki + "the-rules/warhammer-event-companion/"
cust = wiki + "factions/adeptus-custodes/"
daemon = wiki + "factions/chaos-daemons/"
vod = "https://www.youtube.com/watch?v=6RpQQeGGKoQ&t=35730s"
vod2 = "https://www.youtube.com/watch?v=b9ZfIN7i8_0&t=11350s"
gdm = "https://gdmissions.app/11th/layouts/take-and-hold/priority-assets"
official = "https://assets.warhammer-community.com/eng_09-12_warhammer40k_event_companion-nhuujbdwr1-bkjc4crzf4.pdf"
rapid = "https://rapidingress.com/terrain-data-11e.js"


def source(url, sha):
    data = urlopen(
        Request(url, headers={"User-Agent": "40k-planner-layout-sync/2.0"}), timeout=45
    ).read()
    if hashlib.sha256(data).hexdigest() != sha:
        raise ValueError("Recheck revised layout before rebuilding: " + url)
    return data


layout_data = source(
    rapid, "33bce3ee3f1ae3b6ceac41b8baa519efcad8aff6d0b736715f27535b6f43ace2"
)
vectors = json.loads(
    re.search(rb"const ELEVEN_E_LAYOUTS = (\[.*?\]);", layout_data, re.S)[1]
)
hashes = [
    "ab084f454cdd81a8b230f5be189808cb3f970fd8bdbf2c48ddf2690bd777bc4d",
    "65fe44291b4935b7151a8c07f335d6a6b0786ab28f467a420a250208801f8518",
    "ed1bae53b5ed71294cc29b77a3a506ec804b37237d97a8ecccdfe37e6e2767e6",
]


def formations(k):
    def block(x, y):
        return [(x + 1.5 * i, y + 1.5 * j) for j in range(2) for i in range(5)] + [
            (x + 3, y + 3)
        ]

    if k == "A":
        return dict(
            B=[(24.75, 51)],
            L=[(33, 46)],
            H=[(x, 52) for x in (34, 37, 40)] + [(34, 54), (37, 54)],
            P=block(10, 55),
            S=[(42, 33), (40.5, 34), (42, 35)],
            N=[(27, 23), (29.5, 21.25), (30.75, 23)],
        )
    if k == "B":
        return dict(
            B=[(24, 49)],
            L=[(16, 50.5)],
            H=[(x, 50) for x in (33.5, 36.5, 39.5)] + [(33.5, 52), (36.5, 52)],
            P=block(3, 43),
            S=[(40, 43), (41.5, 43), (40, 44.5)],
            N=[(27, 27.25), (30, 27.25), (33, 27.25)],
        )
    return dict(
        B=[(41.5, 29)],
        L=[(41.5, 21)],
        H=[(40, 34 + 2 * i) for i in range(5)],
        P=[(33 + 1.5 * j, 1.5 + 1.5 * i) for i in range(5) for j in range(2)]
        + [(36, 4)],
        S=[(33, 54), (33, 55.5), (33, 57)],
        N=[(21.75, 46), (21.75, 49), (21.75, 52)],
    )


def getgeo(l):
    def geom(t):
        return Polygon([(p["y"], p["x"]) for p in t["points"]]).buffer(0)

    walls = unary_union([geom(t) for t in l["terrain"] if t.get("feature")])
    targets = [
        geom(t)
        for t in l["terrain"]
        if t.get("objective", {}).get("type") == "expansion"
    ]
    home = next(
        geom(t)
        for t in l["terrain"]
        if t.get("objective", {}).get("owner") == "defender"
    )
    return walls, targets, home


radii = {k: r / 25.4 for k, r in dict(B=50, L=50, P=16, H=30, S=16, N=20).items()}
routes = [
    [((10, 55), (10.5, 49.3)), ((42, 33), (38.25, 17))],
    [((7.5, 43), (7.5, 40)), ((41.5, 43), (41.5, 29.25))],
    [((33, 7.5), (29, 7.5)), ((33, 57), (21.25, 55.25))],
]
trailing = {
    "A": [((40.5, 34), (39.75, 18.25)), ((42, 35), (40.5, 20))],
    "B": [((40, 43), (41.5, 30.9)), ((40, 44.5), (41.5, 32.55))],
    "C": [((33, 55.5), (22.85, 55.5)), ((33, 54), (24.45, 55.5))],
}


def check(k, units, l, art, bounds, paths):
    walls, targets, home = getgeo(l)
    ours = {
        "A": Polygon([(0, 60), (44, 30), (44, 60)]),
        "B": bounds_box(0, 42, 44, 60),
        "C": bounds_box(32, 0, 44, 60),
    }[k]
    redzone = {
        "A": Polygon([(0, 0), (44, 0), (0, 30)]),
        "B": bounds_box(0, 0, 44, 18),
        "C": bounds_box(0, 0, 12, 60),
    }[k]
    targets.sort(key=ours.distance)
    # Independent check against green and ochre terrain pixels on the GDM artwork.
    r, g, b = np.asarray(art.convert("RGB"), dtype=np.int16).transpose(2, 0, 1)
    yy, xx = np.where(
        ((g > r + 35) & (g > b + 13) & (g < 144)) | ((r > 200) & (b < 70) & (g > 100))
    )
    x0, y0, x1, y1 = bounds
    xx = (xx + 0.5 - x0) * 44 / (x1 - x0)
    yy = (yy + 0.5 - y0) * 60 / (y1 - y0)
    shapes = {}
    gaps = {}
    for name, pts in units.items():
        shapes[name] = []
        radius = radii[name]
        ratio = 35.5 / 60 if name == "H" else 1
        for x, y in pts:
            base = scale(Point(x, y).buffer(radius, quad_segs=128), 1, ratio)
            shapes[name].append(base)
            assert np.hypot(xx - x, (yy - y) / ratio).min() > radius + 0.05
            assert base.distance(walls) > 0.055 and bounds_box(0, 0, 44, 60).contains(
                base
            )
            if name != "N":
                assert ours.contains(base)
        group = shapes[name]
        if len(group) > 1:
            for a in group:
                gaps_to_others = [a.distance(b) for b in group if b is not a]
                assert min(gaps_to_others) < 2 and max(gaps_to_others) < 9
        gaps[name] = min(redzone.distance(Point(p)) - radius for p in pts)
    assert len(sum(shapes.values(), [])) == 24
    assert all(
        a.distance(b) > 0.05 for a, b in combinations(sum(shapes.values(), []), 2)
    )
    assert gaps["N"] > 8 and any(a.intersects(home) for a in shapes["H"])
    assert min(gaps["B"], gaps["L"]) > 26
    link = dist(units["B"][0], units["L"][0]) - 100 / 25.4
    assert link < 6
    # Check lead and trailing paths against both sources.
    landings = [p[1] for p in [paths[1]] + trailing[k]]
    assert all(
        2 * radii["S"] < dist(a, b) < 2 * radii["S"] + 2
        for a, b in zip(landings, landings[1:])
    )
    for n, (start, end), goal in zip(
        "PSSS", paths + trailing[k], targets + [None, None]
    ):
        assert start in units[n]
        path = LineString([start, end])
        assert path.distance(walls) > radii[n] + 0.05 and (
            goal is None or goal.distance(Point(end)) < radii[n]
        )
        assert path.length <= (6 if n == "P" else 17 if k == "A" else 14)
        if n == "S":
            assert all(
                path.distance(base) > radii[n]
                for key in shapes
                if key != "S"
                for base in shapes[key]
            )
        a, b = start
        dx, dy = end[0] - a, end[1] - b
        f = np.clip(((xx - a) * dx + (yy - b) * dy) / (dx * dx + dy * dy), 0, 1)
        assert np.hypot(xx - a - dx * f, yy - b - dy * f).min() > radii[n] + 0.05
        assert all(
            Point(end).distance(shape) > radii[n]
            for key in shapes
            if key != n
            for shape in shapes[key]
        )
    return gaps, link, [ours.distance(t) for t in targets]


def xy(pt):
    return 29 + 7.2 * pt[0], 595 - 85 - 7.2 * pt[1]


def line(a, b, col, width):
    c.setLineWidth(width)
    c.setStrokeColor(HexColor(col))
    c.line(*a, *b)


def render(k, art, bounds, units, paths):
    # Clip the unmodified card to its grid, normalising x and y separately.
    x0, y0, x1, y1 = bounds
    sx, sy = 44 * 7.2 / (x1 - x0), 60 * 7.2 / (y1 - y0)
    c.saveState()
    clip = c.beginPath()
    clip.rect(29, 78, 44 * 7.2, 60 * 7.2)
    c.clipPath(clip, stroke=0)
    c.drawImage(
        ImageReader(art),
        29 - x0 * sx,
        78 - (art.height - y1) * sy,
        art.width * sx,
        art.height * sy,
    )
    for key, reach, col in [
        ("N", 8, "#AB2013"),
        ("B", 18, "#1172AD"),
        ("L", 18, "#69309B"),
    ]:
        for pt in units[key]:
            for color, width in [("#FFFFFF", 2), (col, 1)]:
                c.setDash(3, 2)
                c.setStrokeColor(HexColor(color))
                c.setLineWidth(width)
                c.circle(*xy(pt), 7.2 * (radii[key] + reach))
    c.setDash()
    for start, end in paths:
        x, y = xy(start)
        u, v = xy(end)
        angle = atan2(v - y, u - x)
        for color, width in [("#FFFFFF", 3.5), (navy, 1.8)]:
            line((x, y), (u, v), color, width)
            for offset in [-0.5, 0.5]:
                line(
                    (u, v),
                    (u - 6 * cos(angle + offset), v - 6 * sin(angle + offset)),
                    color,
                    width,
                )
    for name, pts in units.items():
        for j, pt in enumerate(pts):
            x, y = xy(pt)
            rx = 7.2 * radii[name]
            ry = rx * 35.5 / 60 if name == "H" else rx
            code = "J" if name == "P" and j == 10 else name
            fill(
                dict(B="#95DBFF", L="#DEBAFF", J="#F2B5D9", N="#FF987E").get(code, gold)
            )
            c.setStrokeColor(HexColor(navy))
            c.setLineWidth(0.6)
            c.ellipse(x - rx, y - ry, x + rx, y + ry, stroke=1, fill=1)
            sz = 11 if name in "BL" else 6
            label(x, 595 - y + sz * 0.34, code, sz, navy, True, True)
    c.restoreState()
    for d in range(45):
        x, y = xy((d, 0))
        line((x, y), (x, y + (5 if d % 4 == 0 else 2)), navy, 0.6)
        if d % 4 == 0:
            label(x, 77, str(d), 7, navy, True, True)
    for d in range(61):
        x, y = xy((0, d))
        line((x, y), (x - (5 if d % 4 == 0 else 2), y), navy, 0.6)
        if d % 4 == 0:
            label(16, 597 - y, str(d), 7, navy, True, True)
    label(
        29,
        533,
        "X right, Y down from top left in inches. Blue deploys here.",
        9,
        navy,
        True,
    )
    line((29, 47), (101, 47), navy, 2)
    for i in range(11):
        line((29 + i * 7.2, 47), (29 + i * 7.2, 51), navy, 1)
    label(109, 551, '10" = 25.4 mm at 100% print size   /   1:10', 9)


for i, k in enumerate("ABC"):
    suffix = ["1", "2", "3-portrait"][i]
    url = f"https://gdmissions.app/assets/11th/layouts/base/take-and-hold-vs-priority-assets-{suffix}.png"
    art = Image.open(BytesIO(source(url, hashes[i])))
    bounds = (269, 757, 1384, 2277) if i < 2 else (267, 762, 1386, 2287)
    units = formations(k)
    layout = next(l for l in vectors if l["id"] == "PA-TH-" + k)
    gaps, link, exp = check(k, units, layout, art, bounds, routes[i])
    header(
        "0" + str(i + 1),
        k
        + "   /   "
        + [
            "Hold the lower left and push up the diagonal",
            "Hold the left and threaten the right",
            "Claim the upper right and threaten the lower left",
        ][i],
    )
    render(k, art, bounds, units, routes[i])

    def note(y, title, text):
        label(367, y, title, 12.5, navy, True)
        assert para(367, y + 16, text, 449, 10.7) <= y + 61, title

    note(
        88,
        "H    Flesh Hounds hold home",
        "Keep at least one base on the blue home footprint. Keep screening while the tank or Terminators can drop. Only lift the Hounds if another unit or Corrupt Realspace secures home.",
    )
    (p0, p1), (s0, s1) = routes[i]
    note(
        158,
        "P + J    Plaguebearers and Sloppity take your natural",
        f'The closer expansion is about {exp[0]:.1f}" from blue, versus {exp[1]:.1f}" for theirs. Move the lead base from {p0} to {p1} ({dist(p0, p1):.2f}"). Follow with the unit. Hold it until the end of YOUR next Command phase to make it sticky.',
    )
    note(
        228,
        "N    Block the Witchseekers’ Scout move",
        f'Nearest base edge to red is {gaps["N"]:.2f}". Each dashed red circle extends 8" from a base. Their Scouts must end outside all three. Slide the group along the line to match their deployment. Recheck the 8" exclusion from red and all enemies.',
    )
    note(
        298,
        "S    Threaten their natural",
        f'Lead base from {s0} to {s1} ({dist(s0, s1):.2f}"). '
        + [
            "Advance 3+ along this path or stage for turn two. No Slashing Dive after advancing.",
            "Use the outside of the wall. Check the thin overlap on the right edge. Advance if you need a wider detour.",
            "Use the bottom edge to pass below the angled ruin. Leave the Nurglings in place.",
        ][i]
        + " Count OC and keep the other two coherent.",
    )
    note(
        368,
        "B + L    Stage in the open with Wreathed in Shadows",
        f'Be’lakor {units["B"][0]} and Lord of Change {units["L"][0]} are {link:.2f}" apart edge to edge. The blue and purple arcs mark their individual 18" targeting limits. From the red line to each base is {gaps["B"]:.2f}" and {gaps["L"]:.2f}", respectively.',
    )
    box(365, 438, 457, 114, "#E2F0EA")
    label(377, 458, "TANK CHECK    /    Measure again after it moves", 11, green, True)
    para(
        377,
        476,
        [
            'Both gaps exceed 28". A straight 10" move alone cannot reach either targeting limit.',
            'Both gaps exceed 28". A straight 10" move alone cannot reach either targeting limit.',
            'Both gaps are below 28". A tank opposite either monster can get inside 18" with a straight 10" move. Shift sideways or break line of sight.',
        ][i]
        + " Watch for a pivot, Advance with Unlimited Endurance or a reserve arrival. See page 8.",
        430,
        10.7,
    )
    label(
        377,
        537,
        "Deep Strike    GUO 285  /  Skarbrand 330  /  led Bloodcrushers 295",
        10,
        navy,
        True,
    )
    footer(
        [
            ("GDMissions " + k, url),
            ("GW p. " + str(21 + i), official + "#page=" + str(21 + i)),
            ("Core rules", core),
            ("Witchseekers", cust + "Witchseeker-Squad"),
            ("Nurglings", daemon + "Nurglings"),
            ("Be’lakor", daemon + "Be-lakor"),
            ("Scoring", mission),
        ]
    )


def binom(n, p, k):
    return comb(n, k) * p**k * (1 - p) ** (n - k)


def kill(n, h, fail=0.5, reroll=False, wounds=10):
    # One defender save re-roll if there is a failure. Each failed save deals six.
    def fnp(m):
        return sum(binom(m * 6, 2 / 3, j) for j in range(wounds, 6 * m + 1))

    return sum(
        binom(n, h * 5 / 6 * fail, k)
        * (fnp(k) if not reroll else fail * fnp(k) + (1 - fail) * fnp(k - 1))
        for k in range(1, n + 1)
    )


def guards(n, p, per):
    return [sum(binom(n, p, k) for k in range(i * per, n + 1)) for i in (1, 2, 3)]


def pct(p):
    return f"{100 * p:.1f}%"


header("04", "Skarbrand   /   Strike profile and Epic Challenge")
label(24, 85, "Three full Allarus with Trajann attached", 15, navy, True)
para(
    24,
    104,
    "Use the strike profile. Each failed 4++ kills one 6W Allarus. Sweep needs three failures per model. With no modifiers, strike averages 2.51 dead and sweep averages just 0.85. Removing three vexilla-buffed Allarus takes 9 OC off the objective.",
    790,
)
label(24, 153, "Without Precision", 13, green, True)
label(446, 153, "Epic Challenge   /   1 CP", 13, green, True)
para(
    24,
    170,
    "Expected bodyguard kills and chance to kill at least two or all three. No defensive re-rolls.",
    370,
    10.8,
)
para(
    446,
    170,
    "Chance to kill Trajann from 10W through his 5+++ with strike. RR columns include one enemy save re-roll.",
    368,
    10.8,
)


def table(x, y, widths, rows):
    for j, row in enumerate(rows):
        box(
            x,
            y + j * 23,
            sum(widths),
            23,
            navy if not j else ("#E0EFEB" if j % 2 else "#EFF2F4"),
        )
        pos = x
        for v, w in zip(row, widths):
            label(pos + 6, y + 15 + j * 23, v, 10, "#FFFFFF" if not j else navy, True)
            pos += w


hits = [
    ("Normal", 5 / 6),
    ("Shadow Lord", 35 / 36),
    ("Kaptaris", 2 / 3),
    ("Both", 7 / 9),
]
left = [["Strike", "Mean", "2+ dead", "3 dead"]]
right = [["Strike", "4++", "4++ RR", "3++", "3++ RR"]]
for name, h in hits:
    g = guards(9, h * 5 / 12, 1)
    left.append([name, f"{sum(g):.2f}", pct(g[1]), pct(g[2])])
    right.append(
        [name] + [pct(kill(9, h, f, r)) for f in (0.5, 1 / 3) for r in (False, True)]
    )
table(24, 199, [143, 65, 79, 85], left)
table(446, 199, [108, 60, 70, 60, 70], right)
label(24, 337, "Make the decision after their defensive choices", 14, navy, True)
para(
    24,
    356,
    "At the start of EITHER player’s Fight phase, watch for Kaptaris (-1 to hit if readied) and Moment Shackle (3++ on Trajann or +3 axe attacks). Spend 1 CP just after selecting Skarbrand to fight if Trajann is visible and killing him matters more than the objective. If Trajann is alone, attack him directly for free.",
    380,
    11,
)
para(
    24,
    440,
    "At 1-7 wounds, Skarbrand has 11 strikes. Against Trajann with his normal 4++, that is "
    + pct(kill(11, 5 / 6))
    + " to kill, or "
    + pct(kill(11, 35 / 36))
    + " with Shadow Lord. If Trajann has only 6W left, nine normal strikes kill him "
    + pct(kill(9, 5 / 6, wounds=6))
    + " of the time. No Kaptaris or save re-roll here.",
    380,
    11,
)
label(446, 337, "Budget for the charge", 14, navy, True)
para(
    446,
    356,
    'From just over 6" away, roll 7+ (58.3%) or 82.6% with a full charge re-roll. From just over 8", roll 9+ (27.8%) or 47.8% with the re-roll. Allow room for the base and a legal path. With a 7+ charge and no re-rolls, the normal chance to reach and kill Trajann is '
    + pct(kill(9, 5 / 6) * 21 / 36)
    + ".",
    368,
    11,
)
para(
    446,
    440,
    'Assumptions: Skarbrand fights once with his own aura, 9 strikes at 2+ to hit and 2+ to wound, AP -4 and damage 6. Shadow Lord re-rolls hit rolls of 1 within 6". Kaptaris changes hits to 3+. No other modifiers. Each player can normally target a unit with only one stratagem per phase.',
    368,
    11,
)
footer(
    [
        ("Core 05, 11, 15, 24", core),
        ("Skarbrand", daemon + "Skarbrand"),
        ("Trajann", cust + "Trajann-Valoris"),
        ("Allarus", cust + "Allarus-Custodians"),
        ("Kaptaris", cust),
        ("Terminators   3:09:10", vod2),
    ]
)
assert round(sum(guards(17, 5 / 24, 3)), 2) == 0.85
header("05", "Win the third objective and make them leave it")


def section(x, y, title, body):
    label(x, y, title, 14, green, True)
    stop = para(x, y + 19, body, 375, 11.5)
    assert stop < y + 143, (title, stop)


section(
    25,
    91,
    "01    Open with Wreathed in Shadows",
    'Keep the Lord of Change within 6" of Be’lakor. While Wreathed is active, enemy models must be within 18" to shoot those units. Check the tank’s position after it moves. The Caladius Annihilator can Deep Strike, so screen behind the monsters too. If the tank has no shot, let it sit. If it holds a scoring lane, threaten it with Skarbrand or Screamers rather than sending both.',
)
section(
    25,
    241,
    "02    Keep home and make your natural sticky",
    "Hold home with Hounds. Hold your expansion with Plaguebearers until the end of YOUR next Command phase to make it sticky. Secure the near centre with the GUO. If both sides hold three, you get 5 VP at your main check and 4 at turn end. Flip one of theirs for a 4-2 split before your check and the same turn can pay 13 VP instead of 9.",
)
section(
    25,
    391,
    "03    Deny the Custodes action",
    "Secure Asset begins in THEIR Shooting phase on a non-home objective. They need control at the end of THEIR turn for 4 VP. Beat their OC before then. Engaging them can fail to stop the action because Conservai permits it. They also score 2 VP for destroying a unit that began their turn on a central objective. Keep expendable screens off the triangle when possible.",
)
section(
    443,
    91,
    "04    Make the Allarus commit first",
    'Guardians of the Throne can spend 1 CP to advance and charge. Allarus move 7" and get +1 to wound tougher targets in melee. Calistus can let them move through models, so leave depth behind the Nurglings. Keep Skarbrand and the Crushers offset. If Allarus can only charge one threat, the other can hit back. Lions of the Emperor’s pickup and damage reduction do not apply here.',
)
section(
    443,
    241,
    "05    Bring the countercharge",
    'Start Skarbrand in Deep Strike. From round 2, Rapid Ingress for 1 CP at the end of THEIR Movement phase can set up your next move. Deep Strike more than 8" away, or more than 6" if wholly in existing Shadow via Warp Rifts. During YOUR Movement phase, Denizens can buy the shorter drop. Never count his own arriving aura.',
)
section(
    443,
    391,
    "06    Save a way to reach their home",
    "At Nailhammer, watch Be’lakor reposition near the last Sister at 9:55:30. The players identify losing home as decisive at 10:05:20. For this mission, save Screamers or a Realm of Chaos pickup to threaten the 5 VP battle-end bonus. In the second VOD at 3:09:10, the players discuss the Terminators’ ingress and shooting. Both games predate the December update. Use them for positioning.",
)
footer(
    [
        ("Secure Asset", mission),
        ("Guardians", cust),
        ("Caladius", cust + "Caladius-Annihilator-Grav-Tank"),
        ("Warp Rifts", daemon),
        ("Nailhammer   9:55:30", vod),
        ("Debrief   10:05:20", vod.split("&")[0] + "&t=36320s"),
        ("Second VOD   3:09:10", vod2),
    ]
)
header("06", "If they deploy on the line")
section(
    25,
    91,
    "01    Block the Sisters before the roll-off",
    'If they show the Witchseekers, place Nurglings opposite them. If you must commit first, cover the approach to their expansion. Infiltrators must set up more than 8" horizontally from their deployment zone and all enemy units. Use the centres on page 7. Keep the 40 mm bases coherent. Check the actual terrain and every base.',
)
section(
    25,
    241,
    "02    Check the ends of the screen",
    'Witchseekers can Scout up to 7" but must finish more than 8" from every Nurgling. On the straight approach, an 8.5" gap leaves less than half an inch of forward Scout movement. They can still go around or stay still. The restriction ends after Scouts. Slide the screen along the line if needed. Leave room for the Screamers to land unengaged.',
)
section(
    25,
    391,
    "03    Decide whether to commit Screamers",
    'Move 14" normally or 12" if taking to the skies. Declare that choice before moving. After a Normal move over the Sisters, roll one die per Screamer for Slashing Dive. Each 4+ deals one mortal wound. Advancing gives up the dive. Three Screamers have only 3 OC, so count enemy models before going in. Hold back if Allarus can take them for free.',
)
section(
    443,
    91,
    "04    Respect the 1 CP advance and charge",
    "Guardians of the Throne can use Unlimited Endurance at the end of an Advance in THEIR Movement phase. The unit can shoot with Assault and charge. A readied unit can also use Calistus to pass through models during that Advance. It cannot finish engaged. The Scout screen alone will not protect your monsters.",
)
section(
    443,
    241,
    "05    Measure the nearest base, not its centre",
    'Allarus can cover 7" + D6 + 2D6. With no re-rolls, a clear 20" gap gives a 25.9% chance to reach you. At 22" or 24" it is 9.3% or 1.9%. A leading Trajann moves 8" if coherent. At 20", 22" and 24" he has 37.5%, 16.2% and 4.6%. Stay over 25" from Allarus and over 26" from Trajann to rule out both.',
)
section(
    443,
    391,
    "06    Stage for turn two",
    "Hounds stay home. Push the led Plaguebearers onto your expansion. Take a third objective with Be’lakor only if the return charge is poor. Holding three scores 4 VP at the end of YOUR turn. From round two, holding two scores 5 VP and holding more adds 4 at the end of YOUR Command phase (end of YOUR turn in round five). Enemy home adds 5 VP at battle end.",
)
footer(
    [
        ("Core 03, 09, 11, 24", core),
        ("Guardians and Calistus", cust),
        ("Allarus", cust + "Allarus-Custodians"),
        ("Trajann", cust + "Trajann-Valoris"),
        ("Screamers", daemon + "Screamers"),
        ("Mission", mission),
    ]
)
header("07", "Set out the bases   /   Coordinates in inches")
para(
    24,
    86,
    "Measure each base centre from the top-left board corner. X increases to the right and Y down. Use the side shown in blue. For the other side rotate the entire plan 180 degrees, replacing (X, Y) with (44 - X, 60 - Y). Check the physical walls before deploying.",
    788,
)
label(24, 131, "Unit and base size", 11, green, True)
label(
    235,
    131,
    "Centres in placement order     /     J is Sloppity Bilepiper",
    11,
    green,
    True,
)
names = {
    "B": "Be’lakor    100 mm",
    "L": "Lord of Change    100 mm",
    "H": "Hounds    60 x 35.5 mm",
    "P": "Plaguebearers    32 mm",
    "J": "Bilepiper    32 mm",
    "S": "Screamers    32 mm flying",
    "N": "Nurglings    40 mm",
}
for i, k in enumerate("ABC"):
    units = formations(k)
    units["J"] = [units["P"].pop()]
    y = 143 + 130 * i
    box(24, y, 792, 123, "#EDF1EF" if i != 1 else "#E4EEF6")
    box(24, y, 36, 123, navy)
    label(42, y + 66, k, 16, gold, True, True)
    for j, n in enumerate(names):
        label(70, y + 15 + j * 16, names[n], 9.5, navy, True)
        row = "    ".join(f"({x:g}, {v:g})" for x, v in units[n])
        assert c.stringWidth(row, "Helvetica", 9.5) < 577
        label(235, y + 15 + j * 16, row, 9.5)
label(
    24,
    548,
    "Hound bases run left to right. Base sizes and profiles are linked below. All other bases are round.",
    10,
    navy,
    True,
)
footer(
    [
        (name, daemon + slug)
        for name, slug in zip(
            [
                "Hounds",
                "Plaguebearers",
                "Bilepiper",
                "Screamers",
                "Nurglings",
                "Be’lakor",
                "Lord of Change",
            ],
            [
                "Flesh-Hounds",
                "Plaguebearers",
                "Sloppity-Bilepiper",
                "Screamers",
                "Nurglings",
                "Be-lakor",
                "Lord-of-Change",
            ],
        )
    ]
)
header("08", "When to leave the board")
section(
    25,
    91,
    "Keep your turn-two landing zone",
    "Starting reserves cost 910 of 1,000 points. Your default is to keep Be’lakor in place and move him first on turn two. Get the GUO onto the near central objective. Check space for all seven mounted bases before committing Skarbrand. Bring remaining starting reserves in by round three.",
)
section(
    25,
    241,
    "Use Realm of Chaos after they commit",
    "End of THEIR turn, 1 CP. Pick up to two unengaged units in Shadow or one unengaged unit elsewhere. They must return in YOUR next Movement phase, even on turn one. If you go first, the end of THEIR turn one leads into your turn two. If you go second, the end of THEIR turn two leads into your turn two. Pick a landing spot before lifting.",
)
section(
    25,
    391,
    "Move the scoring unit first",
    'Once the expansion is sticky, the led Plaguebearers can flip a lightly held objective if the whole unit fits. At the start of EITHER player’s Fight phase, enemy units within 6" of Sloppity test Battle-shock, except Monsters and Vehicles. Hounds can leave for free at the end of THEIR turn if unengaged. Never lift after your last turn.',
)
section(
    443,
    91,
    "Measure to each protected unit",
    'At round start select Wreathed instead of Shadow Lord. Within 6" of Be’lakor, a friendly Daemon unit can only be targeted by a ranged attack from a model within 18" of that unit. Exactly 18" allows a shot. The arcs are measured from the base edges, independently. They do not block movement or charges.',
)
section(
    443,
    241,
    "Keep the Caladius outside the arc",
    'Use the nearest point of a FRAME tank, including its hull. Check again after any pivot. A 10" straight move plus 18" reaches 28". With an Advance and Unlimited Endurance it can reach up to 34" in a straight line. These are movement budgets, not predictions of a clear shot. Beyond 18", the Lord can still fire back within 24" with Everstave in Shadow.',
)
section(
    443,
    391,
    "How to read these maps",
    "The GDMissions grid is calibrated to 44 by 60 inches. Circles and routes use the scale on each page. Arrows track one base. Recheck all models, enemy positions and terrain at the table. The artwork and December terrain vectors differ slightly. Use the official layout measurements if there is a conflict.",
)
footer(
    [
        ("GDMissions", gdm),
        ("GW Event Companion", official),
        ("December vectors", rapid),
        ("Realm of Chaos", daemon),
        ("Bilepiper", daemon + "Sloppity-Bilepiper"),
        ("Caladius", cust + "Caladius-Annihilator-Grav-Tank"),
        ("Core", core),
    ]
)
header("09", "Screamers   /   When to risk the flank")
section(
    25,
    91,
    "An empty expansion is the best target",
    "Only the lead base needs to overlap the footprint to claim an empty expansion. That gives you 1 OC here. If you already have home and your natural, this can score 4 VP at the end of YOUR turn. If they have a model there, count actual OC before you commit. Check engagement range and enemy Overwatch.",
)
section(
    443,
    91,
    "If the Sisters get there first",
    'Four Witchseekers on the footprint have 4 OC. Three Screamers can contribute at most 3. Clear them with shooting or charge to remove models. Use Slashing Dive only after a Normal move over them. Taking to the skies cuts 14" to 12". On a blocked lane, keep the unit safe and threaten the next turn instead.',
)
label(25, 248, "Example moves if the lane is empty", 15, navy, True)
rows = [
    [
        "Map",
        "Starting centre",
        "Finishing centre",
        "Distance",
        "Move needed",
        "On objective",
    ]
]
for i, k in enumerate("ABC"):
    for j, (a, b) in enumerate([routes[i][1]] + trailing[k]):
        rows.append(
            [
                k,
                str(a),
                str(b),
                f'{dist(a, b):.2f}"',
                "Advance 3+ as a unit" if i == 0 else "Normal",
                "Yes" if j == 0 else "No",
            ]
        )
table(25, 264, [54, 140, 148, 98, 186, 166], rows)
para(
    25,
    518,
    'Distances are centre to centre. Use the same point on each base. The narrowest route is B, with about 0.10" wall clearance in the December vectors. If the wall or opposing bases close that gap, do not count on the move. Stage behind cover instead.',
    789,
    11,
)
footer(
    [
        ("Screamers", daemon + "Screamers"),
        ("Witchseekers", cust + "Witchseeker-Squad"),
        ("Core 03, 09, 14, 21", core),
        ("GDMissions", gdm),
        ("Scoring", mission),
    ]
)
c.save()
