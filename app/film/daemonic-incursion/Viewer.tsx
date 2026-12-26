"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Match } from "./catalog";
import { clock, closest, searchText, unpack, watch, type Companion, type LocalGame } from "./timeline";

function videoLink(match: Match, time: number, label: string, style = "") {
  return <a className={style} href={watch(match.video, time)} target="_blank" rel="noopener noreferrer"
    aria-label={label + " · " + match.opponent + " on YouTube at " + clock(time)}>{label} ↗</a>;
}

function date(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC", day: "numeric", month: "short",
  });
}

type Props = { base: string; catalog: Match[]; initial?: Companion };
export default function Viewer({ base, catalog, initial }: Props) {
  const [current, select] = useState(catalog[0]);
  const [local, setLocal] = useState(initial);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const wins = catalog.filter(g => g.outcome === "Win").length;
  useEffect(() => {
    const read = () => select(catalog.find(g => g.key === window.location.hash.slice(1)) ?? catalog[0]);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [catalog]);

  async function load(file: File) {
    try {
      setLocal(unpack(await file.text(), catalog));
      setError("");
    } catch {
      setError("Open the Daemonic-Incursion.html companion for this collection.");
    }
  }
  const open = () => picker.current?.click();

  return <main className="di">
    <nav>
      <a href={base + "/film/"}>← Daemon film room</a>
      <a href={base + "/armies/daemonic-incursion/"}>Army lists</a>
      <a href={base + "/film/sources/"}>Video sources</a>
      <a href={base + "/library/"}>All tools</a>
    </nav>
    <header>
      <div>
        <div className="di-kicker">11th edition　 /　 Chaos Daemons　 /　 2026</div>
        <h1>Daemonic Incursion</h1>
        <p>{catalog.length} games · {wins} wins · {catalog.length - wins} losses · {catalog.reduce((n,g) => n + g.moments.length, 0)} key moments</p>
      </div>
      <div className="di-load">
        {local ? <><b>✓ Local companion open</b><span>Transcripts and stills stay on this device.</span>
          {!initial && <button onClick={() => setLocal(undefined)}>Close companion</button>}</>
          : <><button onClick={open}>Open local transcripts &amp; stills</button>
          <span>Choose Daemonic-Incursion.html · No upload</span></>}
        <input ref={picker} hidden type="file" accept=".html" aria-label="Load local companion" onChange={e => {
          const file = e.target.files?.[0];
          if (file) void load(file);
          e.target.value = "";
        }}/>
        {error && <span role="alert">{error}</span>}
      </div>
    </header>
    <div className="di-grid">
      <aside className="di-index">
        <div className="di-label">Opponent <span>Daemons score</span></div>
        {catalog.map(g => <div className="di-game" key={g.key} data-active={g.key === current.key}>
          <button aria-pressed={g.key === current.key} onClick={() => {
            select(g);
            window.location.hash = g.key;
            if (window.matchMedia("(max-width: 780px)").matches)
              document.getElementById("di-match")?.scrollIntoView();
          }}>
            <strong>{g.opponent}</strong>
            <span className={"di-" + g.outcome}>{g.outcome[0]} {g.result.split(" ")[0]}</span>
            <small>{g.title.split(" vs ")[0]} · {date(g.date)}</small>
          </button>
          {videoLink(g, g.start, g.members ? "Members" : "Video")}
        </div>)}
        <p>Scores show Daemons first. Times use the original stream clock. Members links require Art of War access.</p>
      </aside>
      <div id="di-match">
        <Game key={current.key} game={current} base={base} local={local?.games[current.video]} open={open}/>
      </div>
    </div>
    <footer>Selected 11th edition games from the film room, Art of War and the <a href="https://40kvodindex.com/factions/chaos-daemons">40K VOD Index</a>. Check the mission and the rules used on the day. <a href={base + "/film/sources/"}>Browse other detachments →</a></footer>
  </main>;
}

type Tab = "Moments" | "Stills" | "Transcript";
function Game({ game: g, base, local, open }: { game: Match; base: string; local?: LocalGame; open: () => void }) {
  const [time, setTime] = useState(g.moments[0].time);
  const [tab, setTab] = useState<Tab>("Moments");
  const [query, search] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const photos = useMemo<Record<number, string>>(() => {
    const sources: Record<number, string> = {};
    if (!g.members) for (const m of g.moments) sources[m.time] = base + "/film/" + g.key + "/" + m.time + ".jpg";
    return { ...sources, ...local?.photos };
  }, [g, base, local]);
  const stills = useMemo(() => Object.keys(photos).map(Number).sort((a,b) => a-b), [photos]);
  const times = g.moments.map(m => m.time);
  const moment = g.moments[closest(times, time)];
  const frame = stills[closest(stills, time)];
  const exact = time === moment.time;
  const isTranscript = tab === "Transcript";
  const rows = useMemo(() => {
    const needle = searchText(query);
    if (!needle) return local?.cues ?? [];
    return local?.cues.filter(([, text]) => searchText(text).includes(needle)) ?? [];
  }, [local, query]);
  const choices = isTranscript ? rows.map(([t]) => t) : tab === "Stills" ? stills : times;
  const chosen = closest(choices, time);
  const prev = time > choices[chosen] ? chosen : chosen - 1;
  const next = time < choices[chosen] ? chosen : chosen + 1;

  function reveal() {
    const box = list.current;
    const active = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (box && active) box.scrollTop = active.offsetTop - (box.clientHeight - active.offsetHeight) / 2;
  }
  useEffect(() => { reveal(); }, [tab, local, query]);

  function move(t: number) {
    setTime(t);
    requestAnimationFrame(reveal);
  }

  const unavailable = <div className="di-empty">
    {local ? <p>This recording has no reliable commentary track. Use the screenshots and the linked broadcast to follow the game.</p> :
      <><strong>{isTranscript ? "Read along with the game" : "View members’ screenshots"}</strong>
      <p>Open your local companion to see {isTranscript ? "searchable speech with timestamps" : "stills from this game"}. It stays in this tab.</p>
      <button onClick={open}>Open Daemonic-Incursion.html</button>
      <p>{videoLink(g, g.start, "Go to YouTube")} {isTranscript && "· Look for Show transcript in the description if available."}</p></>}
  </div>;

  return <>
    <div className="di-title">
      <div>
        <div className="di-kicker">{g.event}{g.members ? " · Members" : ""}</div>
        <h2>{g.title}</h2>
        <p>{g.opponent} · {g.mission} · <b className={"di-" + g.outcome}>{g.outcome} {g.result}</b></p>
      </div>
      {videoLink(g, g.start, "▶ Watch game", "di-cta")}
    </div>
    <p className="di-focus">{g.focus}</p>
    <div className="di-study">
      <article>
        {frame !== undefined ? <>
          <button className="di-image" onClick={() => dialog.current?.showModal()} aria-label="Enlarge screenshot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[frame]} alt={frame === moment.time ? moment.title : g.opponent + " broadcast at " + clock(frame)}/>
            <span>Still · {clock(frame)}　⤢</span>
          </button>
          <dialog ref={dialog} aria-label="Enlarged screenshot" onClick={() => dialog.current?.close()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[frame]} alt={"Broadcast at " + clock(frame)}/>
            <button>Close ×</button>
          </dialog>
        </> : <div className="di-private">
          <span>Art of War · Members</span>
          <h3>{moment.title}</h3>
          {videoLink(g, time, "▶ Watch at " + clock(time))}
          <button onClick={open}>Open local screenshots</button>
        </div>}
        <div className="di-step">
          <button disabled={prev < 0} aria-label="Previous timestamp" onClick={() => move(choices[prev])}>←</button>
          {videoLink(g, time, "▶ " + clock(time))}
          <button disabled={next >= choices.length} aria-label="Next timestamp" onClick={() => move(choices[next])}>→</button>
        </div>
        <div className="di-caption">
          <div className="di-kicker">{!exact && "Nearest note · "}{clock(moment.time)} · {moment.phase}</div>
          <h3>{moment.title}</h3>
          <p>{moment.read}</p>
          {moment.review && <a href={base + moment.review}>Read the full analysis →</a>}
          {g.key === "healy" && <details className="di-tactic">
            <summary>Why deploy Skarbrand and pick him up?</summary>
            <p>Healy goes second. After seeing the Templars’ move he can stay hidden or attack a gap. Starting in reserve would normally mean waiting until round two.</p>
            <p>{videoLink(g, 17913, "04:58:33 · The pickup")} · Healy spends 1 CP on The Realm of Chaos. He can lift two unengaged units in his Shadow. Both must return in his next Movement phase, even on turn one.</p>
            <p>{videoLink(g, 18273, "05:04:33 · The drop")} · A second CP buys Denizens of the Warp. Skarbrand can land just over 6″ away. To use his Warp Rifts bubble, all seven Khorne cavalry models must fit wholly within 6″ of him and more than 6″ from enemies.</p>
            <p>{videoLink(g, 19320, "05:22:00 · The fight")} · The Executioner dies, but most of the cavalry go too. With one Crusher unit, check the trade and the space for the bases before committing.</p>
            <a href="https://wahapedia.ru/wh40k11ed/factions/chaos-daemons/">Incursion rules ↗</a> · <a href="https://wahapedia.ru/wh40k11ed/the-rules/core-rules/">Reserves §20.03 ↗</a>
          </details>}
        </div>
      </article>
      <section aria-label="Game timeline" className="di-panel">
        <div className="di-tabs">
          {(["Moments","Stills","Transcript"] as Tab[]).map(name =>
            <button key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>
              {name}{name === "Moments" ? " " + times.length : name === "Stills" && stills.length ? " " + stills.length : ""}
            </button>)}
        </div>
        {isTranscript && !!local?.cues.length && <div className="di-search">
          <input type="search" aria-label="Search transcript" placeholder="Search this transcript…" value={query} onChange={e => search(e.target.value)}/>
          <small>{rows.length} passages · {local.kind}. Names and scores can be wrong.</small>
          <button onClick={() => { search(""); move(local.cues[0][0]); }}>From start ↑</button>
        </div>}
        <div className="di-scroll" ref={list}>
          {tab === "Moments" && g.moments.map((m, i) =>
            <button key={m.time} aria-current={chosen === i} onClick={() => setTime(m.time)}>
              <small>{clock(m.time)} · {m.phase}</small>{m.title}
            </button>)}
          {tab === "Stills" && (stills.length ? <div className="di-stills">{stills.map((t, i) =>
            <button key={t} aria-current={chosen === i} onClick={() => setTime(t)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[t]} loading="lazy" width={160} height={90} alt=""/>
              <small>{clock(t)}</small>
            </button>)}</div> : unavailable)}
          {isTranscript && (g.key === "austin" ? <div className="di-empty"><strong>Table audio only</strong>
            <p>Ottawa has no English captions. The voices are too indistinct for a dependable transcript. Follow the board in Stills or watch the original recording.</p>
            {videoLink(g, g.start, "Watch on YouTube")}</div> :
            !local?.cues.length ? unavailable :
            rows.length ? rows.map(([t, line], i) => <div className="di-cue" key={t}>
              <button aria-current={chosen === i} onClick={() => setTime(t)}>
                <small>{clock(t)}</small>{line}
              </button>
              {videoLink(g, t, "Play")}
            </div>) : <div className="di-empty">No matches. Try a shorter spelling or clear the search.</div>)}
        </div>
        <div className="di-help">{isTranscript && local?.cues.length ? "Select a passage for the nearest still. Play opens that passage on YouTube." : "Select a timestamp to follow the board."}</div>
      </section>
    </div>
  </>;
}
