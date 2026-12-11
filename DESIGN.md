# annamaslenko.com: design

Date: 2026-12-09. Status: approved by Anna on 2026-12-09. Restyled the same day to Anna's "Quiet Cinema" brief after her first review, then given her warm "sodium light" type and palette that evening (see Look); her answers to the open points are recorded where they apply.

## What and why

Anna Maslenko is a real-time and cinematic lighting artist (Unreal Engine 5, Prague). She wants her own portfolio site at annamaslenko.com, so recruiters and studios see her work in one place. She's open to full-time roles and long-term freelance work.

After the first review she asked that it not look exactly like ArtStation. It follows her "Quiet Cinema" brief: dark and calm, like a film title card. The work is the star and the interface stays out of the way. The work is dark, foggy and atmospheric, and the site's main job is to show it without damaging it.

**Success:** a recruiter opens the site, sees her work moving at once, opens a project, watches the video at full quality, and finds her email in one click. Anna can add a project later without touching website code.

## Goals

- Home page: one screen, one project at a time. A short part of each project's video fills the screen under the header and fades into the next project's (Anna, 2026-12-09, from mockup v2).
- Menu: Home / Projects / Resume / Contact (Anna, 2026-12-09).
- Projects page: the grid of every project with hashtag filters in rounded pills, bold: All / #Cinematics / #Lighting / #EnvironmentArt (Anna, 2026-12-09; it replaced the compact rows and the grid that used to be on the home page).
- One page per project (details below).
- Resume page (was About): summary (the bio from `Bio.docx`), Skills, Software, Experience, text only.
  - Experience (Punctum Images, Precismo, YORD), Skills and Software as text and tags.
  - These come from the ArtStation screenshots embedded in `Bio.docx`. The screenshots can't be read automatically, so their text is typed into `builder/site.json`. Added 2026-12-09 while planning.
- Contact page: the line about being open to full-time and freelance roles, then email, LinkedIn (linkedin.com/in/anna-maslenko) and ArtStation (artstation.com/anna_mas) as icons, with no address written out (Anna, 2026-12-11).
- Videos and images compressed for the web with no visible quality loss.
- **The site is generated from her project folders.** To add a project, she makes a new numbered folder and runs one command.

## Non-goals

- Admin panel or CMS. Blog. Contact form. Other languages.
- Analytics, cookies or a cookie banner. Nothing tracks visitors.
- 4K video playback. Videos are encoded for screen size, and the quality check below can change this.
- A before/after drag slider. `03_BeforeAftert.jpg` already has "Original" and "Relit" labels baked in, so it's shown as it is.

## Anti-goals (failures even if everything technically works)

- Visible banding or blockiness in fog and dark gradients.
- Slow loading. The source PNGs are 2–11 MB each and must never be served as-is.
- A generic template look, or a copy of ArtStation.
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

- **Which folders count:** every folder named `NN_Something` next to `_site`. Folders ending in `_NotActive` are skipped, so Future City stays hidden until it's renamed. On 2026-12-09 its Content folder is empty; Anna chose to leave it out until it has media (her brief calls it "Korek: Future Office"; its Info.docx says "Korek: Future City").
- **Order:** highest number first, which is newest first. That gives: BandBox, Slay Animation, Derelict Corridor, Old West, Dark Ruins, Riverbank, City After Attack.
- **Text:** `Info.docx` holds `## Title`, `## Description`, `## Software`, plus a new `## Categories` section.
  - Lines starting with `-` become bullet lists, and `1.` becomes numbered lists.
  - A normal Word hyperlink becomes a link. The existing form (a URL ending in `|` right after "Karim Yasser") becomes a link on his name. It's applied to every mention, including Slay Animation, which has no URL.
- **Site-wide details** that aren't in the folders (email, LinkedIn and ArtStation URLs, domain) live in one small settings file, `builder/site.json`. `Bio.docx` provides the name, title and bio.
- **Media** (`Content/`):
  - The file with "Thumbnail" in its name is the grid tile. It doesn't appear on the project page unless it's the project's only image.
  - Everything else appears in filename order.
  - Captions come from file names: "Breakdown" from `BreakDown`/`BreakdownVid`, and "Before / After" from `BeforeAfter`. Final videos and stills get no caption.
