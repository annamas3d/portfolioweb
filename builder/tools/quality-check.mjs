// Encodes one video with the current settings and builds a page that flips between
// original and compressed frames, so Anna can judge the quality before everything is encoded.
// Usage: node builder/tools/quality-check.mjs [video] [--times 3,8,12]
import { spawn } from 'node:child_process';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve, basename } from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';
import { ffmpegArgs, runFfmpeg } from '../lib/video.mjs';
import { loadSite } from '../lib/projects.mjs';
import { escapeHtml } from '../lib/text.mjs';

function probe(src) {
  return new Promise((res) => {
    const c = spawn(ffmpegPath, ['-hide_banner', '-i', src], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    c.stderr.on('data', (d) => { err += d; });
    c.on('close', () => {
      const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(err);
      const r = /Video: .*?, (\d{2,5})x(\d{2,5})/.exec(err);
      res({ duration: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, width: r ? +r[1] : 0, height: r ? +r[2] : 0 });
    });
  });
}

const mb = (b) => `${(b / 1048576).toFixed(1)} MB`;
const mbps = (b, s) => `${((b * 8) / s / 1e6).toFixed(1)} Mbit/s`;

const args = process.argv.slice(2);
const ti = args.indexOf('--times');
const times = ti >= 0 ? args[ti + 1].split(',').map(Number) : [3, 8, 12];
const src = resolve(args.find((a, i) => !a.startsWith('--') && i !== ti + 1) || '../06_Relight_DerelictCorridor/Content/01_Video_Fin.mp4');
const outDir = resolve('.cache/quality-check');
await mkdir(outDir, { recursive: true });
const site = await loadSite();
const out = join(outDir, 'compressed.mp4');

const t0 = Date.now();
console.log(`Encoding ${basename(src)} with`, site.video);
await runFfmpeg(ffmpegArgs(src, out, site.video));
const encodeSeconds = (Date.now() - t0) / 1000;

const [orig, comp] = await Promise.all([probe(src), probe(out)]);
const [origBytes, compBytes] = [(await stat(src)).size, (await stat(out)).size];

const frames = [];
for (const t of times) {
  const o = `orig-${t}.png`;
  const c = `comp-${t}.png`;
  await runFfmpeg(['-y', '-hide_banner', '-ss', String(t), '-i', src, '-frames:v', '1', '-vf', `scale=${comp.width}:${comp.height}:flags=lanczos`, join(outDir, o)]);
  await runFfmpeg(['-y', '-hide_banner', '-ss', String(t), '-i', out, '-frames:v', '1', join(outDir, c)]);
  frames.push({ t, o, c });
}

const ssimLog = await runFfmpeg(['-hide_banner', '-i', out, '-i', src, '-lavfi', `[1:v]scale=${comp.width}:${comp.height}:flags=lanczos[ref];[0:v][ref]ssim`, '-f', 'null', '-']);
const ssim = /All:([\d.]+) \(([\d.]+|inf)\)/.exec(ssimLog);

const meta = await sharp(join(outDir, frames[0].c)).metadata();
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Video quality check</title>
<style>
body{margin:0;background:#111114;color:#eee;font:15px/1.5 system-ui,sans-serif}
header{padding:24px 32px;border-bottom:1px solid #2a2a30}
h1{margin:0 0 8px;font-size:22px}
dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 16px;margin:12px 0 0}
dt{color:#9a9aa2}
.how{color:#1e9bf0;margin-top:12px}
section{padding:24px 32px}
.frame{position:relative;cursor:pointer;overflow:auto;max-width:100%;border:1px solid #2a2a30}
.frame img{display:block;width:${meta.width}px;max-width:none;height:auto}
.frame.fit img{width:100%}
.frame img.comp{position:absolute;inset:0}
.frame.show-orig img.comp{visibility:hidden}
.label{position:sticky;left:0;top:0;z-index:2;display:inline-block;background:#000a;padding:4px 10px;font-weight:600;letter-spacing:.04em}
button{background:#1e1e24;color:#eee;border:1px solid #3a3a44;padding:6px 12px;border-radius:4px;cursor:pointer;margin-right:8px}
</style></head><body>
<header>
<h1>Video quality check: ${escapeHtml(basename(src))}</h1>
<dl>
<dt>Original</dt><dd>${orig.width}×${orig.height}, ${mb(origBytes)}, ${mbps(origBytes, orig.duration)}</dd>
<dt>Web copy</dt><dd>${comp.width}×${comp.height}, ${mb(compBytes)}, ${mbps(compBytes, comp.duration)} (${Math.round((compBytes / origBytes) * 100)}% of the original)</dd>
<dt>Similarity (SSIM)</dt><dd>${ssim ? `${ssim[1]} (${ssim[2]} dB). 1.0 is identical; above 0.98 is generally invisible.` : 'n/a'}</dd>
<dt>Settings</dt><dd>H.264, CRF ${site.video.crf}, preset ${site.video.preset}, max height ${site.video.maxHeight}, adaptive quantisation for dark areas. Encoded in ${encodeSeconds.toFixed(0)} s.</dd>
</dl>
<p class="how">Click a frame (or press Space) to flip between the original and the web copy. Both are shown at ${comp.height}p so only the compression differs. Look at the fog and the darkest gradients.</p>
<button onclick="document.querySelectorAll('.frame').forEach(f=>f.classList.toggle('fit'))">Fit to window / 100%</button>
</header>
${frames.map((f) => `<section><h2>At ${f.t} s</h2><div class="frame show-orig fit" tabindex="0"><span class="label">ORIGINAL</span><img class="orig" src="${f.o}" alt="Original frame at ${f.t} s"><img class="comp" src="${f.c}" alt="Compressed frame at ${f.t} s"></div></section>`).join('\n')}
<script>
document.querySelectorAll('.frame').forEach(function (f) {
  function flip() { f.classList.toggle('show-orig'); f.querySelector('.label').textContent = f.classList.contains('show-orig') ? 'ORIGINAL' : 'WEB COPY'; }
  f.addEventListener('click', flip);
  f.addEventListener('keydown', function (e) { if (e.code === 'Space') { e.preventDefault(); flip(); } });
});
</script></body></html>`;
await writeFile(join(outDir, 'index.html'), html);
console.log(`Original ${orig.width}x${orig.height} ${mb(origBytes)} -> web copy ${comp.width}x${comp.height} ${mb(compBytes)}; SSIM ${ssim ? ssim[1] : 'n/a'}`);
console.log(join(outDir, 'index.html'));
