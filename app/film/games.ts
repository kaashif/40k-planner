import parker from "./data/parker.json";
import healy from "./data/healy.json";
import merryfield from "./data/merryfield.json";
import war from "./data/war.json";
import mills from "./data/mills.json";
import austin from "./data/austin.json";
import dillon from "./data/dillon.json";
import kody from "./data/kody.json";
import griffin from "./data/griffin.json";
import byron from "./data/byron.json";
type Scene = {
  board?: number[];
  terrain?: number[][];
  objectives?: [number, number, string][];
};
export type Game = Scene & {
  outcome: "Win" | "Loss";
  title: string;
  opponent: string;
  event: string;
  date: string;
  video: string;
  mission: string;
  result: string;
  intro: string;
  lesson: string;
  sources: [string, string][];
  file: string;
  offset: number;
  units: Record<string, [string, "d" | "e"]>;
  frames: (Scene & {
    time: number;
    caption: string;
    phase: string;
    title: string;
    read: string;
    plan: string;
    status: string;
    names?: Record<string, string>;
    labels: [string, number, number, string?][];
    arrows?: [number, number, number, number, string][];
  })[];
};
export const games: Record<string, Game> = {
  parker: {
    ...parker,
    file: "2026-09-05 - Nailhammer - Dave Parker vs Custodes.mp4",
    offset: 0,
  },
  healy: {
    ...healy,
    file: "2026-09-11 - Battle in the Bush - Brendan Healy vs Black Templars.mp4",
    offset: 0,
  },
  merryfield: {
    ...merryfield,
    file: "2026-10-24 - James Merryfield vs Black Templars.mp4",
    offset: 18200,
  },
  war: {
    ...war,
    file: "2026-12-02 - Art of War - Chaos Daemons vs Imperial Knights.mp4",
    offset: 0,
  },
  mills: {
    ...mills,
    file: "2026-07-31 - Matthew Mills vs Adeptus Custodes.mp4",
    offset: 1550,
  },
  austin: {
    ...austin,
    file: "2026-08-28 - Austin Stevenson vs Adepta Sororitas.mp4",
    offset: 0,
  },
  dillon: {
    ...dillon,
    file: "2026-10-02 - Dillon Schramm vs Tyranids.mp4",
    offset: 14400,
  },
  kody: {
    ...kody,
    file: "2026-09-12 - Kody McKinnon vs Orks.mp4",
    offset: 1020,
  },
  griffin: {
    ...griffin,
    file: "2026-09-12 - Griffin Odom vs Leagues of Votann.mp4",
    offset: 1500,
  },
  byron: {
    ...byron,
    file: "2026-11-08 - Kent Teams - Byron Sidhu vs Space Marines.mp4",
    offset: 0,
  },
} as unknown as Record<string, Game>;
