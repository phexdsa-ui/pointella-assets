// Builds the site https://phexdsa-ui.github.io/pointella-assets/: Pointella's big files (3D models, music), each once.
//
//   node build.mjs <clone of phexdsa-ui/pointella> <out folder> <ref> [<ref> ...]
//
// Pointella's website (branch main) and the released Last Man Standing (branch live) mostly need the same files. Here each
// lies under what it holds, f/<the first 32 hex digits of its SHA-256>, so a file both need, or that only moved, is there once,
// and an old release still finds its own. list.json names them: { v: 1, files: [hash, ...] }. Pointella's own Pages build reads
// that and leaves out of its site only what is here (its tests/off-site.mjs), so nothing has to be published in a set order.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const MAX_MB = 1000, WARN_MB = 850; // GitHub's limit for a site
const BIG = /^src\/.*\.glb$|^media\/music\/.*\.mp3$/;
const SHIP = /^src\/ships\/models\/([^/]+)\//;

// offSite: the ships whose models stay in the repo (src/ships/ships.js there): with them it would not fit
export const wanted = (path, offSite = () => false) => BIG.test(path) && !(SHIP.test(path) && offSite(path.match(SHIP)[1]));
export const nameOf = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 32);

const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { maxBuffer: 1e9 });

async function offSiteOf(repo, ref) { // that ref's own list of ships
  const dir = mkdtempSync(join(tmpdir(), 'ships-'));
  try {
    for (const f of ['src/ships/ships.js', 'src/res/keep.js', 'src/res/steady.js']) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), git(repo, 'show', `${ref}:${f}`)); }
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    const { SHIPS, offSite } = await import(pathToFileURL(join(dir, 'src/ships/ships.js')));
    return (id) => !(id in SHIPS) || offSite(id);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export async function build(repo, out, refs) {
  const sizes = new Map(), blobs = new Map();
  mkdirSync(join(out, 'f'), { recursive: true });
  for (const ref of refs) {
    const off = await offSiteOf(repo, ref); let n = 0;
    for (const line of git(repo, 'ls-tree', '-r', ref).toString().split('\n')) {
      const [, blob, path] = line.match(/^\d+ blob (\S+)\t(.+)$/) ?? [];
      if (!path || !wanted(path, off)) continue;
      n++; if (blobs.has(blob)) continue;
      const bytes = git(repo, 'cat-file', 'blob', blob), name = nameOf(bytes);
      blobs.set(blob, name); sizes.set(name, bytes.length); writeFileSync(join(out, 'f', name), bytes);
    }
    if (!n) throw new Error(`${ref}: no big files found`);
    console.log(`${ref}: ${n} files`);
  }
  const mb = [...sizes.values()].reduce((a, b) => a + b, 0) / 1e6;
  writeFileSync(join(out, 'list.json'), JSON.stringify({ v: 1, files: [...sizes.keys()].sort() }));
  writeFileSync(join(out, '.nojekyll'), '');
  writeFileSync(join(out, 'index.html'), '<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Pointella assets</title>\n<p>The 3D models and music of <a href="https://phexdsa-ui.github.io/pointella/">Pointella</a>, each file once.</p>\n');
  console.log(`${sizes.size} files, each once: ${mb.toFixed(0)} MB of ${MAX_MB}`);
  if (mb > MAX_MB) throw new Error('over GitHub\'s limit for a site: leave some in the repo (offSite in Pointella\'s src/ships/ships.js)');
  if (mb > WARN_MB) console.log(`::warning::${mb.toFixed(0)} MB, GitHub's limit is ${MAX_MB}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [repo, out, ...refs] = process.argv.slice(2);
  if (!refs.length) { console.error('usage: node build.mjs <clone> <out folder> <ref> [<ref> ...]'); process.exit(2); }
  await build(repo, out, refs);
}
