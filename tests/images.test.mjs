import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { stat, readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { createContext } from '../builder/lib/context.mjs';
import { makeImageSet, makeOgImage, wideCrop } from '../builder/lib/images.mjs';
import { loadSite } from '../builder/lib/projects.mjs';
import { makePng, tmpDir } from './helpers.mjs';

const site = await loadSite();

async function setup() {
  const dir = await tmpDir();
  const docsDir = join(dir, 'docs');
  const ctx = await createContext({ docsDir, cacheFile: join(dir, '.cache', 'media.json'), site });
  return { dir, docsDir, ctx };
}

test('makeImageSet writes AVIF and JPEG sizes plus a full-size JPEG', async () => {
  const { dir, docsDir, ctx } = await setup();
  const src = await makePng(join(dir, 'src', '03_Still.png'), 3000, 2000);
  const set = await makeImageSet(ctx, { src, relDir: 'media/demo', base: '03-still', widths: [1280, 1920, 2560], full: true });
  assert.equal(set.width, 3000);
  assert.equal(set.height, 2000);
  assert.deepEqual(set.avif.map((v) => v.w), [1280, 1920, 2560]);
  assert.deepEqual(set.jpg.map((v) => v.w), [1280, 1920, 2560]);
  assert.equal(set.avif[0].url, '/media/demo/03-still-1280.avif');
  assert.equal(set.full, '/media/demo/03-still-full.jpg');
  const files = (await readdir(join(docsDir, 'media', 'demo'))).sort();
  assert.equal(files.length, 7);
  assert.equal((await sharp(join(docsDir, 'media', 'demo', '03-still-1920.jpg')).metadata()).width, 1920);
  assert.equal((await sharp(join(docsDir, 'media', 'demo', '03-still-full.jpg')).metadata()).width, 3000);
  assert.equal(ctx.outputs.size, 7);
  assert.ok(ctx.outputs.has('media/demo/03-still-full.jpg'));
});

test('an unchanged source is not encoded again', async () => {
  const { dir, docsDir, ctx } = await setup();
  const src = await makePng(join(dir, 'src', 'a.png'), 1400, 800);
  await makeImageSet(ctx, { src, relDir: 'media/demo', base: 'a', widths: [1280], full: false });
  await ctx.saveCache();
  const file = join(docsDir, 'media', 'demo', 'a-1280.avif');
  const before = (await stat(file)).mtimeMs;
  const again = await createContext({ docsDir, cacheFile: join(dir, '.cache', 'media.json'), site });
  await new Promise((r) => setTimeout(r, 30));
  await makeImageSet(again, { src, relDir: 'media/demo', base: 'a', widths: [1280], full: false });
  assert.equal((await stat(file)).mtimeMs, before);
  assert.ok(again.outputs.has('media/demo/a-1280.avif'), 'cached files still count as outputs');
});

test('a small source keeps its own width', async () => {
  const { dir, ctx } = await setup();
  const src = await makePng(join(dir, 'src', 'small.png'), 500, 300);
  const set = await makeImageSet(ctx, { src, relDir: 'media/demo', base: 'small', widths: [1280], full: false });
  assert.deepEqual(set.jpg.map((v) => v.w), [500]);
  assert.equal(set.full, null);
});

test('makeOgImage makes a 1200x630 share image', async () => {
  const { dir, docsDir, ctx } = await setup();
  const src = await makePng(join(dir, 'src', 'thumb.png'), 1500, 1500);
  const url = await makeOgImage(ctx, { src, relDir: 'media/demo' });
  assert.equal(url, '/media/demo/og.jpg');
  const meta = await sharp(join(docsDir, 'media', 'demo', 'og.jpg')).metadata();
  assert.deepEqual([meta.width, meta.height], [1200, 630]);
});

// A square like Anna's thumbnails: dark, with a white "logo" band from 72% down.
async function squareWithLogo(path) {
  const { mkdir } = await import('node:fs/promises');
  const { dirname } = await import('node:path');
  await mkdir(dirname(path), { recursive: true });
  await sharp({ create: { width: 1500, height: 1500, channels: 3, background: '#141414' } })
    .composite([{ input: { create: { width: 1500, height: 420, channels: 3, background: '#ffffff' } }, top: 1080, left: 0 }])
    .png().toFile(path);
  return path;
}
const bottomRowMean = async (file) => {
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  let sum = 0;
  for (let x = 0; x < info.width; x++) sum += data[(info.height - 1) * info.width + x];
  return sum / info.width;
};

test('wideCrop: squares end at 69% height, 16:9 stays whole, very wide is centred', () => {
  assert.deepEqual(wideCrop(1500, 1500), { left: 0, top: 191, width: 1500, height: 844 });
  assert.equal(wideCrop(3840, 2160), null);
  assert.deepEqual(wideCrop(7680, 2160), { left: 1920, top: 0, width: 3840, height: 2160 });
});

test('makeImageSet with wide: true crops a square thumbnail to 16:9 above the logo', async () => {
  const { dir, docsDir, ctx } = await setup();
  const src = await squareWithLogo(join(dir, 'src', '00_Thumbnail.png'));
  const set = await makeImageSet(ctx, { src, relDir: 'media/demo', base: 'thumb', widths: [640, 1280], full: false, wide: true });
  assert.deepEqual([set.width, set.height], [1500, 844]);
  const file = join(docsDir, 'media', 'demo', 'thumb-640.jpg');
  assert.deepEqual(Object.values((({ width, height }) => ({ width, height }))(await sharp(file).metadata())), [640, 360]);
  assert.ok(await bottomRowMean(file) < 40, 'no logo in the crop');
});

test('makeOgImage uses the same logo-free crop', async () => {
  const { dir, docsDir, ctx } = await setup();
  const src = await squareWithLogo(join(dir, 'src', '00_Thumbnail.png'));
  await makeOgImage(ctx, { src, relDir: 'media/demo' });
  assert.ok(await bottomRowMean(join(docsDir, 'media', 'demo', 'og.jpg')) < 40, 'no logo in the share image');
});
