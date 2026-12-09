import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import JSZip from 'jszip';
import { readFile } from 'node:fs/promises';
import { readDocxText, parseSections, editDocxXml } from '../builder/lib/docx.mjs';
import { makeDocx, tmpDir } from './helpers.mjs';

test('reads the Info.docx layout', async () => {
  const file = join(await tmpDir(), 'Info.docx');
  await makeDocx(file, [
    ['## Title ', '', 'Relight: Slay Animation', '', '##Description', '', 'Night scene.'],
    [''],
    ['Second paragraph & more.'],
    [''],
    ['Part of the program.', '##Software', 'Unreal Engine, DaVinci Resolve'],
  ]);
  const sections = parseSections(await readDocxText(file));
  assert.deepEqual(sections, {
    title: 'Relight: Slay Animation',
    description: 'Night scene.\n\nSecond paragraph & more.\n\nPart of the program.',
    software: 'Unreal Engine, DaVinci Resolve',
  });
});

test('section keys are lowercased with spaces collapsed', () => {
  const s = parseSections('intro text\n##Work   Title\nLighting Artist\n##Name \nAnna');
  assert.deepEqual(s, { 'work title': 'Lighting Artist', name: 'Anna' });
});

test('joins runs split by Word', async () => {
  const file = join(await tmpDir(), 'Info.docx');
  await makeDocx(file, [[['Relight: Dere', 'lict Corridor']]]);
  assert.match(await readDocxText(file), /Relight: Derelict Corridor/);
});

test('numbered paragraphs become dash lines', async () => {
  const file = join(await tmpDir(), 'Info.docx');
  await makeDocx(file, [['Intro'], ['Item']], { numbered: [1] });
  assert.match(await readDocxText(file), /^- Item$/m);
});

test('hyperlinks become markdown links', async () => {
  const file = join(await tmpDir(), 'Info.docx');
  await makeDocx(file, [['Mentored by']], { links: [{ text: 'Karim Yasser', url: 'https://www.artstation.com/karimyasser1' }] });
  assert.match(await readDocxText(file), /\[Karim Yasser\]\(https:\/\/www\.artstation\.com\/karimyasser1\)/);
});

test('editDocxXml round-trips and keeps every zip entry', async () => {
  const file = join(await tmpDir(), 'Info.docx');
  await makeDocx(file, [['Hello']]);
  const before = Object.keys((await JSZip.loadAsync(await readFile(file))).files).sort();
  await editDocxXml(file, (xml) => xml.replace('<w:sectPr', '<w:p><w:r><w:t>Added line</w:t></w:r></w:p><w:sectPr'));
  const after = Object.keys((await JSZip.loadAsync(await readFile(file))).files).sort();
  assert.deepEqual(after, before);
  assert.match(await readDocxText(file), /Hello\nAdded line/);
});
