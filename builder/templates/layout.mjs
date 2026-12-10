// The frame every page shares: head tags, header with nav, footer.
import { escapeHtml as e } from '../lib/text.mjs';

const NAV = [
  { key: 'home', href: '/', label: 'Home' },
  { key: 'projects', href: '/projects/', label: 'Projects' },
  { key: 'resume', href: '/resume/', label: 'Resume' },
  { key: 'contact', href: '/contact/', label: 'Contact' },
];

/** <picture> with AVIF and JPEG sources for an ImageSet. */
export function picture(set, { alt, sizes, loading = 'lazy', fetchpriority } = {}) {
  const srcset = (list) => list.map((v) => `${v.url} ${v.w}w`).join(', ');
  const fallback = set.jpg[Math.min(1, set.jpg.length - 1)];
  const prio = fetchpriority ? ` fetchpriority="${fetchpriority}"` : '';
  return `<picture><source type="image/avif" srcset="${srcset(set.avif)}" sizes="${sizes}">`
    + `<img src="${fallback.url}" srcset="${srcset(set.jpg)}" sizes="${sizes}" width="${set.width}" height="${set.height}" alt="${e(alt)}" loading="${loading}" decoding="async"${prio}></picture>`;
}

/** Every character as a numeric entity: browsers read it, simple scrapers don't. */
export function encodeEntities(s) {
  return [...s].map((c) => `&#${c.codePointAt(0)};`).join('');
}

/** Structured data for search engines, safe inside a script tag. */
const jsonLdTag = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n`;

export function layout({ site, bio, title, description, path, ogImage, active, body, scripts = [], bodyClass = '', jsonLd = null }) {
  const fullTitle = path === '/' ? `${bio.name} | ${bio.title}` : `${title} | ${bio.name}`;
  const url = `${site.siteUrl}${path}`;
  // The short line search results show (site.json "description"); a project uses its own summary.
  const desc = description || site.description || bio.summaryText;
  const nav = NAV.map((n) => `<a href="${n.href}"${n.key === active ? ' aria-current="page"' : ''}>${n.label}</a>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(fullTitle)}</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${e(path === '/' ? fullTitle : title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.siteUrl}${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f0f10">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/fonts/inter/index.css">
<link rel="stylesheet" href="/assets/fonts/archivo/index.css">
<link rel="stylesheet" href="/assets/fonts/ibm-plex-mono/index.css">
<link rel="stylesheet" href="/assets/fonts/ibm-plex-mono-700/index.css">
<link rel="stylesheet" href="/assets/css/site.css">
${jsonLd ? jsonLdTag(jsonLd) : ''}${scripts.map((s) => `<script src="${s}" defer></script>`).join('\n')}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
<div class="brand">
<a class="name" href="/">${e(bio.name)}</a>
<p class="role">${e(bio.title)}</p>
</div>
<nav class="main-nav" aria-label="Main">${nav}</nav>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
<p class="copyright">© ${new Date().getFullYear()} ${e(bio.name)}</p>
<ul class="footer-links">
<li><a href="${encodeEntities(`mailto:${site.email}`)}">${encodeEntities(site.email)}</a></li>
<li><a href="${e(site.links.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></li>
<li><a href="${e(site.links.artstation)}" target="_blank" rel="noopener">ArtStation</a></li>
</ul>
</footer>
</body>
</html>
`;
}
