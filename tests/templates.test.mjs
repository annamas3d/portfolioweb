import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../builder/lib/projects.mjs';
import { homePage } from '../builder/templates/home.mjs';
import { projectPage } from '../builder/templates/project.mjs';
import { aboutPage } from '../builder/templates/about.mjs';
import { contactPage } from '../builder/templates/contact.mjs';
import { notFoundPage } from '../builder/templates/notfound.mjs';

const site = await loadSite();
const bio = { name: 'Anna Maslenko', title: 'Real-Time & Cinematic Lighting Artist', summaryHtml: '<p>Bio.</p>', summaryText: 'Bio.' };
const og = '/media/x/og.jpg';

const set = (slug, base, w, h) => ({
  width: w, height: h,
  avif: [640, 1280].map((x) => ({ w: x, url: `/media/${slug}/${base}-${x}.avif` })),
  jpg: [640, 1280].map((x) => ({ w: x, url: `/media/${slug}/${base}-${x}.jpg` })),
  full: `/media/${slug}/${base}-full.jpg`,
});
const project = (n, extra = {}) => ({
  number: n, folder: `0${n}_P`, slug: `p-${n}`, title: `Project ${n}`, descriptionHtml: '<p>Desc.</p>', summary: 'Desc.',
  software: ['Unreal Engine', 'DaVinci Resolve'], categories: ['cinematics', 'lighting'], ...extra,
});
const video = (base) => ({ url: `/media/p/${base}.mp4`, poster: `/media/p/${base}-poster.jpg`, width: 2560, height: 1440, bytes: 1 });

test('home: filter links in the agreed order', () => {
  const html = homePage({ site, bio, tiles: [], ogImage: og });
  const labels = [...html.matchAll(/<nav class="filter"[\s\S]*?<\/nav>/g)][0][0].match(/>([^<]+)<\/a>/g).map((s) => s.slice(1, -4));
  assert.deepEqual(labels, ['All', 'Cinematics', 'Lighting', 'Environment Art']);
  assert.match(html, /href="#all"/);
  assert.match(html, /href="#environment-art"/);
});

test('home: a tile links to its project with categories and shape', () => {
  const html = homePage({ site, bio, tiles: [{ project: project(1), thumb: set('p-1', 'thumb', 3840, 2160) }], ogImage: og });
  assert.match(html, /<a class="tile" href="\/projects\/p-1\/" data-categories="cinematics lighting" style="--a:1\.778"/);
  assert.match(html, /<source type="image\/avif" srcset="\/media\/p-1\/thumb-640\.avif 640w, \/media\/p-1\/thumb-1280\.avif 1280w"/);
  assert.match(html, /<img [^>]*width="3840" height="2160"[^>]*alt="Project 1"/);
  assert.match(html, /<span class="tile-title">Project 1<\/span>/);
  assert.match(html, /<script src="\/assets\/js\/filter\.js" defer><\/script>/);
});

test('home: the first six tiles load at once, the rest lazily', () => {
  const tiles = Array.from({ length: 8 }, (_, i) => ({ project: project(i + 1), thumb: set(`p-${i + 1}`, 'thumb', 1500, 1500) }));
  const imgs = homePage({ site, bio, tiles, ogImage: og }).match(/<img [^>]*>/g);
  assert.equal(imgs.length, 8);
  imgs.slice(0, 6).forEach((t) => assert.match(t, /loading="eager"/));
  imgs.slice(6).forEach((t) => assert.match(t, /loading="lazy"/));
});

