// The hand-in program (Node 22, standard library only): copy game/ and
// screenshots/ from beside this file to /output and write /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library. The library
// refuses anything the scorer would refuse, and the run fails loudly here
// instead of handing in a broken entry.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
// An empty override is a mistake, not a directory: fall back to /output so
// the hand-in never tries to copy into an empty path.
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Fail loudly before copying anything if the game folder is missing, so a
// typo in the working directory cannot produce a dossier for an empty game.
if (!existsSync(join(here, 'game'))) {
  console.error('main.ts: game/ not found beside main.ts; nothing was copied.');
  process.exit(1);
}
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files in all).
// Screenshots are optional on disk: an entry without a screenshots/ folder
// still copies game/ and is judged on the caps above, not on a missing dir.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
