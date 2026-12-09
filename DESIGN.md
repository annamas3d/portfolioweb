# annamaslenko.com: design

Date: 2026-12-09. Status: approved by Anna on 2026-12-09.

## What and why

Anna Maslenko is a real-time and cinematic lighting artist (Unreal Engine 5, Prague). She wants her own portfolio site at annamaslenko.com that looks like her ArtStation portfolio, so recruiters and studios see her work in one place. She's open to full-time roles and long-term freelance work.

The site should feel like her current page (`Main_Page.png`), but cleaner. The work is dark, foggy and atmospheric. The site's main job is to show it without damaging it.

**Success:** a recruiter opens the site, sees the grid at once, opens a project, watches the video at full quality, and finds her email in one click. Anna can add a project later without touching website code.

## Goals

- Home page laid out like `Main_Page.png`:
  - A dark header with the name "Anna Maslenko" in large bold type and "Real-Time & Cinematic Lighting Artist" under it.
  - Nav links Home / About / Contact. There's no Resume page (crossed out in the mockup).
  - A filter bar: ALL / CINEMATICS / LIGHTING / ENVIRONMENT ART. The active item is blue, as in the mockup.
  - An edge-to-edge thumbnail grid with small gaps.
- One page per project, set up like ArtStation (details below).
- About page: name, title and the bio from `Bio.docx`, text only.
  - It also has Experience (Punctum Images, Precismo, YORD), Skills and Software, as text and tags.
  - These come from the ArtStation screenshots embedded in `Bio.docx`. The screenshots can't be read automatically, so their text is typed into `builder/site.json`. Added 2026-12-09 while planning.
- Contact page: email (her account Gmail), LinkedIn (linkedin.com/in/anna-maslenko), ArtStation (artstation.com/anna_mas), and the line about being open to full-time and freelance roles.
- Videos and images compressed for the web with no visible quality loss.
- **The site is generated from her project folders.** To add a project, she makes a new numbered folder and runs one command.

## Non-goals

- Admin panel or CMS. Blog. Resume page. Contact form. Other languages.
- Analytics, cookies or a cookie banner. Nothing tracks visitors.
- 4K video playback. Videos are encoded for screen size, and the quality check below can change this.
- A before/after drag slider. `03_BeforeAftert.jpg` already has "Original" and "Relit" labels baked in, so it's shown as it is.

## Anti-goals (failures even if everything technically works)

- Visible banding or blockiness in fog and dark gradients.
- Slow loading. The source PNGs are 2–11 MB each and must never be served as-is.
- A generic template look.
- Any change to Anna's source folders beyond the one-time edits listed under "Changes to source files".

## Approach

Approaches considered:

1. **Generator from her folders (chosen by Anna).** A small Node script reads the numbered folders and writes plain static HTML pages plus compressed media. It fits how she already organises her work. The cost is one build command per update.
2. **Hand-written HTML.** Simplest at first, but every new project or text change means editing code.
3. **A site framework (Astro, Eleventy).** More moving parts than a 7-project portfolio needs.

## How it works

### Folder layout

```
_WEBSITE/
  01_Korek_CityAfterAttack/ ... 08_Bandbox_.../   source material (read only)
  Bio.docx, Main_Page.png
  _site/                     the website project (a git repo)
    DESIGN.md
    builder/                 build script, page templates, CSS, JS, fonts
    docs/                    the finished site, which GitHub Pages serves
    build.bat, preview.bat, publish.bat   double-click shortcuts for Anna
```

### Reading the folders (conventions)

- **Which folders count:** every folder named `NN_Something` next to `_site`. Folders ending in `_NotActive` are skipped, so Future City stays hidden until it's renamed.
- **Order:** highest number first, which is newest first. That gives: BandBox, Slay Animation, Derelict Corridor, Old West, Dark Ruins, Riverbank, City After Attack.
- **Text:** `Info.docx` holds `## Title`, `## Description`, `## Software`, plus a new `## Categories` section.
  - Lines starting with `-` become bullet lists, and `1.` becomes numbered lists.
  - A normal Word hyperlink becomes a link. The existing form (a URL ending in `|` right after "Karim Yasser") becomes a link on his name. It's applied to every mention, including Slay Animation, which has no URL.
- **Site-wide details** that aren't in the folders (email, LinkedIn and ArtStation URLs, domain) live in one small settings file, `builder/site.json`. `Bio.docx` provides the name, title and bio.
- **Media** (`Content/`):
  - The file with "Thumbnail" in its name is the grid tile. It doesn't appear on the project page unless it's the project's only image, as with Dark Ruins.
  - Everything else appears in filename order.
  - Captions come from file names: "Breakdown" from `BreakDown`/`BreakdownVid`, and "Before / After" from `BeforeAfter`. Final videos and stills get no caption.
- **Web address:** taken from the folder name, e.g. `annamaslenko.com/projects/relight-old-west/`.

### Home grid

