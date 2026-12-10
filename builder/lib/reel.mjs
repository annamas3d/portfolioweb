// Which part of which video each project plays on the home page, or which still it shows.
// The choices live in builder/site.json under "reel" > "clips", keyed by the project's address (its slug).
// A project with no choice plays the start of its first finished video; one without
// video shows its first still.
import { basename } from 'node:path';
import { fileBase } from './text.mjs';
import { isThumbnail } from './projects.mjs';

export const CLIP_SECONDS = 9; // 8 s on screen, 1 s more for the fade into the next project

export function reelChoice(site, project) {
  const videos = project.media.filter((m) => m.kind === 'video');
  const fallback = videos.find((m) => !m.caption) || videos[0];
  const chosen = site.reel?.clips?.[project.slug];
  let warning = null;
  if (chosen?.still) {
    // A still instead of the video: { "still": "01_Still.png" }.
    const hit = project.media.find((m) => m.kind === 'image' && fileBase(basename(m.src)) === fileBase(chosen.still));
    if (hit) return { kind: 'image', src: hit.src, warning };
    warning = `${project.folder}: the home page still "${chosen.still}" (builder/site.json, reel) is not in Content any more, `
      + `so the home page shows ${fallback ? `the start of ${basename(fallback.src)}` : 'its first still'}.`;
  } else if (chosen) {
    const hit = videos.find((m) => fileBase(basename(m.src)) === fileBase(chosen.video));
    if (hit) {
      const start = chosen.start || 0;
      const seconds = chosen.end ? Math.min(chosen.end - start, CLIP_SECONDS) : CLIP_SECONDS;
      return { kind: 'video', src: hit.src, start, seconds, content: chosen.content || null, warning };
    }
    warning = `${project.folder}: the home page clip "${chosen.video}" (builder/site.json, reel) is not in Content any more, `
      + `so the home page shows ${fallback ? `the start of ${basename(fallback.src)}` : 'the thumbnail'}.`;
  }
  if (fallback) return { kind: 'video', src: fallback.src, start: 0, seconds: CLIP_SECONDS, content: null, warning };
  // No video: the first still, full screen (Anna, 2026-12-10). The thumbnail only when it is the
  // project's one image, since thumbnails can have a logo baked in that the 16:9 tile crops off.
  const stills = project.media.filter((m) => m.kind === 'image' && !isThumbnail(basename(m.src)));
  const still = stills.find((m) => !m.caption) || stills[0];
  return { kind: 'image', src: still ? still.src : null, warning };
}
