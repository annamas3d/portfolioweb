import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slugify, fileBase, escapeHtml, formatBody, plainSummary, tidySoftware, tidyTitle } from '../builder/lib/text.mjs';

const people = { 'Karim Yasser': 'https://www.artstation.com/karimyasser1' };

test('slugify turns folder names into web addresses', () => {
  const cases = {
    '01_Korek_CityAfterAttack': 'korek-city-after-attack',
    '02_Korek_Riverbank': 'korek-riverbank',
    '03_Korek_FutureCity_NotActive': 'korek-future-city-not-active',
    '04_Relight_DarkRuins': 'relight-dark-ruins',
    '05_Relight_OldWest': 'relight-old-west',
    '06_Relight_DerelictCorridor': 'relight-derelict-corridor',
    '07_Relight_SlayAnimation': 'relight-slay-animation',
    '08_Bandbox_CinematicProductTeaser': 'bandbox-cinematic-product-teaser',
    '05_Starý Most': 'stary-most',
  };
  for (const [input, want] of Object.entries(cases)) assert.equal(slugify(input), want, input);
});

test('fileBase keeps the number so stills never collide', () => {
  assert.equal(fileBase('03_Still.png'), '03-still');
  assert.equal(fileBase('04_Still.png'), '04-still');
  assert.equal(fileBase('Still 2.PNG'), 'still-2');
  assert.equal(fileBase('Před_Po.jpg'), 'pred-po');
});

test('escapeHtml escapes markup', () => {
  assert.equal(escapeHtml('<script>"a" & \'b\'</script>'), '&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;');
});

test('numbered lines become an ordered list', () => {
  const html = formatBody('Intro line.\n\n1. Hit Lighting.\n2. Watertight meshes.\n3. Lights next to emissives.\n4. Higher quality.', people);
  assert.match(html, /<p>Intro line\.<\/p>/);
  assert.equal((html.match(/<ol>/g) || []).length, 1);
  assert.equal((html.match(/<li>/g) || []).length, 4);
});

test('dash lines become a bullet list with a bold lead', () => {
  const html = formatBody('Technical Breakdown:\n- Scale & Cinematography: I handled the camera.\n- Rendering: Path Tracer.', people);
  assert.match(html, /<h3>Technical Breakdown:<\/h3>/);
  assert.match(html, /<ul><li><strong>Scale &amp; Cinematography:<\/strong> I handled the camera\.<\/li>/);
  assert.match(html, /<li><strong>Rendering:<\/strong> Path Tracer\.<\/li><\/ul>/);
});

test('the URL marker after Karim Yasser becomes a link on his name', () => {
  const html = formatBody('Part of the program, mentored by Karim Yasser.https://www.artstation.com/karimyasser1|', people);
  assert.match(html, /<a href="https:\/\/www\.artstation\.com\/karimyasser1"[^>]*>Karim Yasser<\/a>\./);
  assert.doesNotMatch(html, /karimyasser1\|/);
  assert.equal((html.match(/artstation\.com/g) || []).length, 1);
});

test('known names are linked even without a marker', () => {
  assert.match(formatBody('Mentored by Karim Yasser.', people), /<a href="https:\/\/www\.artstation\.com\/karimyasser1"[^>]*>Karim Yasser<\/a>/);
});

test('Word hyperlinks become links and are not linked twice', () => {
  const html = formatBody('See [Karim Yasser](https://www.artstation.com/karimyasser1) here.', people);
  assert.equal((html.match(/<a /g) || []).length, 1);
});

test('"My part:" is bold wherever it appears', () => {
  assert.match(formatBody('My part: environment design.', people), /<p><strong>My part:<\/strong> environment design\.<\/p>/);
  assert.match(formatBody('Source: Epic Games. My part: the lighting.', people), /Epic Games\. <strong>My part:<\/strong> the lighting\./);
});

test('text is escaped', () => {
  assert.match(formatBody('<script>alert(1)</script>', people), /&lt;script&gt;/);
});

test('plainSummary strips markers and cuts at a word', () => {
  assert.equal(plainSummary('Short one.\n\nSecond.'), 'Short one. Second.');
  const long = 'word '.repeat(60);
  const s = plainSummary(long, 50);
  assert.ok(s.length <= 50, s);
  assert.ok(s.endsWith('…'));
  assert.equal(plainSummary('By Karim.https://x.com/k|'), 'By Karim.');
});

test('tidySoftware capitalises lowercase words only', () => {
  assert.deepEqual(tidySoftware('Unreal Engine, Adobe Premiere, 3ds Max, Substance painter'), ['Unreal Engine', 'Adobe Premiere', '3ds Max', 'Substance Painter']);
  assert.deepEqual(tidySoftware(''), []);
});

test('tidyTitle swaps a spaced en or em dash for a colon', () => {
  assert.equal(tidyTitle('BandBox Studio – Cinematic Product Teaser'), 'BandBox Studio: Cinematic Product Teaser');
  assert.equal(tidyTitle('Alpha — Beta'), 'Alpha: Beta');
  assert.equal(tidyTitle('Relight: Old West'), 'Relight: Old West');
  assert.equal(tidyTitle('Real-Time'), 'Real-Time');
});

test('plainSummary never ends on a dangling hyphen before the ellipsis', () => {
  const s = plainSummary('Alpha beta - gamma delta epsilon', 15);
  assert.doesNotMatch(s, /[-\u2013\u2014]\s*…$/);
  assert.match(s, /…$/);
});
