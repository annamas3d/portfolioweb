// Home: availability line, category tabs and the 16:9 grid of every project.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout, picture } from './layout.mjs';

/** "Cinematics · Lighting" from a project's category ids. */
export function categoryLabels(site, ids) {
  return ids.map((id) => site.categories.find((c) => c.id === id)?.label || id).join(' · ');
}

export function homePage({ site, bio, tiles, ogImage }) {
  const filter = [{ id: 'all', label: 'All' }, ...site.categories]
    .map((c) => `<a href="#${c.id}"${c.id === 'all' ? ' aria-current="true"' : ''}>${e(c.label)}</a>`).join('');
  const sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 460px';
  const grid = tiles.map(({ project: p, thumb }, i) =>
    `<a class="tile" href="/projects/${p.slug}/" data-categories="${p.categories.join(' ')}">`
    + picture(thumb, { alt: p.title, sizes, loading: i < 6 ? 'eager' : 'lazy', fetchpriority: i < 3 ? 'high' : undefined })
    + `<span class="tile-title">${e(p.title)}</span><span class="tile-cats">${e(categoryLabels(site, p.categories))}</span></a>`).join('\n');
  const body = `<div class="home-intro">
<p class="intro">${e(site.availability)}</p>
</div>
<nav class="filter" aria-label="Filter projects">${filter}</nav>
<h1 class="visually-hidden">Selected work</h1>
<div class="grid">
${grid}
</div>`;
  return layout({ site, bio, title: 'Home', path: '/', ogImage, active: 'home', body, scripts: ['/assets/js/filter.js'], bodyClass: 'home' });
}
