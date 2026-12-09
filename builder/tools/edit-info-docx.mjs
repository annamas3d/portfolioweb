// One-time edit of Anna's Info.docx files: add a ##Categories section and fix the
// "Redelict" typo. Backs every file up first and is safe to run more than once.
// Usage: node builder/tools/edit-info-docx.mjs [--root <folder with the NN_ projects>]
import { copyFile, mkdir, constants } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDocxText, parseSections, editDocxXml } from '../lib/docx.mjs';

export const CATEGORY_MAP = {
  '01_Korek_CityAfterAttack': 'Environment Art, Lighting, Cinematics',
  '02_Korek_Riverbank': 'Environment Art, Lighting, Cinematics',
  '03_Korek_FutureCity_NotActive': 'Environment Art, Lighting, Cinematics',
  '04_Relight_DarkRuins': 'Lighting',
  '05_Relight_OldWest': 'Lighting',
  '06_Relight_DerelictCorridor': 'Lighting',
  '07_Relight_SlayAnimation': 'Lighting, Cinematics',
  '08_Bandbox_CinematicProductTeaser': 'Cinematics, Lighting, Environment Art',
};
const TYPO_FOLDER = '06_Relight_DerelictCorridor';
const xmlEscape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function backup(file, target) {
  await mkdir(dirname(target), { recursive: true });
  try {
    await copyFile(file, target, constants.COPYFILE_EXCL);
  } catch (err) {
    if (err.code !== 'EEXIST') throw err; // keep the first, untouched backup
  }
}

export async function editInfoDocs({ root, backupDir, map = CATEGORY_MAP }) {
  const lines = [];
  for (const [folder, categories] of Object.entries(map)) {
    const file = join(root, folder, 'Info.docx');
    await backup(file, join(backupDir, folder, 'Info.docx'));
    const sections = parseSections(await readDocxText(file));
    const done = [];
    let needTypo = false;
    if (folder === TYPO_FOLDER && sections.title !== 'Relight: Derelict Corridor') {
      if (!/Redelict/.test(sections.title || '')) throw new Error(`${folder}: expected the title "Relight: Redelict Corridor", found "${sections.title}". Nothing changed.`);
      needTypo = true;
    }
    if (sections.categories === undefined) done.push('added');
    if (needTypo) done.push('typo fixed');
    if (done.length) {
      await editDocxXml(file, (xml) => {
        let out = xml;
        if (needTypo) {
          if (!out.includes('Redelict')) throw new Error(`${folder}: the typo is split inside the Word file; fix it by hand.`);
          out = out.replace(/Redelict/g, 'Derelict');
        }
        if (sections.categories === undefined) {
          const at = out.lastIndexOf('<w:sectPr');
          if (at < 0) throw new Error(`${folder}: unexpected Word layout (no section properties).`);
          const para = `<w:p/><w:p><w:r><w:t>##Categories</w:t></w:r><w:r><w:br/></w:r><w:r><w:t>${xmlEscape(categories)}</w:t></w:r></w:p>`;
          out = out.slice(0, at) + para + out.slice(at);
        }
        return out;
      });
    }
    lines.push(`${folder}: ${done.length ? done.join(', ') : 'skipped'}`);
  }
  return lines;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const i = process.argv.indexOf('--root');
  const root = i > 0 ? resolve(process.argv[i + 1]) : resolve(siteDir, '..');
  // A --root run (a test copy) keeps its backups next to that copy, not in the real backup folder.
  const backupDir = join(i > 0 ? root : siteDir, '.backup', '2026-12-09');
  const lines = await editInfoDocs({ root, backupDir });
  console.log(lines.join('\n'));
}
