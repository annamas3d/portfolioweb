import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFile, readdir, access, rename } from 'node:fs/promises';
import sharp from 'sharp';
import { build } from '../builder/build.mjs';
import { makeDocx, infoParagraphs, makePng, makeVideo, tmpDir } from './helpers.mjs';

const exists = (p) => access(p).then(() => true, () => false);

async function fixture() {
  const root = await tmpDir();
  const siteDir = join(root, '_site');
  await makeDocx(join(root, 'Bio.docx'), [['##Name', 'Anna Maslenko', '##Work Title', 'Real-Time & Cinematic Lighting Artist', '##Professional Summary', 'Bio text.']]);
  await makeDocx(join(root, '01_Alpha_One', 'Info.docx'), infoParagraphs({ title: 'Alpha One', categories: 'Lighting' }));
  await makePng(join(root, '01_Alpha_One', 'Content', '00_Thumbnail.png'), 400, 400);
  await makePng(join(root, '01_Alpha_One', 'Content', '01_Still.png'), 800, 450);
  await makeDocx(join(root, '02_Beta_Two', 'Info.docx'), infoParagraphs({ title: 'Beta Two', categories: 'Cinematics, Environment Art' }));
  await makePng(join(root, '02_Beta_Two', 'Content', '00_Thumbnail.png'), 640, 360);
  await makeVideo(join(root, '02_Beta_Two', 'Content', '01_FinVid.mp4'), 2, { width: 320, height: 180 });
  return { root, siteDir, docs: join(siteDir, 'docs') };
}

test('build writes every page, the publishing files and a sitemap; then prunes a deactivated project', async () => {
  const { root, siteDir, docs } = await fixture();
  const report = await build({ sourceRoot: root, siteDir, log: () => {} });
  assert.equal(report.projects, 2);
  for (const rel of ['index.html', 'projects/index.html', 'resume/index.html', 'contact/index.html', 'projects/alpha-one/index.html', 'projects/beta-two/index.html', '404.html', '.nojekyll', 'robots.txt', 'assets/css/site.css', 'assets/js/filter.js', 'assets/js/lightbox.js', 'assets/js/project.js', 'assets/js/mail.js','assets/fonts/inter/index.css', 'assets/fonts/archivo/index.css', 'assets/fonts/ibm-plex-mono/index.css', 'assets/favicon-32.png', 'assets/apple-touch-icon.png', 'media/beta-two/01-finvid-anna-maslenko.mp4', 'media/alpha-one/og-anna-maslenko.jpg']) {
    assert.ok(await exists(join(docs, ...rel.split('/'))), `missing ${rel}`);
  }
  assert.equal(await exists(join(docs, 'about', 'index.html')), false, 'About became Resume');
  const pages = (await readdir(docs, { recursive: true })).filter((f) => f.endsWith('.html'));
  assert.ok(pages.length >= 7);
  for (const rel of pages) {
    const html = (await readFile(join(docs, rel), 'utf8')).replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n));
    assert.doesNotMatch(html, /maslenko3d|gmail/, `${rel} still has the old email`);
    assert.doesNotMatch(html, /anna@annamaslenko\.com|mailto:/, `${rel} has no email address in it`);
    assert.match(html, /data-mail="moc\.oknelsamanna@anna"/, `${rel} footer email icon`);
  }
  assert.equal((await readFile(join(docs, 'CNAME'), 'utf8')).trim(), 'annamaslenko.com');
  const sitemap = await readFile(join(docs, 'sitemap.xml'), 'utf8');
  assert.equal((sitemap.match(/<loc>/g) || []).length, 6);
  const home = await readFile(join(docs, 'index.html'), 'utf8');
  assert.ok(home.indexOf('Beta Two') < home.indexOf('Alpha One'), 'newest first');
  assert.match(home, /data-src="\/media\/beta-two\/home-anna-maslenko-1080\.mp4" data-src-small="\/media\/beta-two\/home-anna-maslenko-720\.mp4"/, 'the home page plays a short clip of each video project');
  assert.match(home, /data-href="\/projects\/alpha-one\/"[^>]*><picture><source type="image\/avif" srcset="\/media\/alpha-one\/01-still-anna-maslenko-/, 'and the first still of a project without video');
  for (const rel of ['media/beta-two/home-anna-maslenko-1080.mp4', 'media/beta-two/home-anna-maslenko-720.mp4', 'media/beta-two/home-anna-maslenko-poster.jpg', 'assets/js/stage.js']) {
    assert.ok(await exists(join(docs, ...rel.split('/'))), `missing ${rel}`);
  }
  // Her name in every published picture and video name, so image search ties them to her (2026-12-11).
  const media = (await readdir(join(docs, 'media'), { recursive: true })).filter((f) => /\.(avif|jpg|mp4)$/.test(f));
  assert.ok(media.length > 10);
  for (const f of media) assert.match(f, /-anna-maslenko[-.]/, `${f} has her name`);
  assert.match(await readFile(join(docs, 'projects', 'alpha-one', 'index.html'), 'utf8'), /alt="Alpha One by Anna Maslenko, image 1"/);
  assert.match(await readFile(join(docs, 'projects', 'index.html'), 'utf8'), /alt="Alpha One by Anna Maslenko"/);
  assert.match(await readFile(join(docs, 'projects', 'index.html'), 'utf8'), /<a class="tile" href="\/projects\/beta-two\/"/, 'the grid is on Projects');
  assert.match(await readFile(join(docs, 'assets', 'fonts', 'ibm-plex-mono-700', 'index.css'), 'utf8'), /font-weight: 700/, 'bold mono ships');
  assert.match(await readFile(join(docs, 'resume', 'index.html'), 'utf8'), /<li class="logo has-tip"><svg aria-hidden="true"[^]*?<\/svg><span class="tip">Unreal Engine<\/span><\/li>/, 'software logos come from builder/logos');
  const thumb = await sharp(join(docs, 'media', 'alpha-one', 'thumb-anna-maslenko-400.jpg')).metadata();
  assert.deepEqual([thumb.width, thumb.height], [400, 225], 'square thumbnails become 16:9');
  assert.match(await readFile(join(docs, 'assets', 'fonts', 'archivo', 'index.css'), 'utf8'), /font-stretch: 62% 125%/, 'Archivo ships its wide range');
  for (const font of ['inter', 'archivo', 'ibm-plex-mono', 'ibm-plex-mono-700']) {
    const fontCss = await readFile(join(docs, 'assets', 'fonts', font, 'index.css'), 'utf8');
    for (const m of fontCss.matchAll(/url\(\.\/files\/([^)]+)\)/g)) assert.ok(await exists(join(docs, 'assets', 'fonts', font, 'files', m[1])), `font file ${font}/${m[1]}`);
  }

  await rename(join(root, '01_Alpha_One'), join(root, '01_Alpha_One_NotActive'));
  const second = await build({ sourceRoot: root, siteDir, log: () => {} });
  assert.equal(second.projects, 1);
  assert.equal(second.encoded, 0, 'nothing re-encoded for the unchanged project');
  assert.equal(await exists(join(docs, 'projects', 'alpha-one')), false);
  assert.equal(await exists(join(docs, 'media', 'alpha-one')), false);
  assert.ok(second.pruned.includes('projects/alpha-one/index.html'));
  assert.equal(((await readFile(join(docs, 'sitemap.xml'), 'utf8')).match(/<loc>/g) || []).length, 5);
  assert.doesNotMatch(await readFile(join(docs, 'index.html'), 'utf8'), /Alpha One/);
});
