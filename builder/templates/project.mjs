// One project: title, description, software, then the media stacked full width.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout, picture } from './layout.mjs';

function videoBlock(v, first) {
  const play = first ? 'autoplay muted loop playsinline' : 'playsinline preload="metadata"';
  return `<video ${play} controls poster="${v.poster}" width="${v.width}" height="${v.height}" src="${v.url}"></video>`;
}

export function projectPage({ site, bio, project: p, assets, prev, next, ogImage }) {
  let videoCount = 0;
  let imageCount = 0;
  const media = assets.map((a) => {
    let inner;
    if (a.kind === 'video') {
      inner = videoBlock(a.video, videoCount++ === 0);
    } else {
      imageCount += 1;
      const pic = picture(a.set, { alt: `${p.title}, image ${imageCount}`, sizes: '(max-width: 1920px) 100vw, 1920px', loading: imageCount === 1 && videoCount === 0 ? 'eager' : 'lazy' });
      inner = `<a class="zoom" href="${a.set.full}" data-width="${a.set.width}" data-height="${a.set.height}">${pic}</a>`;
    }
    const caption = a.caption ? `<figcaption>${e(a.caption)}</figcaption>` : '';
    return `<figure class="media-item ${a.kind}">${inner}${caption}</figure>`;
  }).join('\n');

  const software = p.software.length ? `<ul class="software">${p.software.map((s) => `<li>${e(s)}</li>`).join('')}</ul>` : '';
  const navLinks = [
    prev ? `<a class="prev" href="/projects/${prev.slug}/"><span>Previous</span>${e(prev.title)}</a>` : '<span class="nav-spacer"></span>',
    '<a class="all" href="/">All work</a>',
    next ? `<a class="next" href="/projects/${next.slug}/"><span>Next</span>${e(next.title)}</a>` : '<span class="nav-spacer"></span>',
  ].join('');
  const body = `<article class="project">
<header class="project-head">
<h1>${e(p.title)}</h1>
<div class="description">${p.descriptionHtml}</div>
${software}
</header>
<div class="media">
${media}
</div>
<nav class="project-nav" aria-label="More projects">${navLinks}</nav>
</article>`;
  return layout({ site, bio, title: p.title, description: p.summary, path: `/projects/${p.slug}/`, ogImage, active: 'home', body, scripts: ['/assets/js/lightbox.js'], bodyClass: 'project-page' });
}
