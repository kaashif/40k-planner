import { NameTag } from "./NameTag";
import { at, units } from "./board";

const cases = [
  ["Split the Forgefiends", "David Hall vs Mason Mutz", "13 Dec · Orks", "ftX7n8BCiKo", 27960,
    "World Eaters are at the bottom. The two gun positions are far apart. The broadcast logo partly covers the left gun.",
    "Expect one Forgefiend near his expansion and the other near his home objective. Check both sight lines before showing the Plaguebearers. Hall had two Rhinos and no Angron.", ["F1","F2","P"]],
  ["Keep Angron near the Rhino", "Matthew Brewer vs Keven Rand", "12 Dec · Aeldari", "SBp83F2NcWk", 17760,
    "At lower left, the red Rhino sits in front of Angron between two ruins. Three models occupy the inner edge.",
    "Look for Khârn’s Rhino and Angron on either side of the central angle. Measure from the hull for Khârn and from Angron’s base for the second wave.", ["R","A","T"]],
  ["Send Eightbound down one flank", "Sam Anderson vs Erik Rostamo", "6 Dec · Blood Angels", "pa7KeMZXC4Y", 2252,
    "Three models are forward on the right of the stepped deployment. The winged model is farther back near the middle.",
    "Expect the Eightbound on the right to threaten your expansion. Nurglings can shorten that Scout move if the position is legal. The image alone cannot identify every model.", ["E2","N","P"]],
  ["Keep Angron behind the infantry", "Chantal Carver vs Colyn Dillard", "5 Dec · Tyranids", "RS0mpM2TIwI", 5102,
    "Infantry are closer to the fight while Angron is still behind the wall at the right. This is an early turn, after deployment.",
    "Expect the Slaughterbound with the Berzerker Glaive and his Exalted Eightbound to wait near the middle. Preserve the Bloodthirster’s path around your screen until the heavier unit commits.", ["X1","A","T"]],
  ["Watch the other flank", "Nicholas Redford vs Corey Lohnes", "21 Nov · Emperor’s Children", "ajx68uTPbmw", 1762,
    "World Eaters are on the lower side. One unit uses the small left ruin while the other wing sits deeper.",
    "Expect Eightbound and a solo Slaughterbound guarding his expansion on your left. Watch for the other solo Slaughterbound on your right. Those character positions are estimates.", ["E1","L1","L2"]],
  ["Guard the home pocket", "George Tong vs Mark Pepper", "12 Dec · Deathwatch", "sr5ZvrmqKMw", 14220,
    "The right side shows several layers of cover. A large base leads, the winged model is deeper and the vehicle is high on the board.",
    "I would leave Jakhals on the home objective and keep the unled Exalted Eightbound free to reinforce a flank. Check whether those Exalted Eightbound start in reserve. Measure from the Goremongers separately.", ["D","X2","M"]]
] as const;

export default function Evidence({study, terrain}:{study:string;terrain:string}) {
  return <section id="prediction">
    <small>BERZERKER WARBAND + VESSELS OF WRATH · 2026</small>
    <h2>Six reads from the same detachments</h2>
    <p>Each screenshot keeps the broadcast orientation. The diagrams show the prediction on your Layout C, with you at the bottom. Blue is World Eaters. Gold is Daemons. Select a screenshot to enlarge it.</p>
    <div className="weClips">{cases.map(([title,game,event,video,t,seen,apply,ids])=>{
      const time=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map((v,i)=>i?String(v).padStart(2,"0"):v).join(":");
      const image=study+"frames/"+video+"-"+t+".webp";
      return <article key={video}>
        <small>{event}</small><h2>{title}</h2>
        <a href={"https://www.youtube.com/watch?v="+video+"&t="+t+"s"} target="_blank" rel="noreferrer">{game} · {time} ↗</a>
        <ul><li><b>On film.</b> {seen}</li><li><b>On your board.</b> {apply}</li></ul>
        <div className="wePair">
          <a href={image} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={game+" at "+time+". "+seen} loading="lazy" width="960" height="540"/>
          </a>
          <svg viewBox="0 0 60 44" role="img" aria-label={title+" on Layout C"}>
            <g transform="translate(0 44) rotate(-90)">
              <image href={terrain} x={-267*44/1118} y={-763*60/1521} width={1653*44/1118} height={2833*60/1521} preserveAspectRatio="none"/>
            </g>
            {units.filter(u=>ids.some(id=>id===u.id)).map(u=>{
              const [x,y]=at(u,5)[0];
              return <g key={u.id}><g transform={"translate("+x+" "+y+")"}>
                <circle r="1.45" fill={u.enemy?"#185476":"#80430c"} stroke="#fff" strokeWidth=".45"/>
                </g><NameTag unit={u} step={5} mini/></g>
            })}
          </svg>
        </div>
      </article>
    })}</div>
  </section>
}
