# Finding a source for a deployment decision

The [video index](../app/film/sources/library.json) contains 11th edition observations from Art of War 40k and Happy Krumping. The [searchable page](https://kaashif.github.io/40k-planner/film/sources/) reads that same file. The [previous game studies](../app/film/data/) have their own rosters and missions. The Imperial Knights game appears in both collections and counts once.

## Look up an answer

Run these from the repository root with Node 24. Without a query, the command lists the whole collection.

```sh
node scripts/40k-sources.mjs Votann "rapid ingress" --json
node scripts/40k-sources.mjs Custodes Calistus --tactics
node scripts/40k-sources.mjs "T’au" GUO --games
node scripts/40k-sources.mjs "Priority Assets"
```

Search uses all the supplied words. Try a single matchup, unit or tactic if a narrow question has no matches. Each result includes a source link, offset in seconds, publication date, access requirements, context, evidence type and two distinct fields.

- `observation` records a play, statement, demonstration or slide at the linked time. Check the actual wording when quoting a speaker. Automatic captions and speech recognition can misidentify units.
- `application` is a suggestion for the [current 2,000-point list](../armies/daemons-2000.json). Give the opponent’s best reply and the condition that would change the recommendation. Flag any change of edition pack, detachment, mission or roster.

Use the [core rules](https://wahapedia.ru/wh40k11ed/the-rules/core-rules/), relevant faction pack and current mission card for rules questions. The dates on these games matter. Terrain letters have moved between packs. Check the actual footprints and deployment zones.

## Examples of how to use the evidence

**Why block one Scout lane against Votann?** [Siegler shows the infiltrators, Carriers and disembarkation plan at 6:28](https://www.youtube.com/watch?v=e-1qM2K3Bkg&t=388s). [At 15:06 he describes how the Yaegirs can also deny a landing](https://www.youtube.com/watch?v=e-1qM2K3Bkg&t=906s). Start with the route into the natural, then check the space for Skarbrand after enemy movement. If the enemy can screen out the only pocket, plan a second route. Their Daemons use a different detachment and play Purge. [Happy Krumping at 16:50](https://www.youtube.com/watch?v=aEP6YRN77Vo&t=1010s) supplies the separate Priority Assets reason to contest the middle.

**Why spread the Custodes response?** [Art of War shows a Telemon inviting a charge at 19:36](https://www.youtube.com/watch?v=7xpsXo9Je58&t=1176s) and [suggests attacking the Sisters and spreading the defence at 20:53](https://www.youtube.com/watch?v=7xpsXo9Je58&t=1253s). Use the GUO to threaten two points. Leave home screened against the Allarus pair. This is a demonstration with more walkers than this opponent brings. [Happy Krumping at 4:12](https://www.youtube.com/watch?v=uXHvq5RbKJg&t=252s) explains a movement exception. Check [Calistus](https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/) and whether bases can finish behind the screen.

**Should the GUO always start off against T’au?** The preferred opening against heavy guns is to reserve it. [Nanavati at 6:20](https://www.youtube.com/watch?v=sfR1nvb9VH8&t=380s) shows an exception with a protected Plague Legion formation and a real blocking wall. Test for both conditions and the route out. [The August Kroot discussion at 2:43:51](https://www.youtube.com/watch?v=5kCySHP8VJo&t=9831s) illustrates why the faction name alone is insufficient.

## Coverage

The December 2026 review sampled specific moments and commentary. It includes seven competitive Daemons games, a holiday special separated from competitive evidence and five tactics videos. No direct 11th edition Daemons versus Custodes game was available from the two channels in this review. The June Drukhari game and several other lessons required a different membership tier. The October Drukhari game is included. The collection is selective and gives no win-rate estimate.

New entries use one canonical video ID per game. Record timestamps for the exact cut watched. Describe the visible or spoken evidence and its limits in original words. Keep source footage, signed URLs, transcripts, account details and browser state out of the repository. Run `node --test app/film/sources/search.test.ts` and check the public timestamp links after updating the index.
