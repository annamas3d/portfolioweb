import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../builder/lib/projects.mjs';
import { homePage } from '../builder/templates/home.mjs';
import { projectsPage } from '../builder/templates/projects.mjs';
import { projectPage } from '../builder/templates/project.mjs';
import { resumePage } from '../builder/templates/resume.mjs';
import { contactPage } from '../builder/templates/contact.mjs';
import { notFoundPage } from '../builder/templates/notfound.mjs';

const site = await loadSite();
const bio = { name: 'Anna Maslenko', title: 'Real-Time & Cinematic Lighting Artist', summaryHtml: '<p>Bio.</p>', summaryText: 'Bio.' };
const og = '/media/x/og.jpg';
const decode = (html) => html.replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n));

const set = (slug, base, w, h) => ({
  width: w, height: h,
  avif: [640, 1280].map((x) => ({ w: x, url: `/media/${slug}/${base}-${x}.avif` })),
  jpg: [640, 1280].map((x) => ({ w: x, url: `/media/${slug}/${base}-${x}.jpg` })),
  full: `/media/${slug}/${base}-full.jpg`,
});
const project = (n, extra = {}) => ({
  number: n, folder: `0${n}_P`, slug: `p-${n}`, title: `Project ${n}`, descriptionHtml: '<p>Desc.</p>', descriptionText: 'Desc.', summary: 'Desc.',
  software: ['Unreal Engine', 'DaVinci Resolve'], categories: ['cinematics', 'lighting'], ...extra,
});
const tile = (n) => ({ project: project(n), thumb: set(`p-${n}`, 'thumb', 1500, 844) });
const video = (base) => ({ url: `/media/p/${base}.mp4`, poster: `/media/p/${base}-poster.jpg`, width: 2560, height: 1440, bytes: 1 });

test('home: filter links in the agreed order', () => {
  const html = homePage({ site, bio, tiles: [], ogImage: og });
  const labels = [...html.matchAll(/<nav class="filter"[\s\S]*?<\/nav>/g)][0][0].match(/>([^<]+)<\/a>/g).map((s) => s.slice(1, -4));
  assert.deepEqual(labels, ['All', 'Cinematics', 'Lighting', 'Environment Art']);
  assert.match(html, /href="#all"/);
  assert.match(html, /href="#environment-art"/);
});

test('home: no availability line (Anna removed it; it stays on Contact)', () => {
  const html = homePage({ site, bio, tiles: [], ogImage: og });
  assert.doesNotMatch(html, /Open to full-time roles/);
  assert.doesNotMatch(html, /class="intro"/);
  assert.match(contactPage({ site, bio, ogImage: og }), /Open to full-time roles/);
});

