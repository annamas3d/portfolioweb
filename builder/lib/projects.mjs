// Turns the numbered project folders and Bio.docx into data the page templates use.
import { readdir, readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { readDocxText, parseSections } from './docx.mjs';
import { slugify, formatBody, plainSummary, tidySoftware, tidyTitle } from './text.mjs';

const IMAGE = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const VIDEO = new Set(['.mp4', '.mov', '.webm']);
const ext = (name) => (/\.[^.]+$/.exec(name)?.[0] || '').toLowerCase();

export function classifyMedia(fileName) {
  const e = ext(fileName);
  return IMAGE.has(e) ? 'image' : VIDEO.has(e) ? 'video' : null;
}

export const isThumbnail = (fileName) => /thumbnail/i.test(fileName);

export function captionFor(fileName) {
  if (/before_?after/i.test(fileName)) return 'Before / After';
  if (/break_?down/i.test(fileName)) return 'Breakdown';
  return null;
}

export async function loadSite() {
  return JSON.parse(await readFile(new URL('../site.json', import.meta.url), 'utf8'));
}

function categoryIds(folder, text, site) {
  if (!text) return [];
  return text.split(',').map((s) => s.trim()).filter(Boolean).map((label) => {
    const hit = site.categories.find((c) => c.label.toLowerCase() === label.toLowerCase() || c.id === label.toLowerCase());
    if (!hit) throw new Error(`${folder}: unknown category "${label}" in Info.docx. Use ${site.categories.map((c) => c.label).join(', ')}.`);
    return hit.id;
  });
}

async function listContent(dir) {
  try {
    return (await readdir(dir, { withFileTypes: true })).filter((d) => d.isFile()).map((d) => d.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function readProject(sourceRoot, folder, site) {
  const dir = join(sourceRoot, folder);
  const info = join(dir, 'Info.docx');
  try { await access(info); } catch { throw new Error(`${folder}: Info.docx is missing.`); }
  const s = parseSections(await readDocxText(info));
  if (!s.title) throw new Error(`${folder}: Info.docx has no ##Title section (or it is empty).`);

  const files = await listContent(join(dir, 'Content'));
  const items = files.map((name) => ({ name, kind: classifyMedia(name) })).filter((f) => f.kind);
  const thumb = items.find((f) => f.kind === 'image' && isThumbnail(f.name)) || items.find((f) => f.kind === 'image');
  if (!thumb) throw new Error(`${folder}: no thumbnail or image found in Content.`);
  let media = items.filter((f) => !(isThumbnail(f.name) && f === thumb));
  if (media.length === 0) media = [thumb];

  const description = s.description || '';
  return {
    number: parseInt(folder, 10),
    folder,
    slug: slugify(folder),
    title: tidyTitle(s.title),
    descriptionText: description,
    descriptionHtml: formatBody(description, site.people),
    summary: plainSummary(description),
    software: tidySoftware(s.software),
    categories: categoryIds(folder, s.categories, site),
    thumbnail: join(dir, 'Content', thumb.name),
    media: media.map((f) => ({ kind: f.kind, src: join(dir, 'Content', f.name), caption: captionFor(f.name) })),
  };
}

/** Every active NN_ folder in sourceRoot, newest (highest number) first. */
export async function scanProjects(sourceRoot, site) {
  const folders = (await readdir(sourceRoot, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && /^\d+_/.test(d.name) && !/_NotActive$/i.test(d.name))
    .map((d) => d.name);
  const projects = [];
  if (folders.length === 0) throw new Error(`No projects to show: no numbered folder without _NotActive (like 01_Name) was found in ${sourceRoot}. Nothing was built, so nothing can be published.`);
  for (const folder of folders) projects.push(await readProject(sourceRoot, folder, site));
  return projects.sort((a, b) => b.number - a.number);
}

export async function readBio(bioPath, site) {
  const s = parseSections(await readDocxText(bioPath));
  if (!s.name) throw new Error('Bio.docx has no ##Name section.');
  const summary = s['professional summary'] || '';
  return {
    name: s.name,
    title: s['work title'] || '',
    summaryHtml: formatBody(summary, site.people),
    summaryText: plainSummary(summary, 300),
  };
}