- **Web address:** taken from the folder name, e.g. `annamaslenko.com/projects/relight-old-west/`.

### Home page

- One screen: the header, then the current project's clip filling the screen edge to edge, then its title in wide Archivo with the categories in IBM Plex Mono under it. Nothing is laid over the render: no scrim, gradient or panel.
- Each clip plays 8 seconds (a still 6), then fades over 0.9 s into the next project's. Newest project first; after the last it starts again.
- Numbered buttons 01 to 07 at the right jump to a project; the current number fills a thin amber line while its clip plays. A Pause button stops it, and "All projects →" right after it goes to the Projects page. On phones and portrait tablets there is no room beside the numbers, so the link takes its own line under them.
- The clips are made by the build: a 9 second part of one video per project, silent, cut to 16:9, in 1080p and 720p (phones get the 720p one), with the first frame as the poster. Which video and which part is set in builder/site.json under "reel"; a project with no setting plays the start of its first finished video, and a project with no video (Dark Ruins) shows its first still, full screen (Anna, 2026-12-10); the thumbnail only if it is the only image. A project can also be set to show a still instead of its video: Old West shows 01_Still (Anna, 2026-12-10).
- Slay has black bars baked into its video around a 2.39:1 picture; the page zooms that clip just enough to hide them.
- On phones and portrait tablets the clip shows its whole 16:9 frame with the title, numbers and Pause under it.
- Visitors who ask their system for reduced motion get the still first frames and nothing plays until they press Play. A hidden browser tab stops the clip.

### Projects page grid

- 3 columns on desktop, 2 on tablets, 1 on phones. 16:9 tiles, 8 px gaps, max width 1440 px, 32 px side padding.
- The project title sits under each tile in small, wide Archivo, with its categories in IBM Plex Mono, muted, separated by "·".
- Thumbnails are cropped to 16:9. Five squares (1500×1500) have the Unreal logo baked in from about 72% down, so their 16:9 window ends at 69% of the height, above the logo (Anna approved the crops 2026-12-09). The Korek thumbnails are already 16:9.
- Hover only brightens the tile slightly. No zoom, gradient, shadow or animation.
- Address `/projects/`. The heading "Projects", the filters, then the grid, newest first.
- Filters are hashtags in rounded pills, IBM Plex Mono Bold, grey outline; the chosen one has an amber outline and hover turns them amber. They switch instantly with no page reload, and the choice is in the address (`/projects/#lighting`), so it can be shared.

### Project page

- On wide screens (over 1024 px) the videos and images run in one unbroken column, 8 px apart, with the text in a column beside them on the right (Anna, 2026-12-10). The page is up to 1920 px wide, wider than the other pages, so the visuals stay about as large as before on big screens.
- The text: the title in wide Archivo and the categories, the short description (the first paragraph of her Description), the technical breakdown (the rest of it, as she wrote it), and the software as amber tags, one per program, like the kinds of work on the Resume (Anna, 2026-12-10).
- The text stays in view while the visuals scroll when it fits on the screen; a longer text scrolls with the page so none of it is cut off.
- Portrait videos are centred in the column and kept within the screen height.
- On phones and tablets: the first visual, then the text, then the rest of the visuals.
- At the end, links to the previous and next project and back to all work.
- The first video autoplays muted and loops, with controls so viewers can turn sound on. Other videos play on click.
- Stills open full size in a viewer (arrow keys, Esc to close), without animation.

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

