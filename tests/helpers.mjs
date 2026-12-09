// Test fixtures: tiny Word files, images and videos built on the fly.
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import JSZip from 'jszip';

export async function tmpDir() {
  return mkdtemp(join(tmpdir(), 'am-site-'));
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A line is a string (one run) or an array of strings (one run each, like Word splitting text).
function lineRuns(line) {
  const parts = Array.isArray(line) ? line : [line];
  return parts.map((p) => `<w:r><w:rPr><w:lang w:val="en-US"/></w:rPr><w:t xml:space="preserve">${esc(p)}</w:t></w:r>`).join('');
}

/**
 * Write a minimal .docx. Each paragraph is an array of lines joined by <w:br/>.
 * opts.numbered: indexes of paragraphs that get w:numPr (Word list paragraphs).
 * opts.links: [{text, url}] appended as one paragraph of hyperlinks.
 */
export async function makeDocx(path, paragraphs, opts = {}) {
  const numbered = new Set(opts.numbered || []);
  const rels = [];
  const body = paragraphs.map((lines, i) => {
    const pPr = numbered.has(i) ? '<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>' : '<w:pPr><w:rPr><w:lang w:val="en-US"/></w:rPr></w:pPr>';
    const runs = lines.map(lineRuns).join('<w:r><w:br w:type="textWrapping"/></w:r>');
    return `<w:p w14:paraId="0000000${i}">${pPr}${runs}</w:p>`;
  });
  if (opts.links?.length) {
    const links = opts.links.map((l, i) => {
      const id = `rId${100 + i}`;
      rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(l.url)}" TargetMode="External"/>`);
      return `<w:hyperlink r:id="${id}">${lineRuns(l.text)}</w:hyperlink>`;
    });
    body.push(`<w:p>${links.join('')}</w:p>`);
  }
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`);
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, await zip.generateAsync({ type: 'nodebuffer' }));
  return path;
}

/** A PNG with a smooth dark gradient, the kind of image that shows banding. */
export async function makePng(path, width, height) {
  const sharp = (await import('sharp')).default;
  const px = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      px[i] = Math.round((x / width) * 60);
      px[i + 1] = Math.round((y / height) * 50);
      px[i + 2] = 40;
    }
  }
  await mkdir(dirname(path), { recursive: true });
  await sharp(px, { raw: { width, height, channels: 3 } }).png().toFile(path);
  return path;
}

/** A short test-pattern video made by ffmpeg. Silent unless opts.audio. */
export async function makeVideo(path, seconds, { width = 640, height = 360, audio = false, codec = 'libx264' } = {}) {
  const { spawnSync } = await import('node:child_process');
  const ffmpeg = (await import('ffmpeg-static')).default;
  await mkdir(dirname(path), { recursive: true });
  // testsrc2 is 4:2:0 and rounds odd sizes; the RGB testsrc keeps them.
  const pattern = codec === 'libx264' ? 'testsrc2' : 'testsrc';
  const args = ['-y', '-f', 'lavfi', '-i', `${pattern}=size=${width}x${height}:rate=24:duration=${seconds}`];
  if (audio) args.push('-f', 'lavfi', '-i', `sine=frequency=440:duration=${seconds}`);
  // codec 'png' (in a .mov) keeps odd frame sizes, like some QuickTime exports; libx264 would round them.
  args.push(...(codec === 'libx264' ? ['-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p'] : ['-c:v', codec]));
  if (audio) args.push('-c:a', 'aac', '-shortest');
  args.push(path);
  const r = spawnSync(ffmpeg, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr.slice(-500));
  return path;
}

/** Paragraphs shaped like Anna's real Info.docx files. */
export function infoParagraphs({ title = 'Relight: Slay Animation', description = ['Night scene.'], software = 'Unreal Engine, DaVinci Resolve', categories } = {}) {
  const paras = [];
  const first = [];
  if (title !== null) first.push('## Title ', '', title, '');
  first.push('##Description', '', description[0]);
  paras.push(first);
  for (const d of description.slice(1)) { paras.push(['']); paras.push([d]); }
  paras.push(['']);
  const last = ['##Software', software];
  if (categories) last.push('##Categories', categories);
  paras.push(last);
  return paras;
}
