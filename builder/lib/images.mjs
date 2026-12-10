// Web copies of thumbnails and stills: AVIF with a JPEG fallback, never the source PNG.
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import sharp from 'sharp';
import { sourceKey } from './context.mjs';

// Anna's square thumbnails carry the Unreal logo from about 72% down,
// so a 16:9 window cut from a taller image ends at 69% of its height.
const WINDOW_BOTTOM = 0.69;

/** The 16:9 region to cut from an image, or null when it is 16:9 already. */
export function wideCrop(width, height) {
  const target = 16 / 9;
  if (Math.abs(width / height - target) < 0.01) return null;
  if (width / height < target) {
    const h = Math.round((width * 9) / 16);
    const top = Math.min(Math.max(0, Math.round(height * WINDOW_BOTTOM) - h), height - h);
    return { left: 0, top, width, height: h };
  }
  const w = Math.round((height * 16) / 9);
  return { left: Math.round((width - w) / 2), top: 0, width: w, height };
}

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

/** wide: true cuts the logo-free 16:9 window first (thumbnails). */
export async function makeImageSet(ctx, { src, relDir, base, widths, full, wide = false }) {
  const meta = await sharp(src).metadata();
  const crop = wide ? wideCrop(meta.width, meta.height) : null;
  const width = crop ? crop.width : meta.width;
  const height = crop ? crop.height : meta.height;
  const open = () => (crop ? sharp(src).extract(crop) : sharp(src));
  let sizes = widths.filter((w) => w <= width);
  if (sizes.length === 0) sizes = [width];
  const set = { width, height, avif: [], jpg: [], full: null };
  for (const format of ['avif', 'jpg']) {
    const encode = encoder(ctx, format);
    for (const w of sizes) {
      const rel = `${relDir}/${base}-${w}.${format}`;
      const key = await sourceKey(src, { w, format, q: ctx.site.images, crop });
      const url = await write(ctx, rel, key, (out) => encode(open().resize({ width: w, withoutEnlargement: true })).toFile(out));
      set[format].push({ w, url });
    }
  }
  if (full) {
    const rel = `${relDir}/${base}-full.jpg`;
    const key = await sourceKey(src, { full: true, q: ctx.site.images, crop });
    set.full = await write(ctx, rel, key, (out) => encoder(ctx, 'jpg')(open()).toFile(out));
  }
  return set;
}

/** 1200x630 share image from the same logo-free 16:9 window. */
export async function makeOgImage(ctx, { src, relDir, base = 'og' }) {
  const rel = `${relDir}/${base}.jpg`;
  const key = await sourceKey(src, { og: [1200, 630], v: 2 });
  const { width, height } = await sharp(src).metadata();
  const crop = wideCrop(width, height);
  return write(ctx, rel, key, (out) =>
    (crop ? sharp(src).extract(crop) : sharp(src)).resize({ width: 1200, height: 630, fit: 'cover', position: 'centre' })
      .flatten({ background: '#000000' }).jpeg({ quality: 85, mozjpeg: true }).toFile(out));
}
