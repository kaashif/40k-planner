---
name: 40k-deployment
description: Plan, generate, check or review Warhammer 40,000 11th edition deployments in 40k-planner. Use with an opponent list, mission, map or edited planner export, including Daemonic Incursion, Scout blocking, charge odds, reserve screening, first moves and live feedback.
---

# 40K deployment

Work from the 40k-planner repository root. If needed, locate it at ~/src/40k-planner. Read AGENTS.md, the Daemonic Incursion preferences in README.md, the actual friendly roster and docs/deployment-generation.md for formats and limits.

## Read the matchup before placing a model

1. Extract the exact opposing roster from the supplied export, notes or screenshot. Account for every unit, model, weapon option, leader, enhancement, passenger and reserve. Record edition, rules date, mission pair, scoring times, zone, layout revision and side. Flag guesses and conflicts.
2. Look up current core rules, mission restrictions, errata, faction rules, **each selected detachment**, every stratagem and enhancement, every datasheet including leaders, transports and allied units. Use official updates first and save direct links. Check positive and negative permissions. A roster tag, old VOD or faction reputation alone is insufficient. Recheck when the list or rules change.
3. Trace each unit’s actual options. Check Scout and Infiltrators after attachments, redeploys, free moves, disembarkation, Deep Strike, pickups, reactive moves, Fall Back, flying, terrain, shooting after advancing, advance and charge, modifiers, fixed rolls, bonus dice, aura range, pile-in and consolidation. Separate Assault from charge eligibility. Record triggers, keywords, CP, timing, reuse limits, incompatible packages, readiness and exceptions. Include charge and Advance rerolls, including Command Re-roll. Test conditional branches separately, especially two threats competing for the same resource.
4. Save the audit and per-unit facts in the format in docs/deployment-generation.md. Run `node scripts/opponent-checks.mjs LIST`. If information is missing, produce a conditional study, identify the assumption that changes the play and keep it provisional. Never silently treat an unverified ability as absent.

## Produce and test the deployment

- Work backwards from scoring. Name each unit’s job, follow-up, fallback and cost of losing it. Compare reserves before rolling for turn order. Generate from a fresh brief without inherited placements, then refine using measurements. Keep accepted edits scoped to that list and terrain.
- Use Nurglings to deny the Scout route that matters, including against melee. Contest early only when an opposing infiltrator can seize the necessary space. Otherwise wait until the last drop for the actual Scout position. Test both flanks, diagonals, redeploys and a charge through the screen. Use them for other denial when there is no Scout threat.
- Against fast melee, measure from enemy base edges after all legal moves. Keep valuable units out of likely first-turn charges. Show required dice and odds for longer charges too. Use 50% as an adjustable warning threshold. Apply the charge reroll at each Advance result before averaging. For deliberate GUO bait, name and test the countercharger, contact point, trade and abort condition. Recheck after fighting. Account for the opponent declining the bait.
- Against shooting, compare the GUO deployed and reserved against actual weapons and moved firing lanes. Test wings, hulls, indirect fire, close-range exceptions and Be’lakor’s protection before and after movement. Check the chosen ability and timing. Keep the monsters ready to exit. Give Flamers a protected target or screen.
- Default to an L in the home corner for the home Flesh Hounds. Run one arm along the rear and the other up the flank, keeping objective contact and coherency. Shelter the second pack toward the middle. Check both arms for exposure and test rear and flank denial before and after movement, casualties and pickups. If the L opens a pocket, adjust nearby support and recheck. Show the measured reason for any exception.
- Generate with `node scripts/draft.mjs BRIEF LETTER OUTPUT`. Review the offline board, walks, screen, firing lanes, both turn orders, round two, reserve fit and recovery when screened. Run `node scripts/check-deployment.mjs BRIEF OUTPUT/planner.json --strict` on the final file and after edits. Review all warnings. Resolve errors and distinguish missing rule confirmation from geometry failures. Use separate calculations for unsupported mechanics. A passing program cannot certify tabletop legality.

## Review in chat

Show one annotated screenshot at a time in the app. Mark illustrative enemies, moves and measurements on the actual layout. Walk through one decision, the opponent’s strongest reply, the fallback, dice and CP. Allow live questions and feedback. Apply accepted changes to the brief or reusable principles, regenerate and retest. If disagreeing, show same-board screenshot evidence or a relevant timestamp from `node scripts/40k-sources.mjs MATCHUP --json`. Explain the observed play, rule, measurements, trade and conditions under which the other choice works. Leave inconclusive points open. Preserve reviewed site openings and user saves.
