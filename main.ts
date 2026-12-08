// Azure vs Ember — a five-a-side soccer game, handed in for make.fun.
//
// The game itself is the static site in game/ (open game/index.html in a
// desktop browser; it needs no network and no build step). This program is
// the courier: it carries game/ and screenshots/ into the output directory
// and writes dossier.json there with the kit's vendored library, so the
// sealed scorer sees exactly the files the judge will be shown.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts        (the grader uses /output)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The scorer's caps, mirrored so a local run refuses what the gate would.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function carryOver(name: string): void {
  const from = join(repoDir, name);
  if (!existsSync(from)) return;
  cpSync(from, join(outDir, name), { recursive: true });
}

function handIn(): number {
  if (!existsSync(join(repoDir, 'game', 'index.html'))) {
    console.error('main.ts: game/index.html is missing: there is no game to hand in');
    return 1;
  }
  mkdirSync(outDir, { recursive: true });
  carryOver('game');
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  carryOver('screenshots');
  try {
    const dossier = buildDossier(outDir, CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    console.log(`main.ts: handed in game/ and screenshots/ with a ${dossier.length}-byte dossier.json`);
    return 0;
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: the dossier library refused this entry: ${err.message}`);
      return 1;
    }
    throw err;
  }
}

process.exitCode = handIn();
