// node --test test.mjs
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { build, nameOf, wanted } from './build.mjs';

test('models and music, not the full-quality ones, the finer ships or the fleets that stay in the repo', () => {
  const off = (id) => id.startsWith('dusk');
  for (const f of ['src/chars/cast/models/doge/doge-tex.glb', 'media/music/boss.mp3', 'src/ships/models/dart/dart.glb', 'src/beasts/models/maw/maw.glb']) assert.ok(wanted(f, off), f);
  for (const f of ['models-full/ships/dart.glb', 'src/ships/game-high/dart.bin', 'src/ships/models/dusk-dart/dusk-dart.glb', 'src/chars/skin.js', 'media/samples/a.mp3']) assert.ok(!wanted(f, off), f);
});

test('two branches: what both have is there once, what only one has too', async () => {
  const repo = mkdtempSync(join(tmpdir(), 'repo-')), out = mkdtempSync(join(tmpdir(), 'out-')), g = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { stdio: 'pipe' });
  const put = (f, s) => { mkdirSync(dirname(join(repo, f)), { recursive: true }); writeFileSync(join(repo, f), s); };
  g('init', '-q', '-b', 'live');
  put('src/ships/ships.js', "export const SHIPS = { dart: {}, dusk: {} }; export const offSite = (id) => id === 'dusk';"); put('src/res/keep.js', ''); put('src/res/steady.js', '');
  put('src/ships/models/dart/dart.glb', 'DART'); put('src/ships/models/dusk/dusk.glb', 'DUSK'); put('media/music/boss.mp3', 'OLD');
  g('add', '.'); g('commit', '-qm', 'a'); g('checkout', '-qb', 'main');
  put('media/music/boss.mp3', 'NEW'); put('src/x/dart-copy.glb', 'DART'); g('add', '.'); g('commit', '-qm', 'b');
  await build(repo, out, ['main', 'live']);
  const want = ['DART', 'NEW', 'OLD'].map(nameOf).sort();
  assert.deepEqual(readdirSync(join(out, 'f')).sort(), want);
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'list.json'))).files, want);
  assert.ok(existsSync(join(out, '.nojekyll')));
});