The layout is "Quiet Cinema" from Anna's first brief (2026-12-09). Type and colour come from her second brief the same evening: a warm near-black page under one sodium streetlight.
- Colours: background #0F0F10 (near-black, slightly warm), cards and placeholders #1A1A1C (dark charcoal), main text #ECE8E1 (warm off-white), secondary text #8A867F (warm grey), and one accent, sodium streetlight amber #E8A23B.
- Her three rules: the accent only on things you can click (links, hover, the active tab underline, keyboard focus); no coloured panels or gradients next to the renders; the grey only for small labels, the off-white for body text. Contrast: off-white 15.7:1, grey 5.3:1, amber 8.8:1 on the background.
- Fonts: Archivo, expanded (wide), SemiBold to Bold, for the name, page headings and project titles. Inter Regular for descriptions and the bio, and in small uppercase for the interface labels (tagline, menu, tabs, section labels). IBM Plex Mono for metadata, set like render info: categories, software, dates, captions, the image counter. All three are hosted with the site rather than loaded from Google, so nothing goes out to third parties.
- Name in Archivo Bold, expanded, 22 px on every page (see 23). Tagline and menu in Inter 13 px, uppercase, letter spacing 0.08em, warm grey. The chosen filter pill has an amber outline; hover turns links and titles amber, and thumbnails brighten.
- No engine logos or badges on thumbnails, no gradients, no shadows, no animation. Left aligned, generous spacing, no decorative elements.
- No em or en dashes in the site's own wording. A title written with a spaced dash is shown with a colon instead (BandBox Studio: Cinematic Product Teaser).
- The footer shows "© year Anna Maslenko" on the left (the year comes from the build) and the email, LinkedIn and ArtStation icons on the right (since 2026-12-11); on phones the icons come first. Anna asked for the usual copyright line on 2026-12-09, replacing the email-only footer of the Quiet Cinema brief.
- Designed at 1440 px desktop and 390 px mobile.
- Small "AM" icon for the browser tab.
- Each page gets a title, description and share image, so links posted on LinkedIn show a preview.
- Keyboard focus is visible, and motion is reduced for visitors who ask for it.

### Hosting and going live

- **Hosting:** the public GitHub repo `annamas3d/portfolioweb`, served by GitHub Pages from `docs/`, with free HTTPS. (Planned as `annamas3d.github.io`; Anna created `portfolioweb` and chose to keep it, 2026-12-09.)
  - With the custom domain the site is served from the root of annamaslenko.com, so the root-relative links work. The github.io address forwards to the domain.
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

Exact spacing and type sizes within the brief; the encoder settings that come out of the quality check; build script structure.

## Calls Claude made (Anna, check these)

1. Category for each project (list above).
2. Newest-first order based on folder number.
3. The first video on a project page autoplays muted and loops.
4. Thumbnails don't repeat on their own project page (Dark Ruins was the exception until its stills arrived, 2026-12-10).
5. Videos at 1920 px wide unless the quality check shows they need more.
6. Inter typeface, no analytics.
7. The Old West before/after image stays side by side, with no slider.
8. About page gets Experience, Skills and Software from the screenshots in `Bio.docx`, as plain text and tags without software logos.
9. The repo was planned as `annamas3d.github.io`; Anna kept `portfolioweb`, which works the same once the domain is connected.
10. Future City's Info.docx also gets a Categories line (Environment Art, Lighting, Cinematics), so it works as soon as it's renamed to active.

Calls Claude made for the Quiet Cinema restyle (2026-12-09):

11. "BandBox" keeps the capital B from her Info.docx and description; the brief wrote "Bandbox". Only the dash in the title changes to a colon.
12. On a project page, the first paragraph of the Description is the short description and the rest is the technical breakdown. Videos and images after the first come after the text.
13. The availability line sits on the home page under the tagline, and stays on the Contact page. (Anna removed it from the home page on 2026-12-09; it is on Contact only.)
14. The footer drops the "© year" line and the LinkedIn and ArtStation links (they stay on Contact), so it shows the email only, as the brief says.
15. Thumbnail and share images use the logo-free 16:9 crop.

Calls Claude made for the sodium light type and palette (2026-12-09):

16. Archivo goes on page headings (Projects, Resume, Contact) as well as the name and project titles, since the brief gives it the Headings role. Job titles on the Resume stay in Inter.
17. IBM Plex Mono is used for metadata only, in normal case. The menu, tabs, tagline and section labels stay in small uppercase Inter, so the mono reads as render info rather than decoration.
18. Software and skills become one mono line separated by "·" instead of grey pills, following her "UE5 · Blender · DaVinci" example. On the Resume they are off-white, because there they are the content; on project pages they stay grey as metadata. No years are shown, since the Info.docx files have none.
19. Name sizes: up to 60 px on the home page (expanded Bold is much wider than the old serif), 22 px on other pages; 34 px on a 360 px phone so it never wraps.