test('home: a tile links to its project, with the title and categories under the image', () => {
  const html = homePage({ site, bio, tiles: [tile(1)], ogImage: og });
  assert.match(html, /<a class="tile" href="\/projects\/p-1\/" data-categories="cinematics lighting">/);
  assert.match(html, /<source type="image\/avif" srcset="\/media\/p-1\/thumb-640\.avif 640w, \/media\/p-1\/thumb-1280\.avif 1280w"/);
  assert.match(html, /<img [^>]*width="1500" height="844"[^>]*alt="Project 1"/);
  assert.match(html, /<\/picture><span class="tile-title">Project 1<\/span><span class="tile-cats">Cinematics · Lighting<\/span><\/a>/);
  assert.doesNotMatch(html, /style="--a/);
  assert.match(html, /<script src="\/assets\/js\/filter\.js" defer><\/script>/);
});

test('home: the first six tiles load at once, the rest lazily', () => {
  const tiles = Array.from({ length: 8 }, (_, i) => tile(i + 1));
  const imgs = homePage({ site, bio, tiles, ogImage: og }).match(/<img [^>]*>/g);
  assert.equal(imgs.length, 8);
  imgs.slice(0, 6).forEach((t) => assert.match(t, /loading="eager"/));
  imgs.slice(6).forEach((t) => assert.match(t, /loading="lazy"/));
});

test('projects page: one row per project, newest first, each a single link', () => {
  const html = projectsPage({ site, bio, tiles: [tile(8), tile(7)], ogImage: og });
  assert.match(html, /<title>Projects \| Anna Maslenko<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/annamaslenko\.com\/projects\/">/);
  assert.match(html, /<a href="\/projects\/" aria-current="page">Projects<\/a>/);
  assert.match(html, /<h1>Projects<\/h1>/);
  const rows = html.match(/<li><a class="row" href="\/projects\/(p-\d)\/">/g);
  assert.deepEqual(rows.map((r) => r.match(/p-\d/)[0]), ['p-8', 'p-7']);
  assert.match(html, /<h2>Project 8<\/h2><p class="cats">Cinematics · Lighting<\/p><p class="summary">Desc\.<\/p>/);
  assert.equal((html.match(/<picture>/g) || []).length, 2);
});

test('project: the first media comes first, then title, categories, short description, breakdown, tags, the rest, nav', () => {
  const assets = [
    { kind: 'video', video: video('01-video-fin'), caption: null },
    { kind: 'video', video: video('02-beforeafter'), caption: 'Before / After' },
    { kind: 'image', set: set('p', '03-still', 3840, 2160), caption: null },
  ];
  const p = project(6, { descriptionHtml: '<p>Short.</p>\n<p>Longer breakdown.</p>\n<ol><li>Step</li></ol>' });
  const html = projectPage({ site, bio, project: p, assets, prev: null, next: project(5), ogImage: og });
  const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, `missing ${s}`); return i; };
  const order = [at('01-video-fin.mp4'), at('<h1>Project 6</h1>'), at('<p class="cats">Cinematics · Lighting</p>'), at('<p class="lead">Short.</p>'),
    at('<div class="breakdown"><p>Longer breakdown.</p>'), at('<ul class="software">'), at('02-beforeafter.mp4'), at('03-still-full.jpg'), at('class="project-nav"')];
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  const videos = html.match(/<video [^>]*>/g);
  assert.equal(videos.length, 2);
  assert.match(videos[0], /autoplay muted loop playsinline/);
  assert.doesNotMatch(videos[1], /autoplay/);
  videos.forEach((v) => { assert.match(v, /controls/); assert.match(v, /poster="/); assert.match(v, /width="2560" height="1440"/); });
  assert.match(html, /<figcaption>Before \/ After<\/figcaption>/);
  assert.match(html, /<a class="zoom" href="\/media\/p\/03-still-full\.jpg"/);
  assert.match(html, /<ul class="software"><li>Unreal Engine<\/li><li>DaVinci Resolve<\/li><\/ul>/);
  assert.match(html, /<script src="\/assets\/js\/lightbox\.js" defer><\/script>/);
});

test('project: a description that is one paragraph has no breakdown block', () => {
  const html = projectPage({ site, bio, project: project(4), assets: [{ kind: 'image', set: set('p-4', 'thumbnail-week1', 1500, 1500), caption: null }], prev: project(5), next: project(2), ogImage: og });
  assert.match(html, /<p class="lead">Desc\.<\/p>/);
  assert.doesNotMatch(html, /class="breakdown"/);
  assert.equal((html.match(/<picture>/g) || []).length, 1);
  assert.equal((html.match(/<video /g) || []).length, 0);
});

test('project: the newest project has no previous link, but has next and all work', () => {
  const html = projectPage({ site, bio, project: project(8), assets: [{ kind: 'image', set: set('p', 'x', 100, 100), caption: null }], prev: null, next: project(7), ogImage: og });
  assert.doesNotMatch(html, /class="prev"/);
  assert.match(html, /<a class="next" href="\/projects\/p-7\/"/);
  assert.match(html, /href="\/projects\/"[^>]*>All work</);
});

test('layout: menu, titles, canonical, fonts self-hosted, footer with copyright, email and profiles', () => {
  const resume = resumePage({ site, bio, ogImage: og });
  assert.match(resume, /<title>Resume \| Anna Maslenko<\/title>/);
  assert.match(resume, /<link rel="canonical" href="https:\/\/annamaslenko\.com\/resume\/">/);
  assert.match(resume, /<a href="\/resume\/" aria-current="page">Resume<\/a>/);
  assert.match(resume, /<meta property="og:image" content="https:\/\/annamaslenko\.com\/media\/x\/og\.jpg">/);
  const home = homePage({ site, bio, tiles: [], ogImage: og });
  assert.match(home, /<title>Anna Maslenko \| Real-Time &amp; Cinematic Lighting Artist<\/title>/);
  const menu = home.match(/<nav class="main-nav"[\s\S]*?<\/nav>/)[0].match(/>([^<]+)<\/a>/g).map((s) => s.slice(1, -4));
  assert.deepEqual(menu, ['Home', 'Projects', 'Resume', 'Contact']);
  assert.match(home, /<a href="\/" aria-current="page">Home<\/a>/);
  const pages = [resume, home, projectsPage({ site, bio, tiles: [tile(1)], ogImage: og }), contactPage({ site, bio, ogImage: og }), notFoundPage({ site, bio, ogImage: og })];
  for (const p of pages) {
    assert.doesNotMatch(p, /fonts\.googleapis|google-analytics|googletagmanager/);
    assert.match(p, /<link rel="stylesheet" href="\/assets\/fonts\/inter\/index\.css">/);
    assert.match(p, /<link rel="stylesheet" href="\/assets\/fonts\/archivo\/index\.css">/);
    assert.match(p, /<link rel="stylesheet" href="\/assets\/fonts\/ibm-plex-mono\/index\.css">/);
    assert.doesNotMatch(p, /instrument-serif/);
    assert.match(p, /<meta name="theme-color" content="#0f0f10">/);
    assert.match(p, /<html lang="en">/);
    const footer = p.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0];
    assert.ok(decode(footer).includes(`href="mailto:${site.email}">${site.email}</a>`), 'footer shows the email');
    assert.match(footer, new RegExp(`<p class="copyright">© ${new Date().getFullYear()} Anna Maslenko</p>`), 'copyright line with this year');
    assert.ok(footer.includes(`<a href="${site.links.linkedin}" target="_blank" rel="noopener">LinkedIn</a>`), 'LinkedIn link');
    assert.ok(footer.includes(`<a href="${site.links.artstation}" target="_blank" rel="noopener">ArtStation</a>`), 'ArtStation link');
    assert.equal(footer.includes(site.email), false, 'email is entity-encoded');
    assert.doesNotMatch(p, /[–—]/, 'no en or em dashes in the site wording');
  }
});

test('resume: summary, then skills, software and experience', () => {
  const html = resumePage({ site, bio, ogImage: og });
  const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, `missing ${s}`); return i; };
  const order = [at('<p>Bio.</p>'), at('<h2>Skills</h2>'), at('<h2>Software</h2>'), at('<h2>Experience</h2>')];
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(html, /Punctum Images/);
  assert.match(html, /YORD/);
  assert.match(html, /<li>Cinematic Lighting<\/li>/);
  assert.match(html, /<li class="logo-name">Marvelous Designer<\/li>/);
});

