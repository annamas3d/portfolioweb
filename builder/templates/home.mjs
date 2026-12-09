// Home: category filter and the edge-to-edge thumbnail grid.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout, picture } from './layout.mjs';

export function homePage({ site, bio, tiles, ogImage }) {
  const filter = [{ id: 'all', label: 'All' }, ...site.categories]
    .map((c) => `<a href="#${c.id}"${c.id === 'all' ? ' aria-current="true"' : ''}>${e(c.label)}</a>`).join('');
  const grid = tiles.map(({ project: p, thumb }, i) => {
    const a = (thumb.width / thumb.height).toFixed(3);
    const sizes = `(max-width: 700px) ${a > 1.2 ? 100 : 50}vw, ${Math.round(21 * a)}vw`;
    return `<a class="tile" href="/projects/${p.slug}/" data-categories="${p.categories.join(' ')}" style="--a:${a}">`
      + picture(thumb, { alt: p.title, sizes, loading: i < 6 ? 'eager' : 'lazy', fetchpriority: i < 3 ? 'high' : undefined })
      + `<span class="tile-title">${e(p.title)}</span></a>`;
  }).join('\n');
  const body = `<nav class="filter" aria-label="Filter projects">${filter}</nav>
<h1 class="visually-hidden">Selected work</h1>
<div class="grid">
${grid}
</div>`;
  return layout({ site, bio, title: 'Home', path: '/', ogImage, active: 'home', body, scripts: ['/assets/js/filter.js'], bodyClass: 'home' });
}
