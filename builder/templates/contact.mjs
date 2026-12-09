// Contact: availability, location, email and profiles.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout, encodeEntities } from './layout.mjs';

export function contactPage({ site, bio, ogImage }) {
  const body = `<div class="page contact">
<h1>Contact</h1>
<p class="lead">${e(site.availability)}</p>
<p class="muted">Based in ${e(site.location)}.</p>
<ul class="contact-list">
<li><span>Email</span><a href="${encodeEntities(`mailto:${site.email}`)}">${encodeEntities(site.email)}</a></li>
<li><span>LinkedIn</span><a href="${e(site.links.linkedin)}" target="_blank" rel="noopener">${e(site.links.linkedin.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a></li>
<li><span>ArtStation</span><a href="${e(site.links.artstation)}" target="_blank" rel="noopener">${e(site.links.artstation.replace(/^https:\/\/(www\.)?/, ''))}</a></li>
</ul>
</div>`;
  return layout({ site, bio, title: 'Contact', path: '/contact/', ogImage, active: 'contact', body });
}
