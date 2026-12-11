// Resume: summary, skills, software and experience.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout } from './layout.mjs';

const tags = (list) => `<ul class="tags">${list.map((s) => `<li>${e(s)}</li>`).join('')}</ul>`;

// Software as logos (builder/logos/) with the name over each on hover (Anna, 2026-12-11),
// or as its name where there is no logo yet.
const software = (list, logos) => `<ul class="software-logos">${list.map((s) => (logos[s]
  ? `<li class="logo has-tip">${logos[s]}<span class="tip">${e(s)}</span></li>`
  : `<li class="logo-name">${e(s)}</li>`)).join('')}</ul>`;

export function resumePage({ site, bio, ogImage, logos = {} }) {
  const experience = site.experience.map((x) => `<li>
<h3>${e(x.role)}</h3>
<p class="company">${e(x.company)}</p>
<p class="meta">${e(x.period)} · ${e(x.place)}</p>
${x.tags?.length ? `<ul class="job-tags">${x.tags.map((t) => `<li>${e(t)}</li>`).join('')}</ul>\n` : ''}<p>${e(x.text)}</p>
</li>`).join('\n');
  const body = `<div class="page resume">
<h1>Resume</h1>
<div class="bio">${bio.summaryHtml}</div>
<section><h2>Skills</h2>${tags(site.skills)}</section>
<section><h2>Software</h2>${software(site.software, logos)}</section>
<section><h2>Experience</h2><ol class="experience">
${experience}
</ol></section>
</div>`;
  return layout({ site, bio, title: 'Resume', path: '/resume/', ogImage, active: 'resume', body });
}
