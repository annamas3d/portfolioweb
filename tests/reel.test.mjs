import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reelChoice, CLIP_SECONDS } from '../builder/lib/reel.mjs';

const media = (...names) => names.map((n) => ({
  kind: /\.mp4$/.test(n) ? 'video' : 'image',
  src: `C:/work/08_X/Content/${n}`,
  caption: /before_?after/i.test(n) ? 'Before / After' : /break_?down/i.test(n) ? 'Breakdown' : null,
}));
const project = (files) => ({ slug: 'x', folder: '08_X', media: media(...files) });
const site = (clips = {}) => ({ reel: { clips } });

test('reel: the clip is 8 s on screen plus 1 s for the fade', () => {
  assert.equal(CLIP_SECONDS, 9);
});

test('reel: a chosen part of a chosen video, matched however the file name is written', () => {
  const s = site({ x: { video: '01-video-fin.mp4', start: 0.5, end: 16, content: 2.39 } });
  const c = reelChoice(s, project(['00_Still.png', '01_Video_Fin.mp4', '02_BreakdownVid.mp4']));
  assert.deepEqual(c, { kind: 'video', src: 'C:/work/08_X/Content/01_Video_Fin.mp4', start: 0.5, seconds: 9, content: 2.39, warning: null });
});

test('reel: a chosen part shorter than 9 s plays just that part', () => {
  const c = reelChoice(site({ x: { video: '01_FinVid.mp4', start: 44.6, end: 53 } }), project(['01_FinVid.mp4']));
  assert.equal(c.start, 44.6);
  assert.ok(Math.abs(c.seconds - 8.4) < 1e-9);
});

test('reel: with no choice, the start of the first finished video, not a breakdown or before/after', () => {
  const c = reelChoice(site(), project(['01_Still.png', '02_BreakDown.mp4', '03_BeforeAfter.mp4', '04_FinVid.mp4']));
  assert.deepEqual(c, { kind: 'video', src: 'C:/work/08_X/Content/04_FinVid.mp4', start: 0, seconds: 9, content: null, warning: null });
});

test('reel: with only a breakdown video, that video', () => {
  assert.equal(reelChoice(site(), project(['01_Still.png', '02_BreakDown.mp4'])).src, 'C:/work/08_X/Content/02_BreakDown.mp4');
});

test('reel: a project without video shows its first still (Anna, 2026-12-10)', () => {
  assert.deepEqual(reelChoice(site(), project(['01_Still.png', '02_Still.png'])), { kind: 'image', src: 'C:/work/08_X/Content/01_Still.png', warning: null });
});

test('reel: a project whose only image is its thumbnail shows the thumbnail', () => {
  assert.deepEqual(reelChoice(site(), project(['Thumbnail_Week1.png'])), { kind: 'image', src: null, warning: null });
});

test('reel: a chosen still instead of the video (Anna, 2026-12-10, Old West)', () => {
  const c = reelChoice(site({ x: { still: '01-still.png' } }), project(['01_Still.png', '02_BreakDown.mp4']));
  assert.deepEqual(c, { kind: 'image', src: 'C:/work/08_X/Content/01_Still.png', warning: null });
});

test('reel: a chosen still that is gone falls back to the video and says so', () => {
  const c = reelChoice(site({ x: { still: 'old_still.png' } }), project(['01_Still.png', '02_BreakDown.mp4']));
  assert.equal(c.kind, 'video');
  assert.equal(c.src, 'C:/work/08_X/Content/02_BreakDown.mp4');
  assert.match(c.warning, /08_X: the home page still "old_still\.png".*not in Content/);
});

test('reel: a chosen video that is gone falls back to the first video and says so', () => {
  const c = reelChoice(site({ x: { video: 'old_name.mp4', start: 3 } }), project(['01_FinVid.mp4']));
  assert.equal(c.src, 'C:/work/08_X/Content/01_FinVid.mp4');
  assert.equal(c.start, 0);
  assert.match(c.warning, /08_X: the home page clip "old_name\.mp4".*not in Content/);
});
