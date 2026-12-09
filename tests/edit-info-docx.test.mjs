import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readDocxText, parseSections } from '../builder/lib/docx.mjs';
import { editInfoDocs } from '../builder/tools/edit-info-docx.mjs';
import { makeDocx, infoParagraphs, tmpDir } from './helpers.mjs';

async function fixture() {
  const root = await tmpDir();
  await makeDocx(join(root, '01_A_One', 'Info.docx'), infoParagraphs({ title: 'One' }));
  await makeDocx(join(root, '06_Relight_DerelictCorridor', 'Info.docx'), infoParagraphs({ title: 'Relight: Redelict Corridor' }));
  return { root, backupDir: join(root, '_site', '.backup') };
}
const map = { '01_A_One': 'Lighting, Cinematics', '06_Relight_DerelictCorridor': 'Lighting' };
const read = async (root, folder) => parseSections(await readDocxText(join(root, folder, 'Info.docx')));

test('adds categories, fixes the typo and keeps an untouched backup', async () => {
  const { root, backupDir } = await fixture();
  const lines = await editInfoDocs({ root, backupDir, map });
  assert.deepEqual(lines, ['01_A_One: added', '06_Relight_DerelictCorridor: added, typo fixed']);
  assert.equal((await read(root, '01_A_One')).categories, 'Lighting, Cinematics');
  const derelict = await read(root, '06_Relight_DerelictCorridor');
  assert.equal(derelict.title, 'Relight: Derelict Corridor');
  assert.equal(derelict.categories, 'Lighting');
  const backup = parseSections(await readDocxText(join(backupDir, '06_Relight_DerelictCorridor', 'Info.docx')));
  assert.equal(backup.title, 'Relight: Redelict Corridor');
  assert.equal(backup.categories, undefined);
});

test('a second run skips and leaves the first backup alone', async () => {
  const { root, backupDir } = await fixture();
  await editInfoDocs({ root, backupDir, map });
  const lines = await editInfoDocs({ root, backupDir, map });
  assert.deepEqual(lines, ['01_A_One: skipped', '06_Relight_DerelictCorridor: skipped']);
  const backup = parseSections(await readDocxText(join(backupDir, '01_A_One', 'Info.docx')));
  assert.equal(backup.categories, undefined);
  assert.equal((await read(root, '01_A_One')).categories, 'Lighting, Cinematics');
});

test('stops on the Derelict file when the typo is missing and the title is not already right', async () => {
  const root = await tmpDir();
  await makeDocx(join(root, '06_Relight_DerelictCorridor', 'Info.docx'), infoParagraphs({ title: 'Something else' }));
  await assert.rejects(editInfoDocs({ root, backupDir: join(root, 'b'), map: { '06_Relight_DerelictCorridor': 'Lighting' } }), /06_Relight_DerelictCorridor/);
});
