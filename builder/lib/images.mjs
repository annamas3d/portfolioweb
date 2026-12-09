// Web copies of thumbnails and stills: AVIF with a JPEG fallback, never the source PNG.
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import sharp from 'sharp';
import { sourceKey } from './context.mjs';

async function write(ctx, rel, key, render) {
  if (!ctx.isFresh(rel, key)) {
    await mkdir(dirname(ctx.abs(rel)), { recursive: true });
    await render(ctx.abs(rel));
    ctx.stats.encoded += 1;
  }
  ctx.record(rel, key);
  return `/${rel}`;
}

function encoder(ctx, format) {
  const q = ctx.site.images;
  return format === 'avif'
    ? (img) => img.avif({ quality: q.avifQuality, chromaSubsampling: '4:4:4' })
    : (img) => img.flatten({ background: '#000000' }).jpeg({ quality: q.jpegQuality, mozjpeg: true, chromaSubsampling: '4:4:4' });
}

export async function makeImageSet(ctx, { src, relDir, base, widths, full }) {
  const { width, height } = await sharp(src).metadata();
  let sizes = widths.filter((w) => w <= width);
  if (sizes.length === 0) sizes = [width];
  const set = { width, height, avif: [], jpg: [], full: null };
  for (const format of ['avif', 'jpg']) {
    const encode = encoder(ctx, format);
    for (const w of sizes) {
      const rel = `${relDir}/${base}-${w}.${format}`;
      const key = await sourceKey(src, { w, format, q: ctx.site.images });
      const url = await write(ctx, rel, key, (out) => encode(sharp(src).resize({ width: w, withoutEnlargement: true })).toFile(out));
      set[format].push({ w, url });
    }
  }
  if (full) {
    const rel = `${relDir}/${base}-full.jpg`;
    const key = await sourceKey(src, { full: true, q: ctx.site.images });
    set.full = await write(ctx, rel, key, (out) => encoder(ctx, 'jpg')(sharp(src)).toFile(out));
  }
  return set;
}

export async function makeOgImage(ctx, { src, relDir }) {
  const rel = `${relDir}/og.jpg`;
  const key = await sourceKey(src, { og: [1200, 630], v: 1 });
  return write(ctx, rel, key, (out) =>
    sharp(src).resize({ width: 1200, height: 630, fit: 'cover', position: sharp.strategy.attention })
      .flatten({ background: '#000000' }).jpeg({ quality: 85, mozjpeg: true }).toFile(out));
}
