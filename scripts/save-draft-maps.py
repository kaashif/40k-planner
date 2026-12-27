"""Extract a pairing from the December vectors pinned by custodes-priority.py."""

import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.request import urlopen

url = "https://rapidingress.com/terrain-data-11e.js"
digest = "33bce3ee3f1ae3b6ceac41b8baa519efcad8aff6d0b736715f27535b6f43ace2"
pair = sys.argv[1]
data = (
    Path(sys.argv[2]).read_bytes()
    if len(sys.argv) > 2
    else urlopen(url, timeout=45).read()
)
if hashlib.sha256(data).hexdigest() != digest:
    raise ValueError("Review map revision before changing pinned hash")
vectors = json.loads(
    re.search(rb"const ELEVEN_E_LAYOUTS = (\[.*?\]);", data, re.DOTALL)[1]
)
layouts = []
for v in vectors:
    if v["id"].rsplit("-", 1)[0] != pair:
        continue
    layout = {k: v[k] for k in ("id", "missions", "deploymentZones")}
    layout["terrain"] = [
        {k: t[k] for k in ("points", "feature", "objective", "obscuring") if k in t}
        for t in v["terrain"]
        if t.get("feature")
        or t.get("objective")
        or (t.get("base") and t.get("obscuring"))
    ]
    layouts.append(layout)
if len(layouts) != 3:
    raise ValueError("Expected a vector pairing ID such as PF-TH")
out = Path(__file__).resolve().parents[1] / "plans/maps"
out.mkdir(exist_ok=True)
(out / f"{pair}.json").write_text(
    json.dumps(
        {
            "source": url,
            "sha256": digest,
            "revision": "December 2026",
            "layouts": layouts,
        },
        separators=(",", ":"),
    )
    + "\n"
)
