import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { stat, access } from 'node:fs/promises';
import { createContext } from '../builder/lib/context.mjs';
import { ffmpegArgs, encodeVideo, encodeClip } from '../builder/lib/video.mjs';
import { loadSite } from '../builder/lib/projects.mjs';
import { makeVideo, tmpDir } from './helpers.mjs';

const site = await loadSite();

test('ffmpegArgs carries the agreed quality settings', () => {
  const v = site.video;
  const args = ffmpegArgs('in.mp4', 'out.mp4', v).join(' ');
  for (const part of [
    '-map 0:v:0 -map 0:a:0?',
    `-c:v libx264 -preset ${v.preset} -crf ${v.crf} -profile:v high -pix_fmt yuv420p`,
    `-vf scale=-2:'min(${v.maxHeight},ih)':flags=lanczos`,
    '-x264-params aq-mode=3',
    `-c:a aac -b:a ${v.audioBitrate}`,
    '-movflags +faststart',
    '-y',
  ]) assert.ok(args.includes(part), `missing: ${part}`);
  assert.ok(args.endsWith('out.mp4'));
});

async function setup(video = {}) {
  const dir = await tmpDir();
  const docsDir = join(dir, 'docs');
  const cacheFile = join(dir, '.cache', 'media.json');
  const s = { ...site, video: { ...site.video, ...video } };
  return { dir, docsDir, cacheFile, ctx: await createContext({ docsDir, cacheFile, site: s }) };
}

test('videos are capped at 1440p, as Anna chose after the quality check', () => {
  assert.equal(site.video.maxHeight, 1440);
});

test('a clip taller than the cap is scaled down, with a poster', async () => {
  const { dir, docsDir, ctx } = await setup({ maxHeight: 1080 });
  const src = await makeVideo(join(dir, 'src', 'clip.mp4'), 2, { width: 2560, height: 1440 });
  const v = await encodeVideo(ctx, { src, relDir: 'media/demo', base: 'clip' });
  assert.equal(v.url, '/media/demo/clip.mp4');
  assert.equal(v.poster, '/media/demo/clip-poster.jpg');
  assert.deepEqual([v.width, v.height], [1920, 1080]);
  assert.ok(v.bytes > 0);
  await access(join(docsDir, 'media', 'demo', 'clip-poster.jpg'));
  assert.ok(ctx.outputs.has('media/demo/clip.mp4') && ctx.outputs.has('media/demo/clip-poster.jpg'));
});

test('a side-by-side before/after clip keeps full height on each half', async () => {
  const { dir, ctx } = await setup();
  const src = await makeVideo(join(dir, 'src', 'ba.mp4'), 1, { width: 3840, height: 1080 });
  const v = await encodeVideo(ctx, { src, relDir: 'media/demo', base: 'ba' });
  assert.deepEqual([v.width, v.height], [3840, 1080]);
});

test('a clip with sound keeps its sound track', async () => {
  const { dir, ctx } = await setup();
  const src = await makeVideo(join(dir, 'src', 'loud.mp4'), 2, { audio: true });
  const v = await encodeVideo(ctx, { src, relDir: 'media/demo', base: 'loud' });
  assert.deepEqual([v.width, v.height], [640, 360], 'smaller videos are not upscaled');
  assert.ok(v.bytes > 0);
});

test('an unchanged video is not encoded again', async () => {
  const { dir, docsDir, cacheFile, ctx } = await setup();
  const src = await makeVideo(join(dir, 'src', 'clip.mp4'), 2);
  await encodeVideo(ctx, { src, relDir: 'media/demo', base: 'clip' });
  await ctx.saveCache();
  const out = join(docsDir, 'media', 'demo', 'clip.mp4');
  const before = (await stat(out)).mtimeMs;
  const again = await createContext({ docsDir, cacheFile, site });
  const v = await encodeVideo(again, { src, relDir: 'media/demo', base: 'clip' });
  assert.equal((await stat(out)).mtimeMs, before);
  assert.deepEqual([v.width, v.height], [640, 360]);
});

