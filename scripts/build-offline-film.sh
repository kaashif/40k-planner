#!/bin/sh
# Run from the repo root with esbuild on PATH. Videos stay alongside Watch.html.
# Optional members' stills live only in the destination's film/war directory.
set -eu
dest="${1:-$HOME/Downloads/40K VODs}"
mkdir -p "$dest/film" "$dest/matchups"
cp -R public/film/. "$dest/film/"
cp public/matchups/hammer-anvil.png "$dest/matchups/"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cat > "$tmp/link.tsx" <<'TS'
export default function Link({children}) {
  return <a href="Watch.html">{children}</a>
}
TS
NODE_PATH="$PWD/node_modules" esbuild --loader=tsx --jsx=automatic --bundle --minify \
  --alias:next/link="$tmp/link.tsx" --define:process.env.NEXT_PUBLIC_BASE_PATH='"."' \
  --outfile="$dest/film/main.js" <<'TS'
import {createRoot} from 'react-dom/client'
import Game from './app/matchups/custodes-purge/Game'
import './app/matchups/custodes-purge/game.css'
import {Library, Review} from './app/film/Film'
import './app/film/film.css'
import {games} from './app/film/games'
const key = new URLSearchParams(location.search).get('game')
createRoot(document.querySelector('#root')).render(
  key === 'plan' ? <Game/> : key && Object.hasOwn(games, key) ? <Review slug={key}/> : <Library/>
)
TS
cat > "$dest/Watch.html" <<'HTML'
<!doctype html><html lang="en"><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Daemon film room · Offline</title>
<style>body{margin:0;background:#0e1117;color:white}</style>
<link rel="stylesheet" href="film/main.css">
<div id="root"></div><script src="film/main.js"></script></html>
HTML
