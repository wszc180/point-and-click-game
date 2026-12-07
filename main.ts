// Hand-in entry point for "The Keeper's Light" on make.fun.
//
// `node main.ts` (Node 22+, no build step, no install) assembles a fresh
// submission folder: it mirrors game/ and screenshots/ into the output
// directory, then writes the dossier.json the bounty scorer recomputes
// byte-for-byte from those same inputs.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// When MAKEFUN_OUTPUT_DIR is unset the folder is ./out next to this file.
// The output folder is wiped first, so a stale file can never leak into
// a submission.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// The bounty gate's caps, exactly as the vendored library documents them:
// the text budget, the screenshot limits, and the game-tree limits that
// buildDossier enforces (and the scorer re-checks).
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

const repoRoot = dirname(fileURLToPath(import.meta.url));

function pickDestination(): string {
  const asked = process.env.MAKEFUN_OUTPUT_DIR?.trim();
  return resolve(repoRoot, asked === undefined || asked === '' ? 'out' : asked);
}

function stageInputs(destination: string): void {
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    cpSync(resolve(repoRoot, folder), resolve(destination, folder), { recursive: true });
  }
}

const destination = pickDestination();
stageInputs(destination);
const dossierBytes = buildDossier(destination, dossierCaps);
writeFileSync(resolve(destination, 'dossier.json'), dossierBytes);
console.log(`dossier.json written to ${destination} (${dossierBytes.length} bytes)`);
