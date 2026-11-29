// Lullock's hand-in program (Node 22, standard library only).
//
// It copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with buildDossier from the vendored make.fun library.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program never writes into the repository at runtime: it only reads game/
// and screenshots/ beside itself and writes under MAKEFUN_OUTPUT_DIR.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one found, then exit 1.
  // The grader keeps a run's output, so a local run (above) is where you read
  // this before you submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals -----------------------------------------------------
//
// A small re-check of the caps buildDossier enforces, so a refusal prints every
// problem at once instead of only the first one buildDossier met. It reads
// directory listings, file sizes and each screenshot's first bytes — nothing else.

import { lstatSync, openSync, closeSync, readSync, readdirSync } from 'node:fs';

function walkTree(root: string): { files: { path: string; bytes: number }[]; entries: number; problems: string[] } {
  const files: { path: string; bytes: number }[] = [];
  const problems: string[] = [];
  let entries = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${rel === '' ? 'game/' : `game/${rel}/`} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) {
        problems.push(`dossier cap: game/${path} is a path over 1000 bytes`);
      }
      let stat;
      try {
        stat = lstatSync(join(root, path));
      } catch {
        problems.push(`dossier: game/${path} cannot be read`);
        continue;
      }
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) files.push({ path, bytes: stat.size });
      else problems.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files only)`);
    }
  }
  return { files, entries, problems };
}

function checkShots(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  let names: string[] = [];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('dossier: screenshots/ is missing or not a directory');
    return found;
  }
  if (names.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (names.length > 4) found.push(`dossier cap: screenshots/ has ${names.length} files (max 4)`);
  const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const path = join(shotsDir, name);
    const bytes = lstatSync(path).size;
    if (bytes > 262144) found.push(`dossier cap: screenshots/${name} is ${bytes.toLocaleString('en-US')} bytes (max 262,144)`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  try {
    const { files, entries, problems } = walkTree(join(dir, 'game'));
    found.push(...problems);
    if (entries > (caps.game_max_files ?? Infinity)) {
      found.push(`dossier cap: game/ has ${entries.toLocaleString('en-US')} files and directories (max ${(caps.game_max_files ?? 0).toLocaleString('en-US')})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > (caps.game_max_bytes ?? Infinity)) {
      found.push(`dossier cap: game/'s files come to ${total.toLocaleString('en-US')} bytes (max ${(caps.game_max_bytes ?? 0).toLocaleString('en-US')})`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (index === undefined) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > 1048576) found.push(`dossier cap: game/index.html is ${index.bytes.toLocaleString('en-US')} bytes (max 1,048,576)`);
    found.push(...checkShots(dir));
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name it.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
