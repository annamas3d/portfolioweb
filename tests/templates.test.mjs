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

const videoClip = (slug, extra = {}) => ({
  kind: 'video', poster: `/media/${slug}/home-poster.jpg`, width: 1920, height: 1080, content: null,
  sources: [{ height: 1080, url: `/media/${slug}/home-1080.mp4` }, { height: 720, url: `/media/${slug}/home-720.mp4` }], ...extra,
});
const reelTile = (n, clip = videoClip(`p-${n}`)) => ({ ...tile(n), clip });

test('home: one project at a time, newest first, the first one showing', () => {
  const html = homePage({ site, bio, tiles: [reelTile(8), reelTile(7, { kind: 'image' })], ogImage: og });
  assert.deepEqual(html.match(/<div class="layer[^"]*"[^>]*>/g), [
    '<div class="layer on" data-href="/projects/p-8/" data-title="Project 8" data-cats="Cinematics · Lighting">',
    '<div class="layer" data-href="/projects/p-7/" data-title="Project 7" data-cats="Cinematics · Lighting">',
  ]);
  assert.match(html, /<video muted playsinline preload="none" poster="\/media\/p-8\/home-poster\.jpg" data-src="\/media\/p-8\/home-1080\.mp4" data-src-small="\/media\/p-8\/home-720\.mp4"><\/video>/);
  assert.match(html, /data-href="\/projects\/p-7\/"[^>]*><picture>[^]*?alt=""/, 'a project without video shows its thumbnail');
  assert.match(html, /<a class="stage-title" href="\/projects\/p-8\/">Project 8<\/a>/);
  assert.match(html, /<span class="stage-cats">Cinematics · Lighting<\/span>/);
  assert.match(html, /<script src="\/assets\/js\/stage\.js" defer><\/script>/);
  assert.match(html, /<h1 class="visually-hidden">Anna Maslenko, Real-Time &amp; Cinematic Lighting Artist<\/h1>/, 'her name is the main heading, for search engines');
  assert.doesNotMatch(html, /filter\.js|class="filter"|class="tile"/, 'the grid and filters live on Projects now');
});

test('home: numbered buttons jump to a project, Pause stops, a link to all projects', () => {
  const html = homePage({ site, bio, tiles: [reelTile(8), reelTile(7)], ogImage: og });
  assert.match(html, /<button type="button" aria-label="Show Project 8" aria-current="true">01<\/button><button type="button" aria-label="Show Project 7">02<\/button>/);
  assert.match(html, /<button type="button" class="stage-pause" aria-pressed="false">Pause<\/button>/);
  assert.match(html, /<a class="all-link" href="\/projects\/">All projects<\/a>/);
});

test('home: All projects sits right after Pause, next to the numbers (Anna, 2026-12-10)', () => {
  const html = homePage({ site, bio, tiles: [reelTile(8), reelTile(7)], ogImage: og });
  const controls = html.match(/<div class="stage-controls">[\s\S]*?<\/div>\n<\/div>/);
  assert.ok(controls, 'controls block');
  assert.match(controls[0], /Pause<\/button>\n<a class="all-link" href="\/projects\/">All projects<\/a>/);
  assert.doesNotMatch(html, /stage-end/, 'no separate link under the screen');
});

test('home: tells search engines who she is: name, title, Prague and her profiles, without the email (2026-12-11)', () => {
  const html = homePage({ site, bio, tiles: [reelTile(1)], ogImage: og });
  const blocks = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  assert.equal(blocks.length, 1);
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const person = data['@graph'].find((x) => x['@type'] === 'Person');
  const website = data['@graph'].find((x) => x['@type'] === 'WebSite');
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(person.name, 'Anna Maslenko');
  assert.equal(person.jobTitle, 'Real-Time & Cinematic Lighting Artist');
  assert.equal(person.url, 'https://annamaslenko.com/');
  assert.deepEqual(person.address, { '@type': 'PostalAddress', addressLocality: 'Prague', addressCountry: 'Czech Republic' });
  assert.deepEqual(person.sameAs, [site.links.linkedin, site.links.artstation]);
  assert.equal(person.description, site.description);
  assert.deepEqual(website, { '@type': 'WebSite', '@id': 'https://annamaslenko.com/#website', url: 'https://annamaslenko.com/', name: 'Anna Maslenko', inLanguage: 'en' });
  assert.ok(!JSON.stringify(data).includes(site.email), 'the email stays out of it, as elsewhere it is hidden from scrapers');
  assert.doesNotMatch(resumePage({ site, bio, ogImage: og }), /ld\+json/, 'only on the home page');
});

