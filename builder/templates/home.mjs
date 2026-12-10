// Home: one screen, one project at a time. Each project's clip (or thumbnail) fades into
// the next; stage.js runs it. The grid and the filters are on the Projects page.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout, picture } from './layout.mjs';
import { categoryLabels } from './projects.mjs';

const two = (i) => String(i).padStart(2, '0');

function media(clip, thumb, i) {
  if (clip?.kind === 'video') {
    const bySize = [...clip.sources].sort((a, b) => b.height - a.height);
    const small = bySize.length > 1 ? ` data-src-small="${bySize.at(-1).url}"` : '';
    const content = clip.content ? ` data-content="${clip.content}"` : '';
    return `<video muted playsinline preload="none" poster="${clip.poster}" data-src="${bySize[0].url}"${small}${content}></video>`;
  }
  return picture(clip?.set || thumb, { alt: '', sizes: '100vw', loading: i ? 'lazy' : 'eager', fetchpriority: i ? undefined : 'high' });
}

// Who she is, for search engines: helps Google tie the site, her name and her profiles to one
// person. The email stays out, as everywhere else it is hidden from scrapers.
function personData(site, bio) {
  const home = `${site.siteUrl}/`;
  const [locality, country] = site.location.split(',').map((s) => s.trim());
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${home}#website`, url: home, name: bio.name, inLanguage: 'en' },
      {
        '@type': 'Person', '@id': `${home}#person`, name: bio.name, jobTitle: bio.title, url: home,
        description: site.description,
        address: { '@type': 'PostalAddress', addressLocality: locality, addressCountry: country },
        sameAs: [site.links.linkedin, site.links.artstation],
        knowsAbout: site.skills,
      },
    ],
  };
}

export function homePage({ site, bio, tiles, ogImage }) {
  const first = tiles[0].project;
  const layers = tiles.map(({ project: p, thumb, clip }, i) =>
    `<div class="layer${i ? '' : ' on'}" data-href="/projects/${p.slug}/" data-title="${e(p.title)}" data-cats="${e(categoryLabels(site, p.categories))}">`
    + `${media(clip, thumb, i)}</div>`).join('\n');
  const numbers = tiles.map(({ project: p }, i) =>
    `<button type="button" aria-label="Show ${e(p.title)}"${i ? '' : ' aria-current="true"'}>${two(i + 1)}</button>`).join('');
  const body = `<h1 class="visually-hidden">${e(bio.name)}, ${e(bio.title)}</h1>
<section class="stage" aria-label="Selected work, one project at a time">
<a class="stage-frame" href="/projects/${first.slug}/" tabindex="-1" aria-hidden="true">
${layers}
</a>
<div class="stage-caption">
<a class="stage-title" href="/projects/${first.slug}/">${e(first.title)}</a>
<span class="stage-cats">${e(categoryLabels(site, first.categories))}</span>
<div class="stage-controls">
<div class="stage-index" role="group" aria-label="Projects">${numbers}</div>
<button type="button" class="stage-pause" aria-pressed="false">Pause</button>
<a class="all-link" href="/projects/">All projects</a>
</div>
</div>
</section>`;
  return layout({ site, bio, title: 'Home', path: '/', ogImage, active: 'home', body, scripts: ['/assets/js/stage.js'], bodyClass: 'stage-home', jsonLd: personData(site, bio) });
}
