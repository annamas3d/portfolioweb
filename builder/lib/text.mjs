// Text helpers: web addresses, safe HTML and turning Info.docx text into page markup.

const stripAccents = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** "06_Relight_DerelictCorridor" -> "relight-derelict-corridor" */
export function slugify(folderName) {
  return stripAccents(folderName.replace(/^\d+_/, ''))
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** "03_Still.png" -> "03-still": URL-safe media names that keep their number. */
export function fileBase(fileName) {
  return stripAccents(fileName.replace(/\.[^.]+$/, ''))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const LINK_MARKER = /https?:\/\/[^\s|]+\|/g; // "Karim Yasser.https://...|" in Anna's files
const MD_LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
const UL_ITEM = /^[-•]\s+/;
const OL_ITEM = /^\d+[.)]\s+/;
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const anchor = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

function inline(raw, people) {
  let html = escapeHtml(raw).replace(MD_LINK, (m, text, url) => anchor(url, text));
  for (const [name, url] of Object.entries(people || {})) {
    const re = new RegExp(`(?<![>\\w])${reEscape(escapeHtml(name))}(?![\\w]|</a>)`, 'g');
    html = html.replace(re, (m) => anchor(escapeHtml(url), m));
  }
  return html.replace(/\bMy part:/g, '<strong>My part:</strong>');
}

function listItem(raw, people, boldLead) {
  const m = boldLead ? /^([^:]{1,40}):\s+(.*)$/.exec(raw) : null;
  if (!m) return `<li>${inline(raw, people)}</li>`;
  return `<li><strong>${inline(m[1], people)}:</strong> ${inline(m[2], people)}</li>`;
}

/** Description text (one block per line) -> paragraphs, lists and subheadings. */
export function formatBody(text, people = {}) {
  const lines = String(text || '').replace(LINK_MARKER, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out = [];
  let list = null; // { tag, items }
  const closeList = () => {
    if (list) out.push(`<${list.tag}>${list.items.join('')}</${list.tag}>`);
    list = null;
  };
  for (const line of lines) {
    const tag = UL_ITEM.test(line) ? 'ul' : OL_ITEM.test(line) ? 'ol' : null;
    if (tag) {
      if (!list || list.tag !== tag) { closeList(); list = { tag, items: [] }; }
      list.items.push(listItem(line.replace(tag === 'ul' ? UL_ITEM : OL_ITEM, ''), people, tag === 'ul'));
      continue;
    }
    closeList();
    if (line.length <= 40 && line.endsWith(':')) out.push(`<h3>${inline(line, people)}</h3>`);
    else out.push(`<p>${inline(line, people)}</p>`);
  }
  closeList();
  return out.join('\n');
}

/** Plain-text summary for meta descriptions. */
export function plainSummary(text, max = 160) {
  const s = String(text || '')
    .replace(LINK_MARKER, '')
    .replace(MD_LINK, '$1')
    .split(/\r?\n/)
    .map((l) => l.trim().replace(UL_ITEM, '').replace(OL_ITEM, ''))
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length <= max) return s;
  let cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  if (space > 0) cut = cut.slice(0, space);
  return `${cut.replace(/[\s,;:.\-–—]+$/, '')}…`;
}

/** "Unreal Engine, Substance painter" -> ["Unreal Engine", "Substance Painter"] */
export function tidySoftware(text) {
  return String(text || '')
    .split(',')
    .map((s) => s.trim().replace(/\s+/g, ' ').replace(/\b([a-z])/g, (m) => m.toUpperCase()))
    .filter(Boolean);
}

/** The site uses no long dashes: "A – B" in a title becomes "A: B". */
export function tidyTitle(s) {
  return String(s).replace(/\s+[\u2013\u2014]\s+/g, ': ');
}
