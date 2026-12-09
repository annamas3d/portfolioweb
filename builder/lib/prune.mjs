// Removes anything in docs/ that the current build did not produce (renamed or
// deactivated projects, old media), then any folders left empty.
import { readdir, rm, rmdir } from 'node:fs/promises';
import { join } from 'node:path';

export async function prune(docsDir, keep) {
  const deleted = [];
  async function walk(dir, prefix) {
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch (err) {
      if (err.code === 'ENOENT') return true;
      throw err;
    }
    let empty = true;
    for (const e of entries) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      const abs = join(dir, e.name);
      if (e.isDirectory()) {
        if (await walk(abs, rel)) await rmdir(abs);
        else empty = false;
      } else if (keep.has(rel)) {
        empty = false;
      } else {
        await rm(abs);
        deleted.push(rel);
      }
    }
    return empty;
  }
  await walk(docsDir, '');
  return deleted;
}
