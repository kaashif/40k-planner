import Link from 'next/link';
import References from './References';
import {moments,sources} from './search';
import './sources.css';

export const metadata={title:'Daemons · Video sources | 40k Field Notes',description:'Search 11th edition deployment, reserve and matchup advice from Art of War and Happy Krumping with timestamped evidence.'};

export default function Page(){
  return <main className="evidence">
    <nav><Link href="/film/">← Daemon film room</Link><Link href="/film/daemonic-incursion/">Daemonic Incursion games</Link><Link href="/matchups/daemons-votann/">Votann</Link><Link href="/matchups/daemons-custodes/">Custodes</Link><Link href="/library/">All tools</Link></nav>
    <header>
      <small>11TH EDITION　 /　 {sources.length} VIDEOS　 /　 {moments.length} MOMENTS</small>
      <h1>Deployment on film</h1>
      <p>Find the decision, watch it on YouTube, then check what carries over to your 2,000-point Daemonic Incursion list. Times refer to the linked cut. Some videos require channel membership.</p>
    </header>
    <References/>
    <footer>These are selected moments. Check the mission, terrain and current <a href="https://wahapedia.ru/wh40k11ed/the-rules/core-rules/">core rules</a> before adopting a play. <a href="https://github.com/kaashif/40k-planner/blob/main/app/film/sources/library.json">Read the source notes on GitHub ↗</a></footer>
  </main>;
}
