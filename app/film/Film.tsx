"use client";
import { UnitLabels } from "../UnitLabels";
import { Mission } from "./Missions";
import { useEffect, useState } from "react";
import { games } from "./games";
const prefix = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const offline = prefix === ".";
const link = (k = "") =>
  offline
    ? "Watch.html" + (k ? "?game=" + k : "")
    : prefix + "/film/" + (k ? k + "/" : "");
const photo = (k: string, t: number) =>
  prefix + "/film/" + k + "/" + t + ".jpg";
const video = (id: string, t: number) =>
  "https://www.youtube.com/watch?v=" + id + "&t=" + t + "s";
const fmt = (s: number) =>
  [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function Top() {
  return (
    <header>
      <a href={link()}>◈ &nbsp; DAEMON FILM ROOM</a>
      {!offline && <a href={prefix + "/film/daemonic-incursion/"}>Daemonic Incursion ↗</a>}
      {!offline && <a href={prefix + "/film/sources/"}>Video sources ↗</a>}
      <a href={offline ? link("plan") : prefix + "/matchups/daemons-custodes/"}>
        Custodes planner ↗
      </a>
    </header>
  );
}
function Bottom() {
  return (
    <footer>
      Broadcasts show the rules and scores used on the day. Compare the{" "}
      <a href="https://wahapedia.ru/wh40k11ed/the-rules/core-rules/">
        11th edition core rules
      </a>
      ,{" "}
      <a href="https://wahapedia.ru/wh40k11ed/the-rules/warhammer-event-companion/">
        mission pairings
      </a>{" "}
      and{" "}
      <a href="https://wahapedia.ru/wh40k11ed/factions/chaos-daemons/">
        Daemons rules
      </a>{" "}
      before copying a play. Tournament records from{" "}
      <a href="https://40kvodindex.com/factions/chaos-daemons">40K VOD Index</a>
      .
    </footer>
  );
}
export function Library() {
  const [filter, set] = useState("Take and Hold");
  const [query, search] = useState("");
  const term = query.trim().toLowerCase();
  const entries = Object.entries(games)
    .filter(
      ([k, g]) =>
        filter === "All" ||
        (filter === "Custodes"
          ? g.opponent.includes("Custodes")
          : filter === "Daemonic Incursion"
            ? ["parker", "healy", "austin", "war", "byron"].includes(k)
            : k !== "byron"),
    )
    .filter(([, g]) =>
      [
        g.title,
        g.opponent,
        g.event,
        g.mission,
        g.intro,
        g.lesson,
        ...Object.values(g.units).map((u) => u[0]),
        ...g.frames.map((r) => [r.title, r.read, r.status].join(" ")),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  return (
    <main className="fr">
      <Top />
      <div className="fr-head">
        <small>11TH EDITION &nbsp; / &nbsp; CHAOS DAEMONS</small>
        <h1>Take and Hold on film</h1>
        <p>
          Follow the first screen, the reserve drops and the last objective
          swing. Select a game to compare the broadcast with a labelled map and
          a turn-by-turn account of key decisions.
        </p>
      </div>
      <nav>
        {["Take and Hold", "Custodes", "Daemonic Incursion", "All"].map((v) => (
          v === "Daemonic Incursion" && !offline ?
          <a key={v} href={prefix + "/film/daemonic-incursion/"}>{v} ↗</a> :
          <button key={v} aria-pressed={filter === v} onClick={() => set(v)}>
            {v}
          </button>
        ))}
        <input
          type="search"
          aria-label="Search games or events"
          placeholder="Find a unit, player or event"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <small>{entries.length} games</small>
      </nav>
      {!entries.length && (
        <p>
          No matches in this selection.{" "}
          <button
            onClick={() => {
              search("");
              set("All");
            }}
          >
            Show all games
          </button>
        </p>
      )}
      {!offline && <p><a href={prefix + '/film/sources/'}>Search Art of War and Happy Krumping →</a> · Daemons games, matchup lessons and deployment decisions by timestamp.</p>}
      <div className="fr-cards">
        {entries.map(([k, g]) => (
          <a key={k} href={link(k)}>
            <div className="fr-cover">
              {k === "war" && !offline ? (
                <div className="fr-teaser">
                  ART OF WAR
                  <br />
                  Michael Mann
                  <br />
                  vs Imperial Knights
                </div>
              ) : (
                <div
                  style={{
                    backgroundImage: "url(" + photo(k, g.frames[0].time) + ")",
                  }}
                />
              )}
              <b>{g.frames.length} moments</b>
            </div>
            <div className="fr-cardtext">
              <small>
                <Result win={g.outcome === "Win"} /> {g.date} · {g.result}
              </small>
              <h2>{g.title}</h2>
              <b>{g.mission}</b>
              <p>{g.intro}</p>
              <strong>Review {g.opponent} game →</strong>
            </div>
          </a>
        ))}
      </div>
      {filter === "Take and Hold" && (
        <p>
          For a Disruption comparison,{" "}
          <a href={link("byron")}>watch Byron Sidhu against Imperial Fists →</a>
        </p>
      )}
      <Bottom />
    </main>
  );
}
function Result({ win }: { win: boolean }) {
  return (
    <span className={win ? "fr-win" : "fr-loss"}>
      Daemons {win ? "win" : "loss"}
    </span>
  );
}
export function Snapshot({
  slug: k,
  index: idx,
  mode,
  zoom = false,
  unit = "",
  select = () => {},
  compact = false,
}: {
  slug: string;
  index: number;
  mode: string;
  zoom?: boolean;
  unit?: string;
  select?: (key: string) => void;
  compact?: boolean;
}) {
  const g = games[k];
  const f = g.frames[idx],
    board = f.board ?? g.board ?? [0, 0, 100, 100],
    map = mode === "Map",
    raw = mode === "Photo";
  const [left, top, w, h] = board;
  return (
    <div className="fr-pan">
      <div
        className="fr-frame"
        style={{
          width: zoom ? "200%" : "100%",
          minWidth: compact
            ? undefined
            : zoom
              ? "1100px"
              : raw
                ? undefined
                : "690px",
          backgroundImage: map ? "none" : "url(" + photo(k, f.time) + ")",
        }}
      >
        {map && (
          <div
            className="fr-pitch"
            style={{
              left: left + "%",
              top: top + "%",
              width: w + "%",
              height: h + "%",
            }}
          />
        )}
        {!raw && (
          <>
            <svg viewBox="0 0 1600 900">
              {map &&
                (f.terrain ?? g.terrain ?? []).map(([x, y, w, h, r], i) => (
                  <rect
                    key={i}
                    fill="#314757"
                    stroke="#78919c"
                    strokeWidth="3"
                    x={16 * (x - w / 2)}
                    y={9 * (y - h / 2)}
                    width={w * 16}
                    height={h * 9}
                    transform={
                      "rotate(" + (r || 0) + " " + 16 * x + " " + 9 * y + ")"
                    }
                  />
                ))}
              {map &&
                (f.objectives ?? g.objectives ?? []).map(([x, y, label], i) => (
                  <g key={i}>
                    <circle
                      cx={16 * x}
                      cy={9 * y}
                      r="48"
                      stroke="#ffd378"
                      strokeWidth="4"
                      fill="#ffd37822"
                    />
                    <text
                      fill="#ffdb92"
                      x={16 * x}
                      y={9 * y + 7}
                      fontSize="23"
                      textAnchor="middle"
                    >
                      {label}
                    </text>
                  </g>
                ))}
              {f.arrows?.map(([x, y, a, b, s], i) => {
                const color = s === "d" ? "#6cfadb" : "#ffaf6b";
                return (
                  <g key={i}>
                    <line
                      x1={16 * x}
                      y1={9 * y}
                      x2={16 * a}
                      y2={9 * b}
                      stroke="#111"
                      strokeWidth="10"
                    />
                    <line
                      x1={16 * x}
                      y1={9 * y}
                      x2={16 * a}
                      y2={9 * b}
                      stroke={color}
                      strokeWidth="6"
                      strokeDasharray="16 6"
                    />
                    <path
                      fill={color}
                      stroke="#152531"
                      d="M0 0 L-32 -14 L-26 0 L-32 14 Z"
                      transform={
                        "translate(" +
                        16 * a +
                        " " +
                        9 * b +
                        ") rotate(" +
                        (Math.atan2(9 * (b - y), 16 * (a - x)) * 180) /
                          Math.PI +
                        ")"
                      }
                    />
                  </g>
                );
              })}
              <UnitLabels
                dim
                passive={compact}
                selected={unit}
                choose={select}
                pins={f.labels.map(([code, x, y, uncertain]) => ({
                  code,
                  name: f.names?.[code] ?? g.units[code][0],
                  x: 16 * x,
                  y: 9 * y,
                  enemy: g.units[code][1] === "e",
                  uncertain: Boolean(uncertain),
                }))}
                avoid={(f.objectives ?? g.objectives ?? []).map(
                  ([x, y, label]) => ({
                    cx: x * 16,
                    cy: y * 9,
                    w: Math.max(80, label.length * 10),
                    h: 65,
                  }),
                )}
              />
            </svg>
          </>
        )}
      </div>
    </div>
  );
}
export function Review({ slug: k }: { slug: string }) {
  const g = games[k],
    limited = k === "war" && !offline;
  const [gallery, grid] = useState(true);
  const [idx, setIndex] = useState(0),
    [mode, setMode] = useState(limited ? "Map" : "Labels"),
    [unit, pick] = useState(""),
    [zoom, enlarge] = useState(false);
  useEffect(() => {
    const loadTime = () => {
      const i = g.frames.findIndex(
        (r) => r.time === Number(location.hash.slice(1)),
      );
      grid(i === -1);
      if (i !== -1) setIndex(i);
    };
    loadTime();
    window.addEventListener("hashchange", loadTime);
    return () => window.removeEventListener("hashchange", loadTime);
  }, [g]);
  const go = (i: number) => {
    setIndex(i);
    grid(false);
    history.replaceState(null, "", "#" + g.frames[i].time);
  };
  const f = g.frames[idx],
    raw = mode === "Photo",
    map = mode === "Map";
  const select = (code: string) => {
    playClip(false);
    pick(unit === code ? "" : code);
  };
  const locate = (code: string) => f.labels.find((l) => l[0] === code);
  const shown = g.frames.flatMap((r, i) =>
    r.labels.some((l) => l[0] === unit) ? [i] : [],
  );
  const watch = video(g.video, f.time);
  const [play, playClip] = useState(false);
  const seek = (t: number) =>
    offline ? encodeURI(g.file) + "#t=" + (t - g.offset) : video(g.video, t);
  const withTime = (line: string) =>
    line.split(/(\b(?:\d{1,2}:)?\d{1,2}:\d{2}\b)/g).map((part, i) => {
      if (i % 2 === 0) return part;
      const t = part.split(":").reduce((a, v) => 60 * a + Number(v), 0);
      return (
        <a
          key={i}
          href={t < g.offset ? video(g.video, t) : seek(t)}
          target="_blank"
          rel="noreferrer"
        >
          {part}
        </a>
      );
    });
  const previous = idx > 0 ? g.frames[idx - 1] : null;
  return (
    <main className="fr">
      <Top />
      <section className="fr-head">
        <a href={link()}>← All games</a>
        <h1>{g.title}</h1>
        <small>
          <Result win={g.outcome === "Win"} /> {g.event} · {g.date} ·{" "}
          {g.mission} · {g.result}
        </small>
        {!gallery && <p>{g.lesson}</p>}
        <Mission slug={k} />
      </section>
      <nav className="fr-switch">
        <button
          aria-pressed={gallery}
          onClick={() => {
            grid(true);
            playClip(false);
            history.replaceState(null, "", location.pathname + location.search);
            requestAnimationFrame(() =>
              document
                .getElementById("shot-" + idx)
                ?.scrollIntoView({ block: "center" }),
            );
          }}
        >
          All {g.frames.length} moments
        </button>
        <button aria-pressed={!gallery} onClick={() => go(idx)}>
          Detailed review
        </button>
        {gallery && (
          <small>
            {limited
              ? "Members-only game · select the timestamp for footage"
              : "Select a frame for the full account"}{" "}
            · ? means uncertain
          </small>
        )}
      </nav>
      {gallery ? (
        <div className="fr-gallery">
          {g.frames.map((r, i) => (
            <article id={"shot-" + i} key={r.time}>
              <div className="fr-shot">
                <Snapshot
                  slug={k}
                  index={i}
                  compact
                  mode={limited ? "Map" : "Labels"}
                />
                <button
                  aria-label={"Inspect " + r.title}
                  onClick={() => {
                    go(i);
                    requestAnimationFrame(() =>
                      document.querySelector(".fr-layout")?.scrollIntoView(),
                    );
                  }}
                />
              </div>
              <div>
                <a href={seek(r.time)} target="_blank" rel="noreferrer">
                  ▶ {fmt(r.time)}
                </a>
                <strong>{r.phase}</strong>
                <p>{r.caption}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <>
          <div className="fr-layout">
            <div className="fr-still">
              <nav>
                {(limited ? ["Map"] : ["Labels", "Photo", "Map"]).map((v) => (
                  <button
                    key={v}
                    aria-pressed={!play && v === mode}
                    onClick={() => {
                      playClip(false);
                      setMode(v);
                    }}
                  >
                    {v}
                  </button>
                ))}
                {offline && (
                  <button aria-pressed={play} onClick={() => playClip(!play)}>
                    Video
                  </button>
                )}
                <button
                  disabled={play}
                  onClick={() => enlarge(!zoom)}
                  aria-pressed={zoom}
                >
                  2×
                </button>
                <a href={watch} target="_blank" rel="noreferrer">
                  ▶ {fmt(f.time)}
                </a>
                {offline && (
                  <a href={encodeURI(g.file) + "#t=" + (f.time - g.offset)}>
                    Open MP4 ↗
                  </a>
                )}
              </nav>
              {play ? (
                <video
                  controls
                  autoPlay
                  key={f.time}
                  src={seek(Math.max(g.offset, f.time - 8))}
                  style={{ width: "100%", aspectRatio: "16/9" }}
                />
              ) : (
                <Snapshot
                  slug={k}
                  index={idx}
                  mode={mode}
                  zoom={zoom}
                  unit={unit}
                  select={select}
                />
              )}
              <div className="fr-caption">
                {limited
                  ? "Members-only footage is available through the timestamp above. "
                  : ""}
                {play
                  ? "Clip starts eight seconds before the still. Switch to Labels to inspect positions."
                  : map
                    ? "Schematic positions only. Terrain and distances are approximate."
                    : raw
                      ? "Original broadcast frame."
                      : "Select a name to follow its unit. A question mark indicates an inferred identity or position. Pan on small screens."}
              </div>
              <div className="fr-strip">
                {g.frames.map((r, i) => (
                  <button
                    key={r.time}
                    aria-pressed={idx === i}
                    onClick={() => go(i)}
                  >
                    {i + 1} · {r.phase}
                  </button>
                ))}
              </div>
              <div className="fr-focus">
                {unit ? (
                  <>
                    <strong>{g.units[unit][0]}</strong>{" "}
                    {locate(unit)
                      ? locate(unit)?.[3]
                        ? "Likely position"
                        : "Marked here"
                      : "Unlocated in this frame"}
                    <div>
                      {shown.map((i) => (
                        <button key={i} onClick={() => go(i)}>
                          {fmt(g.frames[i].time)}
                        </button>
                      ))}
                      <button onClick={() => pick("")}>Clear ×</button>
                    </div>
                  </>
                ) : (
                  "Choose a unit below to see its other sightings."
                )}
              </div>
              {["d", "e"].map((side) => (
                <div key={side} className={"fr-roster " + side}>
                  <small>{side === "d" ? "Chaos Daemons" : g.opponent}</small>
                  {Object.entries(g.units)
                    .filter(([, u]) => u[1] === side)
                    .map(([code, [name]]) => (
                      <button
                        className={locate(code) ? "" : "absent"}
                        aria-pressed={unit === code}
                        key={code}
                        onClick={() => {
                          select(code);
                          if (raw) setMode("Labels");
                        }}
                      >
                        {name}
                      </button>
                    ))}
                </div>
              ))}
              <p className="fr-caption">
                Dimmed units have no reliable location in this frame. They may
                be out of shot, in reserve, hidden or destroyed.
              </p>
            </div>
            <div className="fr-read">
              <nav>
                <button disabled={!idx} onClick={() => go(idx - 1)}>
                  ← Previous
                </button>
                <small>
                  {idx + 1} / {g.frames.length}
                </small>
                <button
                  disabled={idx === g.frames.length - 1}
                  onClick={() => go(idx + 1)}
                >
                  Next →
                </button>
              </nav>
              <h2>{f.title}</h2>
              <small>
                {f.phase} · {fmt(f.time)}
              </small>
              <p>{withTime(f.read)}</p>
              <small>Position check</small>
              <p>{withTime(f.status)}</p>
              {previous && (
                <button className="fr-prev" onClick={() => go(idx - 1)}>
                  <span
                    style={{
                      backgroundImage: limited
                        ? "none"
                        : "url(" + photo(k, previous.time) + ")",
                    }}
                  />
                  <span>
                    ↶ Compare {fmt(previous.time)}
                    <br />
                    {previous.title}
                  </span>
                </button>
              )}
              <div className="fr-tip">
                <small>For your Monster Mash</small>
                <p>{withTime(f.plan)}</p>
              </div>
            </div>
          </div>
          <h2>Event log</h2>
          <p>
            These are selected moments. Arrows show the route, threat or
            repositioning discussed in the notes. A cut between shots cannot
            establish a path, a distance or a dice result. Choose a row to
            inspect the evidence.
          </p>
          <div className="fr-log">
            {g.frames.map((r, i) => (
              <button
                key={i}
                aria-pressed={idx === i}
                onClick={() => {
                  go(i);
                  document.querySelector(".fr-layout")?.scrollIntoView();
                }}
              >
                <b>{fmt(r.time)}</b>
                <span>
                  <strong>{r.title}</strong>
                  {r.read}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      <p>
        {g.sources.map(([name, url]) => (
          <a key={url} href={url}>
            {name} ↗ &nbsp;
          </a>
        ))}
      </p>
      <Bottom />
    </main>
  );
}