20. Footer: besides the copyright line Anna asked for, LinkedIn and ArtStation return next to the email, as most portfolio footers have them (this reverses call 14). The copyright line is set in IBM Plex Mono like other metadata.
21. Resume: each job lists its kinds of work as tags under the company and dates (Anna's list, 2026-12-09), kept in builder/site.json. They are small tags in IBM Plex Mono, amber on a faint amber fill at Anna's request; filled with no outline, so they do not look like the outlined filter buttons. Her wording kept, with spelling and capitals evened out: "VR/AR Experiences for Businesses", "360 Videos".
22. Resume software shows as logos in the text colour, the name on hover and for screen readers (Anna, 2026-12-09). The SVGs live in builder/logos/, named after the program; a program without a file shows its name. Four come from Simple Icons (CC0): Unreal Engine, Blender, Unity, DaVinci Resolve. The other ten are the makers’ own icons from adobe.com, autodesk.com (3ds Max, Maya, MotionBuilder, so the three Autodesk tiles match), maxon.net and marvelousdesigner.com, redrawn in one colour with the letters cut out (Anna OK’d the download, 2026-12-09). The Autodesk tiles keep their fold as two greys. All 14 fit one row at desktop width (gap 26px).
23. Home and Projects swapped roles (Anna, 2026-12-09, after the mockup at /mockup/): the home page plays one project at a time, full screen; the grid moved to Projects with bold hashtag pill filters. The big name header went with the old home page; every page now has the same header. The mockup's clip choices carried over, BandBox from 44.6 s (its wide stage shot survives the 16:9 cut).
24. Small changes (Anna, 2026-12-10): "All projects" moved next to the home page numbers; the project page puts the text beside one column of visuals, with software as amber tags; Resume skills became Real-time Lighting, Real-time Rendering, Physically Based Lighting, Art Direction and Sequencer in place of the cinematic and software entries (Unreal Engine, Unity, Blender stay under Software); Substance 3D Designer, Maya, MotionBuilder and Marvelous Designer left the Software list (their logo files stay in builder/logos/ in case they come back). This replaces the grey software line on project pages from call 18.
25. Search (2026-12-11): the home page carries structured data for search engines (schema.org WebSite and Person: name, title, Prague, the description, skills, LinkedIn and ArtStation), without the email, which stays hidden from scrapers. The home page's hidden main heading is her name and title instead of "Selected work". Pages without their own description use one short sentence from builder/site.json ("description") instead of the whole bio; project pages keep their own summary.
26. Image search (2026-12-11): every published picture and video carries her name, "01-still-anna-maslenko-1920.avif", including thumbnails, share images and home clips, and project pictures are described as "Relight: Old West by Anna Maslenko, image 1" (tiles: "Relight: Old West by Anna Maslenko"). The build adds this, so her own files keep their names and new files get it automatically. The name comes from Bio.docx.
27. Contacts as icons (Anna, 2026-12-11, "I want my data to be protected"): the Contact page and every footer show email, LinkedIn and ArtStation as icons, each with its name on hover. The email address is nowhere in the pages: the icon carries it reversed, and assets/js/mail.js turns it into a mailto link when someone points at or clicks it, copies it and says "Email copied: ...", for people with no mail app set up. Bots that collect addresses find nothing; a person still reaches her in one click. The footer joined in because it showed the address on every page. The Resume software logos show their names on hover the same way (in place of the slow browser tooltip), and under each logo on phones and tablets, where there is no hover.
28. New project 09 HD World Animated Poster, and two new categories (Anna, 2026-12-11): Art Direction (also on BandBox) and Motion Design, both filters on Projects. With Anna's OK Claude made its Content folder, moved her video in, and added 00_Thumbnail.png: the finished poster frame at 15 s, cut to 16:9 with the title and the TV wall. The video is portrait (4:5) with sound: the project page keeps the sound and fits it to the screen height; the home clip is its first 9 s, cut to the wide middle of the poster.