test('home: the name data cannot break out of its script tag', () => {
  const html = homePage({ site, bio: { ...bio, name: 'A</script><b>x' }, tiles: [reelTile(1)], ogImage: og });
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  assert.equal(JSON.parse(block)['@graph'][1].name, 'A</script><b>x');
});

test('layout: pages without their own description use the short site description (2026-12-11)', () => {
  assert.ok(site.description.length <= 160, `${site.description.length} characters`);
  assert.doesNotMatch(site.description, /[–—]/);
  const desc = (html) => decode(html.match(/<meta name="description" content="([^"]*)">/)[1]).replace(/&amp;/g, '&');
  for (const page of [homePage({ site, bio, tiles: [reelTile(1)], ogImage: og }), resumePage({ site, bio, ogImage: og }), contactPage({ site, bio, ogImage: og }), projectsPage({ site, bio, tiles: [tile(1)], ogImage: og })]) {
    assert.equal(desc(page), site.description);
  }
  const p = projectPage({ site, bio, project: project(3, { summary: 'Own summary.' }), assets: [{ kind: 'image', set: set('p', 'x', 100, 100), caption: null }], prev: null, next: null, ogImage: og });
  assert.equal(desc(p), 'Own summary.', 'a project keeps its own');
});

test('home: a clip with black bars baked in carries the shape of its picture', () => {
  const html = homePage({ site, bio, tiles: [reelTile(1, videoClip('p-1', { content: 2.39 }))], ogImage: og });
  assert.match(html, /data-src-small="\/media\/p-1\/home-720\.mp4" data-content="2\.39"><\/video>/);
});

test('home: a project without video shows its still full screen, not the thumbnail', () => {
  const html = homePage({ site, bio, tiles: [reelTile(4, { kind: 'image', set: set('p-4', '01-still', 3840, 2160) })], ogImage: og });
  const layer = html.match(/<div class="layer on"[\s\S]*?<\/div>/)[0];
  assert.match(layer, /srcset="\/media\/p-4\/01-still-640\.avif 640w, \/media\/p-4\/01-still-1280\.avif 1280w" sizes="100vw"/);
  assert.match(layer, /width="3840" height="2160"/);
  assert.doesNotMatch(layer, /thumb-/);
});

test('home: the first still loads at once, the others lazily', () => {
  const imgs = homePage({ site, bio, tiles: [reelTile(3, { kind: 'image' }), reelTile(2, { kind: 'image' })], ogImage: og }).match(/<img [^>]*>/g);
  assert.match(imgs[0], /loading="eager"[^>]*fetchpriority="high"/);
  assert.match(imgs[1], /loading="lazy"/);
});

test('home: no availability line (Anna removed it; it stays on Contact)', () => {
  const html = homePage({ site, bio, tiles: [reelTile(1)], ogImage: og });
  assert.doesNotMatch(html, /Open to full-time roles/);
  assert.doesNotMatch(html, /class="intro"/);
  assert.match(contactPage({ site, bio, ogImage: og }), /Open to full-time roles/);
});

