import { useState } from "react";
const nova = [
  ["Round 8 · Orks", "4:34:00", "82hKRJvN-Jw", 16440],
  ["Round 9 · Custodes", "8:10:00", "82hKRJvN-Jw", 29400],
  ["Round 5 · Custodes", "4:25:00", "HPpn5PJCZO0", 15900],
] as const;
const films = [
  [
    "Jimmy Fields vs Necrons",
    "3:33:00",
    "xGygh6b3q1Y",
    12780,
    "87a8462a37cca1a38e",
    "Watch the two Scout units and three Slaughterbound. Angron and Khârn are here, but no Forgefiends. The Exalted leader has Battle-lust, so do not copy his charge odds.",
  ],
  [
    "Ross Brighoff vs Grey Knights",
    "8:25:24",
    "rgfR6CTkhx4",
    30324,
    "aff3d2e1dd502fef8a",
    "Look for where Angron starts relative to both Hades Forgefiends. Two big Berzerker units replace the Eightbound pressure.",
  ],
  [
    "Tyler Petrie vs Blood Angels",
    "0:00:00",
    "qCONagK5uWI",
    0,
    "b798e9142b4eed6ff4",
    "Compare the Glaive leader with Exalted, Angron and the Rhino lanes. Only one Forgefiend.",
  ],
  [
    "David Hall vs Orks",
    "7:25:00",
    "ftX7n8BCiKo",
    26700,
    "d22bc7a89602c1415c",
    "Compare dual Forgefiend sightlines and two regular Eightbound units. No Angron. Check attached leaders before assuming Scouts.",
  ],
] as const;
export default function Film() {
  const [clip, play] = useState(-1);
  return (
    <section id="broadcasts">
      <article>
        <small>FILM STUDY　 /　 NOVA OPEN 2026</small>
        <h2>Closest roster · Brian Daugherty</h2>
        <p>
          <a href="https://listhammer.info/list/04ed1dd35d0e435b8f">
            All ten World Eaters datasheets ↗
          </a>{" "}
          including Angron, two Hades Forgefiends and four three-model
          Eightbound squads split evenly between regular and Exalted. He takes
          Invocatus and extra Berzerkers in place of the solo Slaughterbound,
          Battle-lust on the leader and only Berzerker Warband. These are
          indexed starts for Purge into Take and Hold. See the film study for
          overhead views and early movement. NOVA predates the September buffs.
        </p>
        <div className="weTools">
          {nova.map(([title, time], i) => (
            <button
              key={title}
              aria-pressed={clip === i}
              onClick={() => play(i === clip ? -1 : i)}
            >
              {title}　▶ {time}
            </button>
          ))}
        </div>
        {clip >= 0 && (
          <iframe
            style={{ width: "100%", aspectRatio: "16/9" }}
            title={nova[clip][0]}
            src={`https://www.youtube-nocookie.com/embed/${nova[clip][2]}?start=${nova[clip][3]}`}
            allowFullScreen
          />
        )}
        <p>
          Open on YouTube　
          {nova.map(([title, , video, t]) => (
            <a
              key={title}
              href={`https://www.youtube.com/watch?v=${video}&t=${t}s`}
            >
              {title} ↗　
            </a>
          ))}
        </p>
      </article>
      <h3>Same detachments · Purge the Foe into Take and Hold</h3>
      <p>
        These{" "}
        <a href="https://40kvodindex.com/factions/world-eaters">
          40K VOD Index
        </a>{" "}
        games match the dispositions and both detachments. Links jump to the
        indexed game start. See the film study for timestamped board views.
        The map above is a proposed deployment.
      </p>
      <div className="weClips">
        {films.map(([title, time, video, t, list, note]) => (
          <article key={video}>
            <small>
              {time}　 /　{" "}
              <a href={"https://listhammer.info/list/" + list}>
                World Eaters list ↗
              </a>
            </small>
            <h2>
              <a href={`https://www.youtube.com/watch?v=${video}&t=${t}s`}>
                {title} ↗
              </a>
            </h2>
            <p>{note}</p>
          </article>
        ))}
      </div>
      <p>
        <a href="https://www.youtube.com/watch?v=nze_Eqm8pE8&t=2700s">
          Tomes vs Stewart · World Eaters vs Chaos Daemons · 45:00 ↗
        </a>
        　Earlier edition. Use only for comparison.
      </p>
    </section>
  );
}
