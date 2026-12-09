import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { classifyMedia, isThumbnail, captionFor, scanProjects, readBio, loadSite } from '../builder/lib/projects.mjs';
import { makeDocx, infoParagraphs, tmpDir } from './helpers.mjs';

const site = await loadSite();

async function project(root, folder, info, files) {
  if (info) await makeDocx(join(root, folder, 'Info.docx'), info);
  await mkdir(join(root, folder, 'Content'), { recursive: true });
  for (const f of files) await writeFile(join(root, folder, 'Content', f), 'x');
}

test('classifyMedia ignores case and spaces', () => {
  assert.equal(classifyMedia('Still 2.PNG'), 'image');
  assert.equal(classifyMedia('a.MP4'), 'video');
  assert.equal(classifyMedia('03_BeforeAftert.jpg'), 'image');
  assert.equal(classifyMedia('notes.txt'), null);
});

test('captions come from file names', () => {
  assert.equal(captionFor('03_BeforeAftert.jpg'), 'Before / After');
  assert.equal(captionFor('02_BeforeAfter.mp4'), 'Before / After');
  assert.equal(captionFor('02_BreakdownVid.mp4'), 'Breakdown');
  assert.equal(captionFor('02_BreakDown.mp4'), 'Breakdown');
  assert.equal(captionFor('01_Video_Fin.mp4'), null);
  assert.equal(isThumbnail('Thumbnail_Week1.png'), true);
  assert.equal(isThumbnail('01_Still.png'), false);
});

test('scanProjects orders newest first, skips NotActive and maps categories', async () => {
  const root = await tmpDir();
  await project(root, '01_A_One', infoParagraphs({ title: 'One', categories: 'Environment Art, Lighting' }), ['00_Thumbnail.png', '02_Still.png', '01_FinVid.mp4', 'notes.txt']);
  await project(root, '02_B_Two', infoParagraphs({ title: 'Two', categories: 'Cinematics' }), ['00_Thumbnail.png', '01_Video_Fin.mp4']);
  await project(root, '03_C_Three_NotActive', infoParagraphs({ title: 'Three' }), []);
  await mkdir(join(root, '_site'));
  const projects = await scanProjects(root, site);
  assert.deepEqual(projects.map((p) => p.number), [2, 1]);
  const one = projects[1];
  assert.equal(one.slug, 'a-one');
  assert.equal(one.title, 'One');
  assert.deepEqual(one.categories, ['environment-art', 'lighting']);
  assert.ok(one.thumbnail.endsWith('00_Thumbnail.png'));
  assert.deepEqual(one.media.map((m) => [m.kind, m.src.split(/[\\/]/).pop()]), [['video', '01_FinVid.mp4'], ['image', '02_Still.png']]);
  assert.deepEqual(one.software, ['Unreal Engine', 'DaVinci Resolve']);
});

test('a thumbnail-only project shows its thumbnail', async () => {
  const root = await tmpDir();
  await project(root, '04_Dark', infoParagraphs({ title: 'Dark', categories: 'Lighting' }), ['Thumbnail_Week1.png']);
  const [p] = await scanProjects(root, site);
  assert.equal(p.media.length, 1);
  assert.equal(p.media[0].kind, 'image');
  assert.ok(p.media[0].src.endsWith('Thumbnail_Week1.png'));
});

test('without a thumbnail the first image stands in', async () => {
  const root = await tmpDir();
  await project(root, '05_NoThumb', infoParagraphs({ title: 'No thumb', categories: 'Lighting' }), ['01_Still.png', '02_Still.png']);
  const [p] = await scanProjects(root, site);
  assert.ok(p.thumbnail.endsWith('01_Still.png'));
  assert.equal(p.media.length, 2);
});

test('a missing title stops the build and names the folder', async () => {
  const root = await tmpDir();
  await project(root, '01_A_One', infoParagraphs({ title: null, categories: 'Lighting' }), ['00_Thumbnail.png']);
  await assert.rejects(scanProjects(root, site), /01_A_One.*title/i);
});

test('a misspelled category stops the build', async () => {
  const root = await tmpDir();
  await project(root, '01_A_One', infoParagraphs({ title: 'One', categories: 'Lightning' }), ['00_Thumbnail.png']);
  await assert.rejects(scanProjects(root, site), /01_A_One.*unknown category "Lightning"/i);
});

test('a missing Info.docx stops the build', async () => {
  const root = await tmpDir();
  await project(root, '01_A_One', null, ['00_Thumbnail.png']);
  await assert.rejects(scanProjects(root, site), /01_A_One.*Info\.docx/);
});

test('a project with no images at all stops the build', async () => {
  const root = await tmpDir();
  await project(root, '01_A_One', infoParagraphs({ title: 'One', categories: 'Lighting' }), ['01_FinVid.mp4']);
  await assert.rejects(scanProjects(root, site), /01_A_One.*thumbnail/i);
});

test('readBio reads name, title and summary', async () => {
  const file = join(await tmpDir(), 'Bio.docx');
  await makeDocx(file, [
    ['##Name ', 'Anna Maslenko', '', '##Work Title', 'Real-Time & Cinematic Lighting Artist', '', '##Professional Summary', '', 'Based in Prague.'],
    [''],
    ['Mentored by Karim Yasser (Gears of War: E-Day).'],
  ]);
  const bio = await readBio(file, site);
  assert.equal(bio.name, 'Anna Maslenko');
  assert.equal(bio.title, 'Real-Time & Cinematic Lighting Artist');
  assert.match(bio.summaryHtml, /<p>Based in Prague\.<\/p>/);
  assert.match(bio.summaryHtml, /<a href="https:\/\/www\.artstation\.com\/karimyasser1"/);
  assert.match(bio.summaryText, /^Based in Prague\. Mentored by/);
});

test('no active project folders stops the build instead of making an empty site', async () => {
  const root = await tmpDir();
  await project(root, '03_Korek_FutureCity_NotActive', infoParagraphs(), ['00_Thumbnail.png']);
  await assert.rejects(scanProjects(root, site), /No projects to show/);
});
