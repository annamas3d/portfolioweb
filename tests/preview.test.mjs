import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { startPreview } from '../builder/preview.mjs';
import { tmpDir } from './helpers.mjs';

async function serve() {
  const root = await tmpDir();
  await mkdir(join(root, 'about'));
  await writeFile(join(root, 'about', 'index.html'), '<h1>About</h1>');
  await writeFile(join(root, '404.html'), '<h1>Page not found</h1>');
  await writeFile(join(root, 'v.mp4'), Buffer.from('0123456789abcdefghij'));
  const server = await startPreview({ root, port: 0 });
  const base = `http://localhost:${server.address().port}`;
  return { server, base };
}

test('serves folder pages, a 404 page and byte ranges for video seeking', async () => {
  const { server, base } = await serve();
  try {
    const about = await fetch(`${base}/about/`);
    assert.equal(about.status, 200);
    assert.match(about.headers.get('content-type'), /text\/html/);
    assert.equal(await about.text(), '<h1>About</h1>');

    const missing = await fetch(`${base}/nope`);
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /Page not found/);

    const part = await fetch(`${base}/v.mp4`, { headers: { Range: 'bytes=0-9' } });
    assert.equal(part.status, 206);
    assert.equal(part.headers.get('content-length'), '10');
    assert.equal(part.headers.get('content-range'), 'bytes 0-9/20');
    assert.match(part.headers.get('content-type'), /video\/mp4/);
    assert.equal(await part.text(), '0123456789');

    const escape = await fetch(`${base}/..%2f..%2fwindows/win.ini`);
    assert.equal(escape.status, 404);
  } finally {
    server.close();
  }
});
