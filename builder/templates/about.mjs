// About: bio, experience, skills, software and contact links.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout, contactLinks } from './layout.mjs';

const tags = (list) => `<ul class="tags">${list.map((s) => `<li>${e(s)}</li>`).join('')}</ul>`;

export function aboutPage({ site, bio, ogImage }) {
  const experience = site.experience.map((x) => `<li>
<h3>${e(x.role)}</h3>
<p class="company">${e(x.company)}</p>
<p class="meta">${e(x.period)} · ${e(x.place)}</p>
<p>${e(x.text)}</p>
</li>`).join('\n');
  const body = `<div class="page about">
<h1>About</h1>
<div class="bio">${bio.summaryHtml}</div>
<section><h2>Experience</h2><ol class="experience">
${experience}
</ol></section>
<section><h2>Skills</h2>${tags(site.skills)}</section>
<section><h2>Software</h2>${tags(site.software)}</section>
<section><h2>Get in touch</h2><p class="links">${contactLinks(site).join('')}</p></section>
</div>`;
  return layout({ site, bio, title: 'About', path: '/about/', ogImage, active: 'about', body });
}
