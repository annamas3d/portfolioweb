// One project: the visuals in one column with the text beside them.
import { escapeHtml as e } from '../lib/text.mjs';
import { layout, picture } from './layout.mjs';
import { categoryLabels } from './projects.mjs';

function videoBlock(v, first) {
  const play = first ? 'autoplay muted loop playsinline' : 'playsinline preload="metadata"';
  return `<video ${play} controls poster="${v.poster}" width="${v.width}" height="${v.height}" src="${v.url}"></video>`;
}

/** First paragraph = short description; everything after it = technical breakdown. */
function splitDescription(html) {
  const m = String(html || '').match(/^\s*<p>([\s\S]*?)<\/p>\s*/);
  if (!m) return { lead: '', breakdown: String(html || '').trim() };
  return { lead: m[1], breakdown: html.slice(m[0].length).trim() };
}

export function projectPage({ site, bio, project: p, assets, prev, next, ogImage }) {
  let videoCount = 0;
  let imageCount = 0;
  const figures = assets.map((a, i) => {
    let inner;
    if (a.kind === 'video') {
      inner = videoBlock(a.video, videoCount++ === 0);
    } else {
      imageCount += 1;
      const pic = picture(a.set, { alt: `${p.title} by ${bio.name}, image ${imageCount}`, sizes: '(max-width: 1024px) 100vw, (max-width: 1920px) calc(76vw - 120px), 1380px', loading: i === 0 ? 'eager' : 'lazy', fetchpriority: i === 0 ? 'high' : undefined });
      inner = `<a class="zoom" href="${a.set.full}" data-width="${a.set.width}" data-height="${a.set.height}">${pic}</a>`;
    }
    const caption = a.caption ? `<figcaption>${e(a.caption)}</figcaption>` : '';
    // Square and portrait videos (squarer than 3:2) are capped to the screen height in site.css.
    const tall = a.kind === 'video' && a.video.width < a.video.height * 1.5;
    return `<figure class="media-item ${a.kind}${tall ? ' tall' : ''}">${inner}${caption}</figure>`;
  });
  const [hero = '', ...rest] = figures;

  const { lead, breakdown } = splitDescription(p.descriptionHtml);
  const software = p.software.length ? `<ul class="software">${p.software.map((s) => `<li>${e(s)}</li>`).join('')}</ul>` : '';
  const navLinks = [
    prev ? `<a class="prev" href="/projects/${prev.slug}/"><span>Previous</span>${e(prev.title)}</a>` : '<span class="nav-spacer"></span>',
    '<a class="all" href="/projects/">All work</a>',
    next ? `<a class="next" href="/projects/${next.slug}/"><span>Next</span>${e(next.title)}</a>` : '<span class="nav-spacer"></span>',
  ].join('');
  // On wide screens the visuals run in one column with the text beside them (site.css);
  // on phones and tablets the text comes after the first visual.
  const body = `<article class="project">
<div class="project-body">
<div class="hero">
${hero}
</div>
<header class="project-info">
<h1>${e(p.title)}</h1>
<p class="cats">${e(categoryLabels(site, p.categories))}</p>
${lead ? `<p class="lead">${lead}</p>` : ''}
${breakdown ? `<div class="breakdown">${breakdown}</div>` : ''}
${software}
</header>
${rest.length ? `<div class="media">\n${rest.join('\n')}\n</div>\n` : ''}</div>
<nav class="project-nav" aria-label="More projects">${navLinks}</nav>
</article>`;
  return layout({ site, bio, title: p.title, description: p.summary, path: `/projects/${p.slug}/`, ogImage, active: 'projects', body, scripts: ['/assets/js/lightbox.js', '/assets/js/project.js'], bodyClass: 'project-page' });
}
