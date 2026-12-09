// Local preview of docs/ at http://localhost:4173, with byte ranges so videos can seek.
// Usage: node builder/preview.mjs   (or double-click preview.bat)
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join, resolve, extname, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};

async function findFile(root, urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  const abs = resolve(root, `.${p}`);
  if (abs !== root && !abs.startsWith(root + sep)) return null; // stay inside docs/
  for (const candidate of [abs, join(abs, 'index.html')]) {
    try {
      const s = await stat(candidate);
      if (s.isFile()) return { file: candidate, size: s.size };
    } catch { /* try next */ }
  }
  return null;
}

export function startPreview({ root = 'docs', port = 4173 } = {}) {
  root = resolve(root);
  const server = createServer(async (req, res) => {
    const hit = await findFile(root, req.url);
    if (!hit) {
      const nf = await findFile(root, '/404.html');
      res.writeHead(404, { 'Content-Type': TYPES['.html'] });
      if (nf) createReadStream(nf.file).pipe(res); else res.end('Not found');
      return;
    }
    const type = TYPES[extname(hit.file).toLowerCase()] || 'application/octet-stream';
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      const start = range[1] ? +range[1] : Math.max(0, hit.size - +range[2]);
      const end = range[1] && range[2] ? Math.min(+range[2], hit.size - 1) : hit.size - 1;
      if (start > end || start >= hit.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${hit.size}` });
        res.end();
        return;
      }
      res.writeHead(206, { 'Content-Type': type, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${hit.size}`, 'Accept-Ranges': 'bytes' });
      createReadStream(hit.file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': hit.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    createReadStream(hit.file).pipe(res);
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const docs = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
  const server = await startPreview({ root: docs });
  console.log(`Preview running at http://localhost:${server.address().port}  (close this window to stop)`);
}
