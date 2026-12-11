// Contacts as icons: email, LinkedIn, ArtStation, on the Contact page and in every footer
// (Anna, 2026-12-11). No address is written out. The email link carries the address reversed,
// and mail.js puts it together when someone clicks, so address-collecting bots find nothing.
import { escapeHtml as e } from '../lib/text.mjs';

const svg = (d) => `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`;

const ICONS = {
  // An envelope with its flap cut out.
  mail: svg('M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3.6 6.9 4.5 5.7 12 11.3 19.5 5.7 20.4 6.9 12 13.2z'),
  // The "in" square, letters cut out.
  linkedin: svg('M3 1h18a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zm4 3.9a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM5.6 9.2V19h2.8V9.2zm4.6 0V19h2.7v-5.2c0-1.5.6-2.5 1.9-2.5 1.2 0 1.6.9 1.6 2.4V19h2.8v-5.9c0-2.8-1.3-4.2-3.6-4.2-1.4 0-2.3.6-2.8 1.4V9.2z'),
  // ArtStation's mark, from Simple Icons (simpleicons.org, CC0).
  artstation: svg('M0 17.723l2.027 3.505h.001a2.424 2.424 0 0 0 2.164 1.333h13.457l-2.792-4.838H0zm24 .025c0-.484-.143-.935-.388-1.314L15.728 2.728a2.424 2.424 0 0 0-2.142-1.289H9.419L21.598 22.54l1.92-3.325c.378-.637.482-.919.482-1.467zm-11.129-3.462L7.428 4.858l-5.444 9.428h10.887z'),
};

/** The three contact icons as a list; each shows its name on hover (the .tip label). */
export function contactIcons(site, className) {
  const reversed = [...site.email].reverse().join('');
  // The label on the link itself: screen readers get the name even while the .tip is hidden.
  const item = (attrs, icon, name) => `<li><a class="has-tip" ${attrs} aria-label="${name}">${icon}<span class="tip">${name}</span></a></li>`;
  return `<ul class="${className}">`
    + item(`href="/contact/" data-mail="${e(reversed)}"`, ICONS.mail, 'Email')
    + item(`href="${e(site.links.linkedin)}" target="_blank" rel="noopener"`, ICONS.linkedin, 'LinkedIn')
    + item(`href="${e(site.links.artstation)}" target="_blank" rel="noopener"`, ICONS.artstation, 'ArtStation')
    + '</ul>';
}
