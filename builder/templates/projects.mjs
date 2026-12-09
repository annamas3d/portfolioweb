// Projects: every project as a compact row to scroll through, newest first.
import { escapeHtml as e, plainSummary } from '../lib/text.mjs';
import { layout, picture } from './layout.mjs';
import { categoryLabels } from './home.mjs';

export function projectsPage({ site, bio, tiles, ogImage }) {
  const rows = tiles.map(({ project: p, thumb }, i) => `<li><a class="row" href="/projects/${p.slug}/">`
    + `<div class="row-media">${picture(thumb, { alt: p.title, sizes: '(max-width: 640px) 100vw, 520px', loading: i < 3 ? 'eager' : 'lazy' })}</div>`
    + `<div class="row-text"><h2>${e(p.title)}</h2><p class="cats">${e(categoryLabels(site, p.categories))}</p><p class="summary">${e(plainSummary(p.descriptionText, 260))}</p></div>`
    + '</a></li>').join('\n');
  const body = `<div class="page projects">
<h1>Projects</h1>
<ol class="project-list">
${rows}
</ol>
</div>`;
  return layout({ site, bio, title: 'Projects', path: '/projects/', ogImage, active: 'projects', body, bodyClass: 'projects-page' });
}