- Rows keep each thumbnail's own shape, like the mockup. The squares are 1500×1500 and the Korek tiles are 16:9 at 3840×2160.
- Each row fills the full width. The last row isn't stretched.
- On hover: a slight zoom and the project title over a dark gradient.
- The filter switches instantly with no page reload.
- On phones the grid stacks to two columns, then one.

### Project page

- Top: title, then the description (with "My part" first, as she wrote it), then software as small tags.
- Below: media stacked full width on a dark background.
- The first video autoplays muted and loops, with controls so viewers can turn sound on. Other videos play on click.
- Stills open full size in a viewer (arrow keys, Esc to close).
- Bottom: links to the previous and next project, and back to all work.

### Media processing

- Tools:
  - Images: `sharp`.
  - Video: ffmpeg through the `ffmpeg-static` npm package, so nothing has to be installed system-wide.
  - Word files: `mammoth`.
- **Images:**
  - Thumbnails are resized for the grid, with retina versions.
  - Stills get a page-width version plus a full-resolution version for the viewer.
  - All in AVIF with a JPEG fallback, encoded at high quality to avoid banding in dark gradients.
- **Videos:**
  - H.264 MP4, which plays in every browser, plus a poster frame.
  - Starting settings: 1920 px wide at high quality, keeping the original frame rate and audio. The current sources run 15–37 s and are up to 220 MB each.
  - Each file must stay under 100 MB (GitHub's limit), and the whole site under about 700 MB (GitHub Pages allows 1 GB).
- **Quality check before batch encoding:** encode one fog-heavy video (Derelict Corridor) and put frames from the original next to the compressed ones. Anna approves before the rest are encoded. If gradients band, raise the bitrate or the resolution (1440p) within the size budget.
- **Repeat builds:** files are re-encoded only when their source changed, so builds after the first one are fast.
- **Approved 2026-12-09 (after the quality check):**
  - Anna chose 1440p over 1080p.
  - Settings: H.264 High, CRF 16, preset slow, `aq-mode=3`, AAC 192k, `+faststart`.
  - Height is capped at 1440, not width, so the 3840×1080 side-by-side Before/After videos keep full height per half.
  - Derelict Corridor result: 3840×2160, 220 MB → 2560×1440, 32.7 MB, SSIM 0.991.

### Look

- Dark background close to the mockup (near-black header, slightly lighter filter bar), white text, and the mockup's blue for the active state.
- Inter typeface, hosted with the site rather than loaded from Google, so nothing goes out to third parties.
- Small "AM" icon for the browser tab.
- Each page gets a title, description and share image, so links posted on LinkedIn show a preview.
- Keyboard focus is visible, and motion is reduced for visitors who ask for it.

### Hosting and going live

- **Hosting:** a public GitHub repo `annamas3d/annamas3d.github.io`, served by GitHub Pages from `docs/`, with free HTTPS.
  - It's a user site, so it's served from the root (`annamas3d.github.io/`). Page links then work both before and after the domain is connected.
- **Publishing:** `publish.bat` commits and pushes. The first push asks Anna to sign in to GitHub in her browser.
- **Domain:** Anna changes the DNS settings at her registrar herself. That's probably Namecheap, since the domain's current address belongs to them; to be confirmed. The domain gets:
  - four A records pointing to GitHub's Pages servers,
  - a `www` CNAME to `annamas3d.github.io`.

  Claude gives her the exact values and checks the site afterwards. As of 2026-12-09 the domain refuses connections, so nothing currently live is lost.
- **Updating later:** edit folders, double-click `build.bat`, check with `preview.bat`, double-click `publish.bat`.

## Changes to source files (one time, with this approval)

- Add a `## Categories` section to each `Info.docx`:
  - Korek City After Attack and Riverbank: Environment Art, Lighting, Cinematics.
  - Dark Ruins, Old West, Derelict Corridor: Lighting.
  - Slay Animation: Lighting, Cinematics.
  - BandBox: Cinematics, Lighting, Environment Art.
- Fix the title typo "Redelict Corridor" → "Derelict Corridor".
- Back up every `Info.docx` before editing.

## Left to the builder

Exact spacing, type sizes and hover timing; the encoder settings that come out of the quality check; build script structure; the row height of the justified grid.

## Calls Claude made (Anna, check these)

1. Category for each project (list above).
2. Newest-first order based on folder number.
3. The first video on a project page autoplays muted and loops.
4. Thumbnails don't repeat on their own project page, except Dark Ruins.
5. Videos at 1920 px wide unless the quality check shows they need more.
6. Inter typeface, no analytics.
7. The Old West before/after image stays side by side, with no slider.
8. About page gets Experience, Skills and Software from the screenshots in `Bio.docx`, as plain text and tags without software logos.
9. The repo is named `annamas3d.github.io` so links work at the root.
10. Future City's Info.docx also gets a Categories line (Environment Art, Lighting, Cinematics), so it works as soon as it's renamed to active.
