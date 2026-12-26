export type Cue = [number, string];
export type LocalGame = { kind: string; cues: Cue[]; photos: Record<string, string> };
export type Companion = { version: 1; games: Record<string, LocalGame> };

export const watch = (id: string, time: number) =>
  "https://www.youtube.com/watch?v=" + id + "&t=" + time + "s";

export function clock(time: number) {
  return [Math.floor(time / 3600), Math.floor(time / 60) % 60, time % 60]
    .map(n => String(n).padStart(2, "0")).join(":");
}

export function closest(times: number[], time: number) {
  const next = times.findIndex(t => t >= time);
  if (next < 0) return times.length - 1;
  if (!next || times[next] - time < time - times[next - 1]) return next;
  return next - 1;
}

// Match common caption spellings without rewriting the quoted text.
export function searchText(text: string) {
  return text.toLowerCase().replace(/['’]/g, "")
    .replace(/\bs[ck]ar\s*bran(?:d|ch)/g, "skarbrand")
    .replace(/\bb[ae]ll?\s*[ai]?[ck]ore?/g, "belakor")
    .replace(/\bblood\s*crush(?:er|es)/g, "bloodcrusher")
    .replace(/\bblood\s*thirst(?:st)?(?:er)?/g, "bloodthirster")
    .replace(/\b(?:guo|great unclean one)\b/g, "great unclean one")
    .replace(/\bplague\s*bear/g, "plaguebear")
    .replace(/\s+/g, " ").trim();
}

// Treat the local file as text. Never execute the companion or load URLs from it.
export function unpack(text: string, catalog: { video: string; start: number; end: number }[]): Companion {
  const tag = '<script type="application/json" id="local-data">';
  const start = text.indexOf(tag);
  const end = text.indexOf("</script>", start + tag.length);
  if (start < 0 || end < 0) throw Error();
  const raw = JSON.parse(text.slice(start + tag.length, end));
  if (raw?.version !== 1) throw Error();
  const games: Record<string, LocalGame> = {};
  for (const match of catalog) {
    const game = raw.games[match.video];
    const inRange = (t: number) => Number.isInteger(t) && t >= match.start && t <= match.end;
    if (!game || typeof game.kind !== "string" || !Array.isArray(game.cues) ||
        !game.cues.every((c: Cue) => Array.isArray(c) && inRange(c[0]) && typeof c[1] === "string") ||
        !Object.entries(game.photos).every(([t, src]) =>
          inRange(Number(t)) && typeof src === "string" && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(src))) throw Error();
    games[match.video] = game;
  }
  return { version: 1, games };
}
