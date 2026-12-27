# /// script
# dependencies = ["playwright"]
# ///
"""Exercise fresh deployments, including the standalone planner downloads."""

import json
import os
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(".cache/draft").resolve()


def check(browser, opponent, letter):
    folder = OUT / opponent / letter
    subprocess.run(
        [
            "node",
            "scripts/draft.mjs",
            f"plans/briefs/{opponent}.json",
            letter,
            str(folder),
        ],
        check=True,
    )
    draft = json.loads((folder / "deployment.json").read_text())
    plan = json.loads((folder / "planner.json").read_text())
    assert draft["reservePoints"] == (625 if opponent == "custodes" else 910)
    assert len(plan["markers"]) + len(plan["deepStrikeMarkers"]) == 37
    units = {g["id"]: g for g in draft["groups"]}
    assert units["N"]["gapToEnemyZone"] > 8
    assert units["H"]["gapToGoal"] == 0
    assert all(units[k]["testedOrigins"] > 20 for k in ("B", "T"))
    assert not any(g.get("exposedFrom") for g in draft["groups"])
    for width, height in ((390, 844), (1280, 860)):
        page = browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("pageerror", lambda e, errors=errors: errors.append(str(e)))
        page.goto((folder / "index.html").as_uri())
        assert not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator("#key button").first.click()
        assert "Move" in page.locator("#metrics").inner_text()
        page.locator("#reset").click()
        if any(g.get("translation") for g in units.values()):
            page.locator("#moves").click()
            assert page.locator(".walk").first.is_visible()
        else:
            assert page.locator("#moves").is_hidden()
        page.get_by_text("Going second", exact=True).click()
        assert page.locator("#choice").inner_text() == draft["branches"]["Going second"]
        with page.expect_download() as dl:
            page.locator("#download").click()
        assert json.loads(dl.value.path().read_text()) == plan
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=folder / f"review-{width}.png", full_page=True)
        assert not errors, errors
        page.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("DRAFT_BROWSER"))
    for opponent in ("custodes", "votann"):
        for letter in "ABC":
            check(browser, opponent, letter)
    browser.close()
