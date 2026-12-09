// Shared build state: where output goes, which files this build produced, and a
// cache so images and videos are only re-encoded when their source changes.
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';

export async function sourceKey(srcPath, settings) {
  const s = await stat(srcPath);
  return createHash('sha1').update(JSON.stringify([srcPath, s.size, s.mtimeMs, settings])).digest('hex');
}

export async function createContext({ docsDir, cacheFile, site }) {
  let cache = {};
  try { cache = JSON.parse(await readFile(cacheFile, 'utf8')); } catch { /* first build */ }
  const ctx = {
    docsDir,
    site,
    outputs: new Set(),
    stats: { encoded: 0 }, // files actually (re)made this build
    abs: (rel) => join(docsDir, ...rel.split('/')),
    isFresh(rel, key) {
      return cache[rel] === key && existsSync(ctx.abs(rel));
    },
    record(rel, key) {
      cache[rel] = key;
      ctx.outputs.add(rel);
    },
    async saveCache() {
      for (const rel of Object.keys(cache)) if (!ctx.outputs.has(rel)) delete cache[rel];
      await mkdir(dirname(cacheFile), { recursive: true });
      await writeFile(cacheFile, JSON.stringify(cache, null, 1));
    },
  };
  return ctx;
}