test('projects page: hashtag filters in the agreed order', () => {
  const html = projectsPage({ site, bio, tiles: [tile(8)], ogImage: og });
  const nav = html.match(/<nav class="filter" aria-label="Filter projects">[\s\S]*?<\/nav>/)[0];
  assert.deepEqual(nav.match(/>([^<]+)<\/a>/g).map((s) => s.slice(1, -4)), ['All', '#Cinematics', '#Lighting', '#EnvironmentArt', '#ArtDirection', '#MotionDesign']);
  assert.match(nav, /<a href="#all" aria-current="true">All<\/a>/);
  assert.match(nav, /<a href="#environment-art">#EnvironmentArt<\/a>/);
  assert.match(nav, /<a href="#art-direction">#ArtDirection<\/a>/, 'BandBox is art direction too (Anna, 2026-12-11)');
  assert.match(nav, /<a href="#motion-design">#MotionDesign<\/a>/, 'for HD World (Anna, 2026-12-11)');
  assert.match(html, /<script src="\/assets\/js\/filter\.js" defer><\/script>/);
});

test('projects page: the 16:9 grid of every project, newest first, title and categories under each image', () => {
  const html = projectsPage({ site, bio, tiles: [tile(8), tile(7)], ogImage: og });
  assert.match(html, /<title>Projects \| Anna Maslenko<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/annamaslenko\.com\/projects\/">/);
  assert.match(html, /<a href="\/projects\/" aria-current="page">Projects<\/a>/);
  assert.match(html, /<div class="page-head"><h1>Projects<\/h1><\/div>/);
  assert.deepEqual(html.match(/<a class="tile" href="\/projects\/(p-\d)\/"/g).map((r) => r.match(/p-\d/)[0]), ['p-8', 'p-7']);
  assert.match(html, /<a class="tile" href="\/projects\/p-8\/" data-categories="cinematics lighting">/);
  assert.match(html, /<source type="image\/avif" srcset="\/media\/p-8\/thumb-640\.avif 640w, \/media\/p-8\/thumb-1280\.avif 1280w"/);
  assert.match(html, /<img [^>]*width="1500" height="844"[^>]*alt="Project 8 by Anna Maslenko"/);
  assert.match(html, /<\/picture><span class="tile-title">Project 8<\/span><span class="tile-cats">Cinematics · Lighting<\/span><\/a>/);
});

test('projects page: the first six tiles load at once, the rest lazily', () => {
  const tiles = Array.from({ length: 8 }, (_, i) => tile(i + 1));
  const imgs = projectsPage({ site, bio, tiles, ogImage: og }).match(/<img [^>]*>/g);
  assert.equal(imgs.length, 8);
  imgs.slice(0, 6).forEach((t) => assert.match(t, /loading="eager"/));
  imgs.slice(6).forEach((t) => assert.match(t, /loading="lazy"/));
});

test('project: the first media comes first, then title, categories, short description, breakdown, software, the rest, nav', () => {
  const assets = [
    { kind: 'video', video: video('01-video-fin'), caption: null },
    { kind: 'video', video: video('02-beforeafter'), caption: 'Before / After' },
    { kind: 'image', set: set('p', '03-still', 3840, 2160), caption: null },
  ];
  const p = project(6, { descriptionHtml: '<p>Short.</p>\n<p>Longer breakdown.</p>\n<ol><li>Step</li></ol>' });
  const html = projectPage({ site, bio, project: p, assets, prev: null, next: project(5), ogImage: og });
  const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, `missing ${s}`); return i; };
  const order = [at('01-video-fin.mp4'), at('<header class="project-info">'), at('<h1>Project 6</h1>'), at('<p class="cats">Cinematics · Lighting</p>'), at('<p class="lead">Short.</p>'),
    at('<div class="breakdown"><p>Longer breakdown.</p>'), at('<ul class="software">'), at('02-beforeafter.mp4'), at('03-still-full.jpg'), at('class="project-nav"')];
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  const videos = html.match(/<video [^>]*>/g);
  assert.equal(videos.length, 2);
  assert.match(videos[0], /autoplay muted loop playsinline/);
  assert.doesNotMatch(videos[1], /autoplay/);
  videos.forEach((v) => { assert.match(v, /controls/); assert.match(v, /poster="/); assert.match(v, /width="2560" height="1440"/); });
  assert.match(html, /<figcaption>Before \/ After<\/figcaption>/);
  assert.match(html, /<a class="zoom" href="\/media\/p\/03-still-full\.jpg"/);
  assert.match(html, /alt="Project 6 by Anna Maslenko, image 1"/, 'her name in the picture description, for image search');
  assert.match(html, /<ul class="software"><li>Unreal Engine<\/li><li>DaVinci Resolve<\/li><\/ul>/);
  assert.match(html, /<script src="\/assets\/js\/lightbox\.js" defer><\/script>/);
});

test('project: the text sits beside one continuous column of visuals (Anna, 2026-12-10)', () => {
  const assets = [
    { kind: 'video', video: video('01-video-fin'), caption: null },
    { kind: 'image', set: set('p', '02-still', 3840, 2160), caption: null },
    { kind: 'image', set: set('p', '03-still', 3840, 2160), caption: null },
  ];
  const html = projectPage({ site, bio, project: project(6), assets, prev: null, next: project(5), ogImage: og });
  const body = html.match(/<div class="project-body">\n<div class="hero">\n<figure[\s\S]*?<\/figure>\n<\/div>\n<header class="project-info">[\s\S]*?<\/header>\n<div class="media">\n([\s\S]*?)\n<\/div>\n<\/div>\n<nav class="project-nav"/);
  assert.ok(body, 'hero, then the text, then the rest of the visuals, all in project-body; the nav after it');
  assert.equal(body[1].match(/<figure /g).length, 2, 'the rest of the visuals in one column');
  assert.match(html, /<script src="\/assets\/js\/project\.js" defer><\/script>/, 'keeps the text in view while it fits the screen');
});

test('project: software shows as tags, one per program, at the end of the text', () => {
  const html = projectPage({ site, bio, project: project(6), assets: [{ kind: 'image', set: set('p', 'x', 100, 100), caption: null }], prev: null, next: null, ogImage: og });
  assert.match(html, /<ul class="software"><li>Unreal Engine<\/li><li>DaVinci Resolve<\/li><\/ul>\n<\/header>/);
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
  const home = homePage({ site, bio, tiles: [{ ...tile(1), clip: { kind: 'image' } }], ogImage: og });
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
    assert.match(p, /<link rel="stylesheet" href="\/assets\/fonts\/ibm-plex-mono-700\/index\.css">/, 'bold mono for the filter pills');
    assert.doesNotMatch(p, /instrument-serif/);
    assert.match(p, /<meta name="theme-color" content="#0f0f10">/);
    assert.match(p, /<html lang="en">/);
    const footer = p.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0];
    // Contacts as icons, with the email address nowhere in the page (Anna, 2026-12-11).
    assert.match(footer, /<a class="has-tip" href="\/contact\/" data-mail="moc\.oknelsamanna@anna" aria-label="Email"><svg aria-hidden="true"[^>]*>[\s\S]*?<\/svg><span class="tip">Email<\/span><\/a>/, 'email icon');
    assert.equal(decode(p).includes(site.email), false, 'no email address, not even entity-encoded');
    assert.doesNotMatch(decode(p), /mailto:/);
    assert.match(p, /<script src="\/assets\/js\/mail\.js" defer><\/script>/, 'mail.js puts the address together on a click');
    assert.match(footer, new RegExp(`<p class="copyright">© ${new Date().getFullYear()} Anna Maslenko</p>`), 'copyright line with this year');
    const anchors = footer.match(/<a [\s\S]*?<\/a>/g);
    for (const [name, url] of [['LinkedIn', site.links.linkedin], ['ArtStation', site.links.artstation]]) {
      const a = anchors.find((x) => x.endsWith(`<span class="tip">${name}</span></a>`));
      assert.ok(a, `${name} icon`);
      assert.ok(a.startsWith(`<a class="has-tip" href="${url}" target="_blank" rel="noopener" aria-label="${name}"><svg aria-hidden="true"`), `${name} link, named for screen readers`);
    }
    assert.doesNotMatch(p, /[–—]/, 'no en or em dashes in the site wording');
  }
});

test('contact: the email is anna@annamaslenko.com, behind the icon on the Contact page and in the footer (Anna, 2026-12-10)', () => {
  assert.equal(site.email, 'anna@annamaslenko.com');
  const contact = decode(contactPage({ site, bio, ogImage: og }));
  assert.equal((contact.match(/data-mail="moc\.oknelsamanna@anna"/g) || []).length, 2, 'contact icons and footer');
  assert.doesNotMatch(contact, /maslenko3d|gmail/);
});

test('resume: summary, then skills, software and experience', () => {
  const html = resumePage({ site, bio, ogImage: og });
  const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, `missing ${s}`); return i; };
  const order = [at('<p>Bio.</p>'), at('<h2>Skills</h2>'), at('<h2>Software</h2>'), at('<h2>Experience</h2>')];
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(html, /Punctum Images/);
  assert.match(html, /YORD/);
  assert.match(html, /<li>Real-time Lighting<\/li>/);
});

test('resume: skills and software as Anna set them on 2026-12-10', () => {
  for (const s of ['Real-time Lighting', 'Real-time Rendering', 'Art Direction', 'Sequencer', 'Physically Based Lighting']) assert.ok(site.skills.includes(s), `skill ${s}`);
  for (const s of ['Cinematic Lighting', 'Cinematic Rendering', 'Unreal Engine', 'Unity', 'Blender']) assert.ok(!site.skills.includes(s), `no skill ${s}`);
  assert.deepEqual(site.software, ['Unreal Engine', 'Blender', 'Unity', 'DaVinci Resolve', 'Substance 3D Painter', 'ZBrush', '3ds Max', 'Photoshop', 'After Effects', 'Premiere']);
});

test('resume: Punctum Images ended in November 2026, so no job says Present (Anna, 2026-12-10)', () => {
  const html = resumePage({ site, bio, ogImage: og });
  assert.match(html, /<p class="company">Punctum Images<\/p>\n<p class="meta">June 2025 - November 2026 · Prague, CZ<\/p>/);
  assert.doesNotMatch(html, /Present/);
});

test('resume: software shows as logos where there is one, as its name where there is not', () => {
  const svg = '<svg aria-hidden="true" focusable="false" fill="currentColor" viewBox="0 0 24 24"><path d="M1 1"/></svg>';
  const html = resumePage({ site: { ...site, software: ['Blender', 'ZBrush'] }, bio, ogImage: og, logos: { Blender: svg } });
  const list = html.match(/<section><h2>Software<\/h2><ul class="software-logos">([\s\S]*?)<\/ul><\/section>/);
  assert.ok(list, 'software list');
  assert.equal(list[1], `<li class="logo has-tip">${svg}<span class="tip">Blender</span></li><li class="logo-name">ZBrush</li>`, 'the name shows over the logo on hover (Anna, 2026-12-11)');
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

test('contact: icons instead of written-out contacts, so the page holds no address to copy (Anna, 2026-12-11)', () => {
  const html = contactPage({ site, bio, ogImage: og });
  const icons = html.match(/<ul class="contact-icons">([\s\S]*?)<\/ul>/);
  assert.ok(icons, 'a row of icons');
  assert.deepEqual([...icons[1].matchAll(/<span class="tip">([^<]+)<\/span>/g)].map((m) => m[1]), ['Email', 'LinkedIn', 'ArtStation']);
  assert.doesNotMatch(html, /contact-list|linkedin\.com\/in\/anna-maslenko<|artstation\.com\/anna_mas</, 'no profile address written out');
  assert.equal(decode(html).includes(site.email), false);
  assert.match(html, new RegExp(site.links.linkedin.replace(/[.?/]/g, '\\$&')));
  assert.match(html, /Open to full-time roles/);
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
