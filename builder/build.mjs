// Builds the whole site into docs/ from the project folders next to _site.
// Usage: node builder/build.mjs   (or double-click build.bat)
import { mkdir, writeFile, readFile, readdir, copyFile, stat } from 'node:fs/promises';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { loadSite, scanProjects, readBio } from './lib/projects.mjs';
import { createContext } from './lib/context.mjs';
import { makeImageSet, makeOgImage } from './lib/images.mjs';
import { encodeVideo, encodeClip } from './lib/video.mjs';
import { reelChoice } from './lib/reel.mjs';
import { prune } from './lib/prune.mjs';
import { loadLogos } from './lib/logos.mjs';
import { fileBase } from './lib/text.mjs';
import { homePage } from './templates/home.mjs';
import { projectPage } from './templates/project.mjs';
import { projectsPage } from './templates/projects.mjs';
import { resumePage } from './templates/resume.mjs';
import { contactPage } from './templates/contact.mjs';
import { notFoundPage } from './templates/notfound.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(HERE, 'assets');
const require = createRequire(import.meta.url);
const WARN_BYTES = 700 * 1024 * 1024;
const MAX_BYTES = 950 * 1024 * 1024;
// css: which stylesheet of the package to ship (Archivo's wdth.css carries the wide cuts).
const FONTS = [
  { pkg: '@fontsource-variable/inter', dir: 'inter' },
  { pkg: '@fontsource-variable/archivo', dir: 'archivo', css: 'wdth.css' },
  { pkg: '@fontsource/ibm-plex-mono', dir: 'ibm-plex-mono' },
  { pkg: '@fontsource/ibm-plex-mono', dir: 'ibm-plex-mono-700', css: '700.css' }, // the Projects filter pills
];

