# Building a deployment from scratch

Begin with the [current roster](../armies/daemons-2000.json) and [Kaashif’s priorities](../README.md#daemonic-incursion-deployment-preferences). Read the supplied opposing list before choosing reserves. The [Custodes](../plans/briefs/custodes.json) and [heavy-fire Votann](../plans/briefs/votann.json) briefs capture two different decisions. Neither contains starting coordinates. The generator uses the planner’s roster, wing profiles, coherency checks and import validator. It never reads a previous deployment.

## Produce an opening

Run from the repository root with Node 24 and uv. Choose a fresh output directory for each revision.

```sh
node scripts/draft.mjs plans/briefs/custodes.json C .cache/draft/custodes/C
node scripts/draft.mjs plans/briefs/votann.json B .cache/draft/votann/B
```

Open `index.html` offline. Select a unit for its job, measurements and individual centres. Toggle walks and switch turn order. Download the embedded `planner.json` and import on the corresponding Daemons layout for edits. `deployment.json` holds the enriched brief, source hash, offsets, sight risks and base positions. `plan.md` and `deployment.svg` travel together. The existing reviewed openings and browser saves are independent.

## Make the tactical decisions

1. Record the roster version, points, detachment, dispositions, both primaries, scoring times, layout and side. Check the actual terrain revision. The player's zone is blue. Store portrait centres in inches from top left on 44 × 60. The source vectors use the opposite coordinate order. December Purge A and C are reversed in the older map pack. See [the editor mapping](../app/planner/openings.ts).
2. Identify what can reach each scoring lane before your next move. Include Scout, Infiltrators, shooting after movement, advance and charge, redeploys, arrivals and unusual movement through screens. Label proxies and unknown wargear. Look up relevant decisions with `node scripts/40k-sources.mjs Custodes --json`. Save the linked time, observed play and what transfers. Check rule timing and points independently before giving definitive advice.
3. Work backwards from the next scoring check. Assign home, expansion, near centre, a denial lane and a second wave. Name the cheapest unit you can lose and the next unit that takes its place. Decide whether giving up a position gives the opponent both a kill and an objective. Test what changes if a charge fails.
4. Choose reserves before turn order. Against melee, try walking the Great Unclean One and screening ahead of the monsters. Against heavy fire, compare reserving it and hiding both winged threats. Preserve a sheltered Ingress pocket, a route out and space for seven mounted bases. If screened, name a flank, clearance target and fallback turn. Recheck CP, reserve limits, Shadow source and arrival deadlines.
5. Write both first-turn branches, round two, a screened alternative and closing priorities. Explain when to hold back. Save corrections as a reasoned layout adjustment or a general preference only when it applies across layouts. Record postgame feedback with the layout, opposing list, turn order, failed assumption and replacement decision.

## Encode and review

Copy a brief, change the opponent, evidence, mission and jobs, and remove inherited exceptions. Use the vector pairing ID for `matchup` and the matching editor slug for `layoutPrefix`. The generator supports uniform bases within each attached group. Each unattached roster label appears once. Its leaders follow automatically. Group order determines placement priority.

- Choose `home`, `expansion`, `central` or `farExpansion` as the goal. Near means nearest centroid to the deployment zone. Verify that this is the scoring lane you intend.
- Use `reserve` for Deep Strike, `infiltrate` for an enemy-zone clearance in inches, `standoff` for preferred depth, and `link` for a maximum edge gap to an earlier group. A layout adjustment can clear a link with null. Record the protection sacrificed.
- Set `walk` for a group that needs objective contact. The search tests straight translations at quarter-inch intervals in 48 directions. All physical features block these tests. A missed route warrants checking low barricades, alternative formations, moving another unit first or staging short. Each walk is independent. Test the combined sequence before committing.
- Inspect the full board and zoom in on wings, ovals, charge bridges, reserve holes and exits. The search samples enemy gun origins on a five-inch grid inside and up to ten inches beyond the zone. It tests the winged models against obscuring polygons. A red line is a reason to revise the plan. Zero sampled lines cannot establish safety against every shooter. Check the actual enemy bases, legal moves, terrain height and lines to other units in the editor.
- Run `uv run --with playwright playwright install chromium` if needed, then `uv run scripts/check-drafts.py` and `node --test app/planner/*.test.ts cli/*.test.mjs`. The draft check rebuilds six openings under `.cache/draft/`, tests desktop and phone interactions and compares downloads. Inspect the review screenshots. Set `DRAFT_BROWSER` for an existing Chromium executable.

The December [Rapid Ingress source](https://rapidingress.com/terrain-data-11e.js) is pinned to the same hash as the Custodes PDF generator. The saved maps include zones, physical features, obscuring footprints and objectives. To extract another pairing use `uv run scripts/save-draft-maps.py PA-TH` with the appropriate vector ID and optionally a local source file as the second argument. Review changed hashes, editor map alignment, mission text and zone orientation before updating. The brief supplies tactical advice. The search optimises positions against those priorities and cannot infer a new opponent’s rules or strategy.
