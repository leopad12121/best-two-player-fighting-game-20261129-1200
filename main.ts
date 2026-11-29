// Ember Clash — the entry program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into /output and
// writes /output/dossier.json with the vendored make.fun library, so the
// sealed scorer can read exactly what the judge reads. Outside the
// grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program must write the same bytes on every run: it copies files
// byte for byte and buildDossier is deterministic, so two runs agree.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: game/ at most 993 files and
// directories and 48 MiB, screenshots at most 4 images of 256 KiB each,
// dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

/** A short pre-flight list of what would make buildDossier refuse, so a local run names the problem. */
function preflight(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const countFiles = (path: string): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = join(path, entry.name);
      if (entry.isDirectory()) {
        const sub = countFiles(child);
        files += sub.files + 1;
        bytes += sub.bytes;
      } else if (entry.isFile()) {
        files += 1;
        bytes += statSync(child).size;
      } else {
        problems.push(`game/${child.slice(gameDir.length + 1)} is not a plain file`);
      }
    }
    return { files, bytes };
  };
  try {
    const total = countFiles(gameDir);
    if (total.files > 993) problems.push(`game/ holds ${total.files} files (max 993)`);
    if (total.bytes > 50331648) problems.push(`game/ is ${total.bytes} bytes (max 48 MiB)`);
    if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  } catch {
    problems.push('game/ cannot be read');
  }
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    for (const name of shots) {
      if (statSync(join(shotsDir, name)).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
    }
  } catch {
    problems.push('screenshots/ cannot be read');
  }
  return problems;
}

try {
  const bytes = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), bytes);
  console.log(`dossier.json written (${bytes.length} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = preflight(out);
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry.');
  for (const line of found) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
