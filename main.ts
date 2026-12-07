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

import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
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
  // Clear only the entries INSIDE the destination, never the destination
  // itself: the grader hands us /output as a mount point owned by root,
  // and removing /output itself fails with EACCES (exit 1). The folder
  // starts empty in the grader, so this is a no-op there; locally it
  // still wipes stale files so nothing leaks into a submission.
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(destination)) {
    rmSync(resolve(destination, entry), { recursive: true, force: true });
  }
  for (const folder of ['game', 'screenshots']) {
    cpSync(resolve(repoRoot, folder), resolve(destination, folder), { recursive: true });
  }
  // The grader reads /output as another user: every file must be 0644
  // and every directory 0755. Copies inherit the repo's modes (0444 in
  // the grader's read-only /bot), which are world-readable, but make the
  // modes explicit so no private-temp or umask quirk can close a file.
  // Never chmod the destination itself: in the grader it is a mount
  // owned by root, and chmod on it fails with EPERM.
  const fixModes = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const p = resolve(dir, entry);
      if (statSync(p).isDirectory()) {
        chmodSync(p, 0o755);
        fixModes(p);
      } else {
        chmodSync(p, 0o644);
      }
    }
  };
  fixModes(destination);
}

const destination = pickDestination();
stageInputs(destination);
const dossierBytes = buildDossier(destination, dossierCaps);
const dossierPath = resolve(destination, 'dossier.json');
writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
// writeFileSync's mode is still masked by the umask (0640 under 027),
// and the grader reads /output as another user: force 0644.
chmodSync(dossierPath, 0o644);
console.log(`dossier.json written to ${destination} (${dossierBytes.length} bytes)`);
