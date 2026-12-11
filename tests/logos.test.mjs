import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { logoSlug, loadLogos } from '../builder/lib/logos.mjs';

test('logo files are named after the software: "Substance 3D Painter" -> substance-3d-painter.svg', () => {
  assert.equal(logoSlug('Unreal Engine'), 'unreal-engine');
  assert.equal(logoSlug('Substance 3D Painter'), 'substance-3d-painter');
  assert.equal(logoSlug('3ds Max'), '3ds-max');
});

test('loadLogos: an SVG per software that has one, coloured by the page; the name is the page\'s own label', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'logos-'));
  await writeFile(join(dir, 'blender.svg'), '<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Blender</title><path d="M1 1h2"/></svg>');
  await writeFile(join(dir, 'unity.svg'), 'not an svg');
  const logos = await loadLogos(dir, ['Blender', 'Unity', 'ZBrush']);
  assert.deepEqual(Object.keys(logos), ['Blender'], 'only real SVG files count');
  const svg = logos.Blender;
  assert.match(svg, /^<svg /);
  assert.match(svg, /fill="currentColor"/);
  assert.match(svg, /aria-hidden="true"/, 'screen readers read the label next to it instead');
  assert.doesNotMatch(svg, /<title>|aria-label/, 'no slow browser tooltip on top of the site\'s own label');
  assert.match(svg, /<path d="M1 1h2"\/>/);
});

test('loadLogos: shades and cut-outs drawn inside a logo are kept', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'logos-'));
  await writeFile(join(dir, 'zbrush.svg'), '<svg viewBox="0 0 99 111"><defs><mask id="m-zbrush"><rect width="99" height="111" fill="#fff"/><path fill="#000" d="M2 2"/></mask></defs><path mask="url(#m-zbrush)" fill="#c0bdb7" d="M1 1"/></svg>');
  const svg = (await loadLogos(dir, ['ZBrush'])).ZBrush;
  assert.match(svg, /viewBox="0 0 99 111"/);
  assert.match(svg, /<rect width="99" height="111" fill="#fff"\/>/);
  assert.match(svg, /<path mask="url\(#m-zbrush\)" fill="#c0bdb7" d="M1 1"\/>/);
});

test('loadLogos: no logos folder means no logos, not a failed build', async () => {
  assert.deepEqual(await loadLogos(join(tmpdir(), 'no-such-logos-folder'), ['Blender']), {});
});