async function listFiles(dir, prefix = '') {
  const out = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${d.name}` : d.name;
    if (d.isDirectory()) out.push(...await listFiles(join(dir, d.name), rel));
    else out.push(rel);
  }
  return out;
}

export async function build({ sourceRoot = '..', siteDir = '.', log = console.log } = {}) {
  sourceRoot = resolve(sourceRoot);
  siteDir = resolve(siteDir);
  const docsDir = join(siteDir, 'docs');
  const site = await loadSite();
  const bio = await readBio(join(sourceRoot, 'Bio.docx'), site);
  const projects = await scanProjects(sourceRoot, site);
  const ctx = await createContext({ docsDir, cacheFile: join(siteDir, '.cache', 'media.json'), site });
  const warnings = [];

  const put = async (rel, content) => {
    const abs = ctx.abs(rel);
    await mkdir(dirname(abs), { recursive: true });
    await writeFile(abs, content);
    ctx.outputs.add(rel);
  };
  const copy = async (from, rel) => {
    await mkdir(dirname(ctx.abs(rel)), { recursive: true });
    await copyFile(from, ctx.abs(rel));
    ctx.outputs.add(rel);
  };

  // Media, one project at a time. Every published picture and video carries her name
  // ("01-still-anna-maslenko-1920.avif"), so image search ties them to her (2026-12-11).
  const named = (base) => `${base}-${fileBase(bio.name)}`;
  const built = [];
  for (const p of projects) {
    log(`${p.title}`);
    const relDir = `media/${p.slug}`;
    const thumb = await makeImageSet(ctx, { src: p.thumbnail, relDir, base: named('thumb'), widths: site.images.thumbWidths, full: false, wide: true });
    const og = await makeOgImage(ctx, { src: p.thumbnail, relDir, base: named('og') });
    const assets = [];
    for (const m of p.media) {
      const base = named(fileBase(basename(m.src)));
      if (m.kind === 'video') {
        log(`  video ${basename(m.src)}`);
        assets.push({ kind: 'video', video: await encodeVideo(ctx, { src: m.src, relDir, base }), caption: m.caption });
      } else {
        assets.push({ kind: 'image', set: await makeImageSet(ctx, { src: m.src, relDir, base, widths: site.images.stillWidths, full: true }), caption: m.caption });
      }
    }
    // The home page clip: a short, silent part of one video, or a still (its page-width versions).
    const choice = reelChoice(site, p);
    if (choice.warning) warnings.push(choice.warning);
    let clip = { kind: 'image' };
    if (choice.kind === 'image' && choice.src) {
      clip = { kind: 'image', set: assets[p.media.findIndex((m) => m.src === choice.src)].set };
    } else if (choice.kind === 'video') {
      log(`  home clip from ${basename(choice.src)}`);
      clip = { kind: 'video', content: choice.content, ...await encodeClip(ctx, { src: choice.src, relDir, start: choice.start, seconds: choice.seconds, base: named('home') }) };
    }
    built.push({ project: p, thumb, og, assets, clip });
  }

  // Pages.
  const homeOg = built[0]?.og || '/assets/apple-touch-icon.png';
  await put('index.html', homePage({ site, bio, tiles: built, ogImage: homeOg }));
  await put('projects/index.html', projectsPage({ site, bio, tiles: built, ogImage: homeOg }));
  const logos = await loadLogos(join(HERE, 'logos'), site.software);
  await put('resume/index.html', resumePage({ site, bio, ogImage: homeOg, logos }));
  await put('contact/index.html', contactPage({ site, bio, ogImage: homeOg }));
  await put('404.html', notFoundPage({ site, bio, ogImage: homeOg }));
  for (let i = 0; i < built.length; i++) {
    const b = built[i];
    await put(`projects/${b.project.slug}/index.html`, projectPage({
      site, bio, project: b.project, assets: b.assets, ogImage: b.og,
      prev: built[i - 1]?.project || null, next: built[i + 1]?.project || null,
    }));
  }

  // Static assets, self-hosted fonts, icons.
  for (const rel of await listFiles(ASSETS)) await copy(join(ASSETS, ...rel.split('/')), `assets/${rel}`);
  for (const font of FONTS) {
    const fontCssPath = require.resolve(`${font.pkg}/${font.css || 'index.css'}`);
    const fontCss = await readFile(fontCssPath, 'utf8');
    await put(`assets/fonts/${font.dir}/index.css`, fontCss);
    for (const m of new Set([...fontCss.matchAll(/url\(\.\/files\/([^)]+)\)/g)].map((x) => x[1]))) {
      await copy(join(dirname(fontCssPath), 'files', m), `assets/fonts/${font.dir}/files/${m}`);
    }
  }
  const svg = await readFile(join(ASSETS, 'favicon.svg'));
  await put('assets/favicon-32.png', await sharp(svg, { density: 300 }).resize(32, 32).png().toBuffer());
  await put('assets/apple-touch-icon.png', await sharp(svg, { density: 600 }).resize(180, 180).png().toBuffer());

  // Publishing files.
  const urls = ['/', '/projects/', '/resume/', '/contact/', ...built.map((b) => `/projects/${b.project.slug}/`)];
  await put('CNAME', `${site.domain}\n`);
  await put('.nojekyll', '');
  await put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.siteUrl}/sitemap.xml\n`);
  await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${site.siteUrl}${u}</loc></url>`).join('\n')}\n</urlset>\n`);

  const pruned = await prune(docsDir, ctx.outputs);
  await ctx.saveCache();

  let totalBytes = 0;
  for (const rel of ctx.outputs) totalBytes += (await stat(ctx.abs(rel))).size;
  if (totalBytes > MAX_BYTES) throw new Error(`The site is ${(totalBytes / 1048576).toFixed(0)} MB, over the 950 MB limit. Raise "crf" in builder/site.json.`);
  if (totalBytes > WARN_BYTES) warnings.push(`The site is ${(totalBytes / 1048576).toFixed(0)} MB, over the 700 MB target.`);

  return { projects: projects.length, written: ctx.outputs.size, encoded: ctx.stats.encoded, pruned, totalBytes, warnings };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const siteDir = resolve(HERE, '..');
  const started = Date.now();
  try {
    const r = await build({ sourceRoot: resolve(siteDir, '..'), siteDir });
    console.log(`\nDone in ${((Date.now() - started) / 1000).toFixed(0)} s: ${r.projects} projects, ${r.written} files, ${r.encoded} newly encoded, ${r.pruned.length} old files removed, ${(r.totalBytes / 1048576).toFixed(0)} MB total.`);
    for (const w of r.warnings) console.log(`Warning: ${w}`);
  } catch (err) {
    console.error(`\nBuild stopped: ${err.message}`);
    process.exit(1);
  }
}
