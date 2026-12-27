# Deployment questions

For 11th edition advice, start with the [Daemonic Incursion preferences](README.md#daemonic-incursion-deployment-preferences) and the [current roster](armies/daemons-2000.json). The [video notes](docs/40k-sources.md) cover Art of War and Happy Krumping.

To answer “why”, look up a unit, opponent or mission with `node scripts/40k-sources.mjs Votann "rapid ingress" --json` from the repository root. Cite the channel, video and linked timestamp. Explain what is visible or discussed, the conditions for applying it, and what changes with this army. Treat placements and preferred reserves as recommendations. Check current rules separately for legality and timing. Earlier film-room studies remain available for comparison.

## Generating a deployment from scratch

Use the [40K deployment skill](.agents/skills/40k-deployment/SKILL.md). Check the full opposing rules package and every unit for granted movement, advance and charge, modifiers and rerolls. Include the charge reroll in the probability at each Advance result. Read [the generation and review guide](docs/deployment-generation.md). Save the matchup decisions, evidence and exceptions in a reusable brief under `plans/briefs/`. Generate from the roster and matching map revision, then inspect the board, first moves, both turn orders and reserve fallback. Keep the editor import and the explanation together. Preserve reviewed openings and user saves unless asked to replace them.

## Reviewing Kaashif’s feedback

Compare the reviewed position with the proposed change on the same layout and turn order. Test both against the same enemy response. Explain what changes for scoring, exposure, movement and the next trade. Apply improvements to the relevant brief or generator, regenerate and recheck affected layouts, and save the reason with the change.

If you disagree, show a relevant timestamped VOD or a screenshot that demonstrates the disputed point. For a geometry question, mark the bases, route and measurements on the actual board. Explain what the evidence establishes, differences from this matchup, the tradeoff and when the alternative would be better. If the evidence is inconclusive, say so and keep the decision open. Distinguish personal preferences from factual claims.
