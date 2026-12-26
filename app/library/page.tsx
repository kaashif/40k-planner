import Link from 'next/link';
import VodReview from '../vod/VodReview';
import '../vod/vod.css';
const tools=[
 ["/matchups/daemons-custodes/","Daemonic Incursion vs Custodes · Purge the Foe","Face Trajann and eight Allarus on A, B and C. Check GUO routes, charge screens and both turn orders with the 2,000-point army."],
 ["/matchups/daemons-votann/","Daemonic Incursion vs Votann · Priority Assets","Plan for Yaegir screens on all three layouts. Compare first and second turn, then move the 2,000-point army on the board."],
 ["/matchups/daemons-world-eaters/","Monster Mash vs World Eaters · Sweeping Engagement","Take and Hold vs Purge the Foe. Compare the predicted deployment with 41 game reviews, charge odds and the Bloodthirster sheet."],
 ["/film/daemonic-incursion/","Daemonic Incursion · All games","Watch the full games, compare screenshots by timestamp and search game transcripts with the local companion."],
 ["/film/sources/","Deployment on film · Art of War & Happy Krumping","Search 11th edition games and tactics by opponent, mission or unit. Watch each decision and see how it applies to Daemonic Incursion."],
 ["/film/","Chaos Daemons · Take and Hold film room","Match replays with labelled screenshots, tactical maps, unit tracking and event logs."],
 ["/matchups/custodes-purge/","Earlier Monster Mash vs Custodes · Hammer and Anvil","Take and Hold against Purge the Foe. Measure Layout A, compare profiles and plan the turn-two drops."],
 ['/armies/daemonic-incursion/','Daemonic Incursion: lists and winning games','Exact recent tournament rosters, confirmed winning VODs, Monster Mash comparisons and rules reminders.'],
 ['/matchups/custodes/','Earlier Daemonic Incursion vs Custodes · Take and Hold mirror','Skullmaster roster, reserve timing, matchup rules and 11th-edition profiles for both armies.'],
 ['/matchups/drukhari/','Thousand Sons vs Seb’s Drukhari','PA vs Recon objectives, every unit and weapon, transport threats, detachments and tactics.'],
 ['/matchups/adeptus-mechanicus/','Thousand Sons vs Kastelans','Longways deployment diagrams, screens, AdMech rules, reserve denial and Robot threat ranges.'],
 ['/planner/','Deployment planner','Daemonic Incursion, Thousand Sons and Necrons. Move bases, check visibility including wings, and save plans.'],
 ['/threat-ranges/','Threat range calculator','Compare movement, Scout, Advance and charge scenarios, with charge odds.'],
 ['/plans/','Saved deployment plans','Reopen named plans and browse saved boards by army and terrain layout.'],
 ['/missions/','Missions and terrain','Choose a force-disposition matchup and inspect its three terrain layouts.'],
 ['/vod/','VOD game studies','Game-by-game lists, reserve timelines, screenshots and matched terrain diagrams.'],
 ['/matchups/world-eaters/','World Eaters threat examples','Angron and Eightbound reach, distance examples and all three PA vs Purge maps.'],
 ['/matchups/world-eaters/reserve-plan/','Your Thousand Sons reserve plan','Deploy Magnus’s group, stage the screens and plan Scarab/Prince arrivals.'],
 ['/tactics/screening/','Screening tactics','Coherent formations, Angron landing spaces and contact after a screen dies.'],
 ['/reviews/','Battle reviews','Earlier Necron game reviews and linked deployment positions.'],
];
export default function Home(){return <main className="vod-site tools-home"><header><p className="home-eyebrow">Warhammer 40,000 · planning and review</p><h1>40k planner</h1><p>Prepare a deployment, check a threat, or learn from a game.</p></header><nav className="tool-directory" aria-label="All tools">{tools.map(([href,title,description])=><Link href={href} key={href}><h2>{title} <span>↗</span></h2><p>{description}</p></Link>)}</nav><VodReview embedded/></main>}
