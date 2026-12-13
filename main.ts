// Emberfall Banner — Command 4 Heroes on a Living Grid: Move, Flank &
// Strike Through 12 Battles with Skills, Gear & Boss Fights. A turn-based
// tactics game entry (Node 22, standard library only): the game is this
// directory's game/ folder, plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library, no network
// request), and this program hands it in. It copies game/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the
// summary the judge reads, with the vendored make.fun library.
//
// The game: Bram the Banner Knight, Wren the Gale Archer, Sola the Ember
// Mage and Mira the Tide Cleric fight the rust-born across twelve
// hand-drawn maps. Blue tiles preview movement over terrain (pine forest
// cover, rivers and bridges, high hills, ember shrines), red outlines mark
// strikes, and every attack shows its forecast first — hit chance, damage,
// flanking bonus, counter-attack — so a miss always explains itself.
// Shield Bash stuns, Piercing Gale skewers a line, Fireball blasts a 3x3
// and sets enemies burning, Mending Tide heals. Enemy AI scores every tile
// for kills, damage, cover and safety, then moves and strikes in a clean
// animated phase. Coins and stars between battles buy permanent gear in
// the camp shop; mission 6 and 12 are boss fights.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080
// (add ?seed=7 for a fixed campaign, ?shot=cover|boss|map|shop for the
// staged screenshot states). Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text cap shapes the bytes; the rest mirror the
// gate (at most 4 screenshots of 256 KiB, game/ within 993 entries / 48 MiB).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('Emberfall Banner: game/ + screenshots/ + dossier.json written to', out);
// Deterministic by construction: the same repository always writes the same
// bytes, so both grader runs produce an identical dossier.
