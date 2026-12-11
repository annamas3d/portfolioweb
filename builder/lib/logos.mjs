// Software logos for the Resume: one SVG per program in builder/logos/, named after it
// ("Substance 3D Painter" -> substance-3d-painter.svg). A program without a file shows its name.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { escapeHtml as e } from './text.mjs';

export function logoSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** { 'Blender': '<svg ...>' } for each name that has an SVG file. The logo takes the text colour;
 *  its name is the label the Resume shows over it, so the SVG itself stays silent. */
export async function loadLogos(dir, names) {
  const logos = {};
  for (const name of names) {
    let svg;
    try { svg = (await readFile(join(dir, `${logoSlug(name)}.svg`), 'utf8')).trim(); } catch { continue; }
    const open = svg.match(/^<svg\b[^>]*>/);
    if (!open || !svg.endsWith('</svg>')) continue;
    // Shapes without their own fill take the text colour; shades and cut-outs drawn in the file stay.
    const inner = svg.slice(open[0].length, -'</svg>'.length).replace(/<title>[\s\S]*?<\/title>/g, '');
    const viewBox = (open[0].match(/viewBox="([^"]*)"/) || [, '0 0 24 24'])[1];
    logos[name] = `<svg aria-hidden="true" focusable="false" viewBox="${e(viewBox)}" fill="currentColor" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }
  return logos;
}