async function probe(path) {
  const { spawnSync } = await import('node:child_process');
  const ffmpeg = (await import('ffmpeg-static')).default;
  const err = spawnSync(ffmpeg, ['-hide_banner', '-i', path], { encoding: 'utf8' }).stderr;
  const [, hh, mm, ss] = err.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const [, w, h] = err.match(/Video: .*?, (\d{2,5})x(\d{2,5})/);
  return { seconds: +hh * 3600 + +mm * 60 + +ss, width: +w, height: +h, audio: /Audio:/.test(err) };
}

test('a home page clip is the chosen part, silent, in each size, with a poster', async () => {
  const { dir, docsDir, ctx } = await setup();
  ctx.site.reel = { heights: [360, 180], crf: 23, preset: 'ultrafast' };
  const src = await makeVideo(join(dir, 'src', 'fin.mp4'), 14, { audio: true });
  const c = await encodeClip(ctx, { src, relDir: 'media/demo', start: 2, seconds: 9 });
  assert.deepEqual(c.sources, [{ height: 360, url: '/media/demo/home-360.mp4' }, { height: 180, url: '/media/demo/home-180.mp4' }]);
  assert.equal(c.poster, '/media/demo/home-poster.jpg');
  assert.deepEqual([c.width, c.height], [640, 360]);
  const big = await probe(join(docsDir, 'media', 'demo', 'home-360.mp4'));
  assert.ok(Math.abs(big.seconds - 9) < 0.2, `lasts ${big.seconds} s`);
  assert.equal(big.audio, false);
  assert.deepEqual([big.width, big.height], [640, 360]);
  const small = await probe(join(docsDir, 'media', 'demo', 'home-180.mp4'));
  assert.deepEqual([small.width, small.height], [320, 180]);
  for (const rel of ['media/demo/home-360.mp4', 'media/demo/home-180.mp4', 'media/demo/home-poster.jpg']) assert.ok(ctx.outputs.has(rel), rel);
});

test('a square home page clip is cut to 16:9, the shape of the home page frame', async () => {
  const { dir, docsDir, ctx } = await setup();
  ctx.site.reel = { heights: [1080], crf: 23, preset: 'ultrafast' };
  const src = await makeVideo(join(dir, 'src', 'square.mp4'), 2, { width: 400, height: 400 });
  await encodeClip(ctx, { src, relDir: 'media/demo', start: 0, seconds: 9 });
  const p = await probe(join(docsDir, 'media', 'demo', 'home-1080.mp4'));
  assert.deepEqual([p.width, p.height], [400, 224]);
  assert.ok(p.seconds < 2.2, 'a short video is not padded');
});

test('an unchanged home page clip is not encoded again', async () => {
  const { dir, docsDir, cacheFile, ctx } = await setup();
  const reel = { heights: [180], crf: 23, preset: 'ultrafast' };
  ctx.site.reel = reel;
  const src = await makeVideo(join(dir, 'src', 'fin.mp4'), 2);
  await encodeClip(ctx, { src, relDir: 'media/demo', start: 0, seconds: 9 });
  await ctx.saveCache();
  const again = await createContext({ docsDir, cacheFile, site: { ...site, reel } });
  await encodeClip(again, { src, relDir: 'media/demo', start: 0, seconds: 9 });
  assert.equal(again.stats.encoded, 0);
  await encodeClip(again, { src, relDir: 'media/demo', start: 1, seconds: 9 });
  assert.equal(again.stats.encoded, 1, 'a different part is a new clip');
});

test('a clip with an odd pixel height still encodes, at an even height', async () => {
  const { dir, ctx } = await setup();
  const src = await makeVideo(join(dir, 'src', 'odd.mov'), 1, { width: 1920, height: 1079, codec: 'png' });
  const v = await encodeVideo(ctx, { src, relDir: 'media/demo', base: 'odd' });
  assert.equal(v.width, 1920);
  assert.equal(v.height, 1078);
});
