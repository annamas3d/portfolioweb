// Web copies of Anna's videos: H.264 MP4 that plays in every browser, tuned so
// fog and dark gradients survive, plus a poster frame.
import { spawn } from 'node:child_process';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';
import { sourceKey } from './context.mjs';

export const MAX_FILE_BYTES = 95 * 1024 * 1024; // GitHub refuses files over 100 MB

export function ffmpegArgs(src, out, v) {
  return [
    '-y', '-hide_banner', '-i', src,
    '-map', '0:v:0', '-map', '0:a:0?',
    '-c:v', 'libx264', '-preset', v.preset, '-crf', String(v.crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    // Cap the height, not the width: side-by-side before/after clips (3840x1080) keep 1080p per half.
    // H.264 needs an even height: an odd one (1079) loses its last row rather than being rescaled.
    '-vf', `scale=-2:'min(${v.maxHeight},ih)':flags=lanczos,crop=iw:trunc(ih/2)*2:0:0`,
    '-x264-params', 'aq-mode=3',
    '-c:a', 'aac', '-b:a', v.audioBitrate,
    '-movflags', '+faststart',
    out,
  ];
}

export function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let tail = '';
    child.stderr.on('data', (d) => { tail = (tail + d).slice(-8000); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(tail);
      else reject(new Error(`ffmpeg failed (exit ${code}):\n${tail.split(/\r?\n/).slice(-20).join('\n')}`));
    });
  });
}

// A home page clip: just the chosen part, silent, light enough to load while the previous one plays.
// Never taller than 16:9 (the home page frame is always at least that wide), then capped in height.
export function clipArgs(src, out, { start, seconds, height, crf, preset }) {
  return [
    '-y', '-hide_banner', '-ss', String(start), '-i', src, '-t', String(seconds),
    '-map', '0:v:0', '-an',
    '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-vf', `crop=iw:'min(ih,trunc(iw*9/16/2)*2)',scale=-2:'min(${height},ih)':flags=lanczos,crop=iw:trunc(ih/2)*2:0:0`,
    '-x264-params', 'aq-mode=3',
    '-movflags', '+faststart',
    out,
  ];
}

export async function encodeClip(ctx, { src, relDir, start, seconds, base = 'home' }) {
  const r = ctx.site.reel;
  const key = await sourceKey(src, { clip: { start, seconds, heights: r.heights, crf: r.crf, preset: r.preset } });
  const files = r.heights.map((height) => ({ height, rel: `${relDir}/${base}-${height}.mp4` }));
  const posterRel = `${relDir}/${base}-poster.jpg`;
  const poster = ctx.abs(posterRel);

  if (files.some((f) => !ctx.isFresh(f.rel, key)) || !ctx.isFresh(posterRel, key)) {
    for (const f of files) {
      const out = ctx.abs(f.rel);
      await mkdir(dirname(out), { recursive: true });
      const tmp = `${out}.part.mp4`;
      await runFfmpeg(clipArgs(src, tmp, { start, seconds, height: f.height, crf: r.crf, preset: r.preset }));
      await rename(tmp, out);
    }
    ctx.stats.encoded += 1;
    // The poster is the clip's first frame, so nothing jumps when it starts playing.
    const frame = `${poster}.png`;
    await runFfmpeg(['-y', '-hide_banner', '-i', ctx.abs(files[0].rel), '-frames:v', '1', frame]);
    await sharp(frame).jpeg({ quality: 82, mozjpeg: true }).toFile(poster);
    await rm(frame);
  }
  for (const f of files) ctx.record(f.rel, key);
  ctx.record(posterRel, key);
  const { width, height } = await sharp(poster).metadata();
  return { sources: files.map((f) => ({ height: f.height, url: `/${f.rel}` })), poster: `/${posterRel}`, width, height };
}

export async function encodeVideo(ctx, { src, relDir, base }) {
  const v = ctx.site.video;
  const rel = `${relDir}/${base}.mp4`;
  const posterRel = `${relDir}/${base}-poster.jpg`;
  const key = await sourceKey(src, { video: v });
  const out = ctx.abs(rel);
  const poster = ctx.abs(posterRel);

  if (!ctx.isFresh(rel, key) || !ctx.isFresh(posterRel, key)) {
    await mkdir(dirname(out), { recursive: true });
    const tmp = `${out}.part.mp4`;
    await runFfmpeg(ffmpegArgs(src, tmp, v));
    const { size } = await stat(tmp);
    if (size >= MAX_FILE_BYTES) {
      await rm(tmp);
      throw new Error(`${src}: the web copy is ${(size / 1048576).toFixed(0)} MB, over the 95 MB limit. Raise "crf" in builder/site.json by 1–2 and build again.`);
    }
    await rename(tmp, out);
    ctx.stats.encoded += 1;
    const frame = `${poster}.png`;
    await runFfmpeg(['-y', '-hide_banner', '-ss', String(v.posterAt), '-i', out, '-frames:v', '1', frame]);
    // A clip shorter than posterAt yields no frame: fall back to the first one.
    if (!existsSync(frame)) await runFfmpeg(['-y', '-hide_banner', '-i', out, '-frames:v', '1', frame]);
    await sharp(frame).jpeg({ quality: 85, mozjpeg: true }).toFile(poster);
    await rm(frame);
  }
  ctx.record(rel, key);
  ctx.record(posterRel, key);
  const { width, height } = await sharp(poster).metadata();
  const { size } = await stat(out);
  return { url: `/${rel}`, poster: `/${posterRel}`, width, height, bytes: size };
}
