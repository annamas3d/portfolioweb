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

test('loadLogos: an SVG per software that has one, coloured by the page and named for screen readers', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'logos-'));
  await writeFile(join(dir, 'blender.svg'), '<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Blender</title><path d="M1 1h2"/></svg>');
  await writeFile(join(dir, 'unity.svg'), 'not an svg');
  const logos = await loadLogos(dir, ['Blender', 'Unity', 'ZBrush']);
  assert.deepEqual(Object.keys(logos), ['Blender'], 'only real SVG files count');
  const svg = logos.Blender;
  assert.match(svg, /^<svg /);
  assert.match(svg, /fill="currentColor"/);
  assert.match(svg, /aria-label="Blender"/);
  assert.match(svg, /<title>Blender<\/title>/, 'the name shows when you point at it');
  assert.match(svg, /<path d="M1 1h2"\/>/);
});

test('loadLogos: no logos folder means no logos, not a failed build', async () => {
  assert.deepEqual(await loadLogos(join(tmpdir(), 'no-such-logos-folder'), ['Blender']), {});
});
