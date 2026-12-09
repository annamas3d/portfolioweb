import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { prune } from '../builder/lib/prune.mjs';
import { tmpDir } from './helpers.mjs';

const exists = (p) => access(p).then(() => true, () => false);

async function put(root, rel) {
  const p = join(root, ...rel.split('/'));
  await mkdir(join(p, '..'), { recursive: true });
  await writeFile(p, 'x');
}

test('prune deletes only what the build did not produce', async () => {
  const dir = await tmpDir();
  const docs = join(dir, 'docs');
  for (const rel of ['a.html', 'media/x/1.jpg', 'media/y/2.jpg', 'old/index.html']) await put(docs, rel);
  await put(dir, 'outside/keep-me.txt');
  const deleted = await prune(docs, new Set(['a.html', 'media/x/1.jpg']));
  assert.deepEqual(deleted.sort(), ['media/y/2.jpg', 'old/index.html']);
  assert.ok(await exists(join(docs, 'a.html')));
  assert.ok(await exists(join(docs, 'media', 'x', '1.jpg')));
  assert.equal(await exists(join(docs, 'media', 'y')), false);
  assert.equal(await exists(join(docs, 'old')), false);
  assert.ok(await exists(join(dir, 'outside', 'keep-me.txt')));
});

test('prune on a missing folder does nothing', async () => {
  const dir = await tmpDir();
  assert.deepEqual(await prune(join(dir, 'nope'), new Set()), []);
});
