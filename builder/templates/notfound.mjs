import { layout } from './layout.mjs';

export function notFoundPage({ site, bio, ogImage }) {
  const body = `<div class="page notfound">
<h1>Page not found</h1>
<p>That page doesn't exist. <a href="/">See all work</a>.</p>
</div>`;
  return layout({ site, bio, title: 'Page not found', path: '/404.html', ogImage, active: null, body });
}