test('project: only the first video autoplays, muted and looping', () => {
  const assets = [
    { kind: 'video', video: video('01-video-fin'), caption: null },
    { kind: 'video', video: video('02-beforeafter'), caption: 'Before / After' },
    { kind: 'image', set: set('p', '03-still', 3840, 2160), caption: null },
  ];
  const html = projectPage({ site, bio, project: project(6), assets, prev: null, next: project(5), ogImage: og });
  const videos = html.match(/<video [^>]*>/g);
  assert.equal(videos.length, 2);
  assert.match(videos[0], /autoplay muted loop playsinline/);
  assert.doesNotMatch(videos[1], /autoplay/);
  videos.forEach((v) => assert.match(v, /controls/) && assert.match(v, /poster="/) && assert.match(v, /width="2560" height="1440"/));
  assert.match(html, /<figcaption>Before \/ After<\/figcaption>/);
  assert.match(html, /<a class="zoom" href="\/media\/p\/03-still-full\.jpg"/);
  assert.match(html, /sizes="\(max-width: 1920px\) 100vw, 1920px"/);
  assert.match(html, /<h1>Project 6<\/h1>/);
  assert.match(html, /<ul class="software"><li>Unreal Engine<\/li><li>DaVinci Resolve<\/li><\/ul>/);
  assert.match(html, /<script src="\/assets\/js\/lightbox\.js" defer><\/script>/);
});

test('project: the newest project has no previous link, but has next and all work', () => {
  const html = projectPage({ site, bio, project: project(8), assets: [{ kind: 'image', set: set('p', 'x', 100, 100), caption: null }], prev: null, next: project(7), ogImage: og });
  assert.doesNotMatch(html, /class="prev"/);
  assert.match(html, /<a class="next" href="\/projects\/p-7\/"/);
  assert.match(html, /href="\/"[^>]*>All work</);
});

test('project: a thumbnail-only project renders one image', () => {
  const html = projectPage({ site, bio, project: project(4), assets: [{ kind: 'image', set: set('p-4', 'thumbnail-week1', 1500, 1500), caption: null }], prev: project(5), next: project(2), ogImage: og });
  assert.equal((html.match(/<picture>/g) || []).length, 1);
  assert.equal((html.match(/<video /g) || []).length, 0);
});

test('layout: titles, canonical, active nav and no outside fonts', () => {
  const about = aboutPage({ site, bio, ogImage: og });
  assert.match(about, /<title>About \| Anna Maslenko<\/title>/);
  assert.match(about, /<link rel="canonical" href="https:\/\/annamaslenko\.com\/about\/">/);
  assert.match(about, /<a href="\/about\/" aria-current="page">About<\/a>/);
  assert.match(about, /<meta property="og:image" content="https:\/\/annamaslenko\.com\/media\/x\/og\.jpg">/);
  const home = homePage({ site, bio, tiles: [], ogImage: og });
  assert.match(home, /<title>Anna Maslenko \| Real-Time &amp; Cinematic Lighting Artist<\/title>/);
  assert.match(home, /<a href="\/" aria-current="page">Home<\/a>/);
  const pages = [about, home, contactPage({ site, bio, ogImage: og }), notFoundPage({ site, bio, ogImage: og })];
  for (const p of pages) {
    assert.doesNotMatch(p, /fonts\.googleapis|google-analytics|googletagmanager/);
    assert.match(p, /<link rel="stylesheet" href="\/assets\/fonts\/inter\/index\.css">/);
    assert.match(p, /<html lang="en">/);
  }
});

test('about: bio, experience, skills and software', () => {
  const html = aboutPage({ site, bio, ogImage: og });
  assert.match(html, /<p>Bio\.<\/p>/);
  assert.match(html, /Punctum Images/);
  assert.match(html, /YORD/);
  assert.match(html, /<li>Cinematic Lighting<\/li>/);
  assert.match(html, /<li>Marvelous Designer<\/li>/);
});

test('contact: the email is a mailto link but not plain text in the page', () => {
  const html = contactPage({ site, bio, ogImage: og });
  assert.equal(html.includes(site.email), false);
  const decoded = html.replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n));
  assert.ok(decoded.includes(`href="mailto:${site.email}"`));
  assert.match(html, new RegExp(site.links.linkedin.replace(/[.?/]/g, '\\$&')));
  assert.match(html, /Open to full-time roles/);
});
