// Reads Anna's Word files as plain text and splits them into "##Section" blocks.
import { readFile, writeFile, rename } from 'node:fs/promises';
import JSZip from 'jszip';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITIES[e] ?? m;
  });
}

function relTargets(relsXml) {
  const map = {};
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /\bId="([^"]+)"/.exec(m[0]);
    const target = /\bTarget="([^"]+)"/.exec(m[0]);
    if (id && target) map[id[1]] = decode(target[1]);
  }
  return map;
}

const TOKEN = new RegExp([
  '<w:p\\b[^>]*?(\\/?)>',            // 1: paragraph open (or self-closed)
  '<\\/w:p>',                         // paragraph close
  '<w:numPr\\b',                      // list paragraph
  '<w:t(?:\\s[^>]*)?>([^<]*)<\\/w:t>', // 2: text
  '<w:(?:br|cr)\\b[^>]*\\/>',         // line break
  '<w:tab\\/>',                       // tab inside a run
  '<w:hyperlink\\b([^>]*)>',          // 3: hyperlink open
  '<\\/w:hyperlink>',
].join('|'), 'g');

/** The document as text: line breaks and paragraph ends become "\n". */
export async function readDocxText(filePath) {
  const zip = await JSZip.loadAsync(await readFile(filePath));
  const xml = await zip.file('word/document.xml').async('string');
  const relsFile = zip.file('word/_rels/document.xml.rels');
  const rels = relsFile ? relTargets(await relsFile.async('string')) : {};
  let out = '';
  const links = [];
  for (const m of xml.matchAll(TOKEN)) {
    const tok = m[0];
    if (m[2] !== undefined) out += decode(m[2]);
    else if (tok.startsWith('<w:p') && !tok.startsWith('<w:pP')) { if (m[1] === '/') out += '\n'; }
    else if (tok === '</w:p>') out += '\n';
    else if (tok.startsWith('<w:numPr')) out += '- ';
    else if (tok.startsWith('<w:br') || tok.startsWith('<w:cr')) out += '\n';
    else if (tok === '<w:tab/>') out += '\t';
    else if (tok.startsWith('<w:hyperlink')) {
      const id = /\br:id="([^"]+)"/.exec(m[3] || '');
      const url = id ? rels[id[1]] : null;
      links.push(url);
      if (url) out += '[';
    } else if (tok === '</w:hyperlink>') {
      const url = links.pop();
      if (url) out += `](${url})`;
    }
  }
  return out;
}

/** Split text on "##Name" lines. Keys are lowercased, values trimmed. */
export function parseSections(text) {
  const sections = {};
  let key = null;
  let lines = [];
  const flush = () => {
    if (key !== null) sections[key] = lines.map((l) => l.trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*##\s*(.+?)\s*$/.exec(line);
    if (m) {
      flush();
      key = m[1].toLowerCase().replace(/\s+/g, ' ');
      lines = [];
    } else if (key !== null) {
      lines.push(line);
    }
  }
  flush();
  return sections;
}

/** Rewrite word/document.xml in place, keeping every other part of the file. */
export async function editDocxXml(filePath, edit) {
  const zip = await JSZip.loadAsync(await readFile(filePath));
  const xml = await zip.file('word/document.xml').async('string');
  zip.file('word/document.xml', edit(xml));
  const tmp = `${filePath}.tmp`;
  await writeFile(tmp, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  await rename(tmp, filePath);
}