test('resume: software shows as logos where there is one, as its name where there is not', () => {
  const svg = '<svg role="img" aria-label="Blender" fill="currentColor" viewBox="0 0 24 24"><title>Blender</title><path d="M1 1"/></svg>';
  const html = resumePage({ site: { ...site, software: ['Blender', 'ZBrush'] }, bio, ogImage: og, logos: { Blender: svg } });
  const list = html.match(/<section><h2>Software<\/h2><ul class="software-logos">([\s\S]*?)<\/ul><\/section>/);
  assert.ok(list, 'software list');
  assert.equal(list[1], `<li class="logo" title="Blender">${svg}</li><li class="logo-name">ZBrush</li>`);
  const noLogos = resumePage({ site: { ...site, software: ['Blender'] }, bio, ogImage: og });
  assert.match(noLogos, /<li class="logo-name">Blender<\/li>/, 'works without any logos');
});

test('resume: each job shows its kinds of work as tags under the company', () => {
  const html = resumePage({ site, bio, ogImage: og });
  const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, `missing ${s}`); return i; };
  const punctumTags = at('<ul class="job-tags"><li>Automotive Visualization</li><li>Product Visualization</li></ul>');
  assert.ok(at('Punctum Images') < punctumTags && punctumTags < at('Sole artist on'), 'under the company, before the description');
  assert.ok(punctumTags < at('Precismo'));
  at('<ul class="job-tags"><li>3D Configurator for Web</li><li>3D Scanning and Optimization</li></ul>');
  at('<ul class="job-tags"><li>VR/AR Experiences for Businesses</li><li>Interactive Installations</li><li>360 Videos</li><li>AR Filters</li><li>Web Configurators</li></ul>');
  const untagged = resumePage({ site: { ...site, experience: [{ ...site.experience[0], tags: undefined }] }, bio, ogImage: og });
  assert.doesNotMatch(untagged, /job-tags/, 'a job without tags gets no empty list');
});

test('contact: the email is a mailto link but not plain text in the page', () => {
  const html = contactPage({ site, bio, ogImage: og });
  assert.equal(html.includes(site.email), false);
  assert.ok(decode(html).includes(`href="mailto:${site.email}"`));
  assert.match(html, new RegExp(site.links.linkedin.replace(/[.?/]/g, '\\$&')));
  assert.match(html, /Open to full-time roles/);
});

test('projects page: the excerpt runs longer than the meta description', () => {
  const long = 'Word '.repeat(80).trim();
  const html = projectsPage({ site, bio, tiles: [{ project: project(3, { descriptionText: long, summary: 'short' }), thumb: set('p-3', 'thumb', 1500, 844) }], ogImage: og });
  const excerpt = html.match(/<p class="summary">([^<]*)<\/p>/)[1];
  assert.ok(excerpt.length > 200 && excerpt.length <= 260, `excerpt length ${excerpt.length}`);
});

test('project: a square or portrait video is marked tall so it fits on screen, a wide one is not', () => {
  const assets = [
    { kind: 'video', video: { ...video('01-finvid'), width: 1440, height: 1440 }, caption: null },
    { kind: 'video', video: video('02-wide'), caption: null },
  ];
  const html = projectPage({ site, bio, project: project(8), assets, prev: null, next: project(7), ogImage: og });
  const figures = html.match(/<figure class="[^"]*">\s*<video[^>]*src="[^"]+"/g);
  assert.equal(figures.length, 2);
  assert.match(figures[0], /class="media-item video tall"/);
  assert.match(figures[1], /class="media-item video"/);
});
