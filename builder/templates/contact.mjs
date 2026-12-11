// Contact: availability, location, then email and profiles as icons (Anna, 2026-12-11).
import { escapeHtml as e } from '../lib/text.mjs';
import { layout } from './layout.mjs';
import { contactIcons } from './icons.mjs';

export function contactPage({ site, bio, ogImage }) {
  const body = `<div class="page contact">
<h1>Contact</h1>
<p class="lead">${e(site.availability)}</p>
<p class="muted">Based in ${e(site.location)}.</p>
${contactIcons(site, 'contact-icons')}
</div>`;
  return layout({ site, bio, title: 'Contact', path: '/contact/', ogImage, active: 'contact', body });
}
