# annamaslenko.com Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static portfolio site for Anna Maslenko, generated from her numbered project folders, previewed locally and published to GitHub Pages at annamaslenko.com.

**Architecture:** A Node build script (`builder/build.mjs`) reads `../NN_*` folders (Info.docx + Content/) and `../Bio.docx`. It compresses images with sharp and videos with ffmpeg, caching results so unchanged files aren't redone, and writes plain HTML/CSS/JS into `docs/`, which GitHub Pages serves. Pages are rendered by small template functions that return HTML strings. There's no front-end framework. The grid is a pure-CSS justified layout, and JS only handles the filter and the image viewer.

**Tech Stack:** Node 24 (ES modules), `node:test`, `jszip` (read/write .docx), `sharp` (images), `ffmpeg-static` (video), `@fontsource-variable/inter` (self-hosted font). No other runtime deps.

**Spec:** `_site/DESIGN.md` (approved 2026-12-09). Read it before starting any task.

**Paths:** `SRC` = `C:\0_MAIN_MATERIALS\_WEBSITE` (Anna's material, read only except Task 2). `SITE` = `SRC\_site` (git repo root; all commands run here). Plans live in `SITE/plans/` because `docs/` is the published folder.

## Global Constraints

- Never write inside `SRC` except Task 2's one-time Info.docx edits, made after backing up to `SITE/.backup/2026-12-09/<folder>/Info.docx`.
- Folders matching `^\d+_` next to `_site` are projects. Skip names ending `_NotActive`. Order by leading number, highest first.
- Categories, in filter order: Cinematics (`cinematics`), Lighting (`lighting`), Environment Art (`environment-art`). The filter bar reads ALL / CINEMATICS / LIGHTING / ENVIRONMENT ART.
- Nav: Home, About, Contact. No Resume.
- Video: H.264 MP4, `+faststart`, max width 1920 (setting), every output file < 95 MB. Total `docs/` warns > 700 MB and fails > 950 MB.
- Images are never served as source PNGs: AVIF + JPEG fallback, chroma 4:4:4.
- No third-party requests from pages: no Google Fonts, analytics, cookies or embeds.
- All site URLs are root-relative (`/about/`), and pages live at `/`, `/about/`, `/contact/`, `/projects/<slug>/`.
- `docs/` must contain `CNAME` (`annamaslenko.com`), `.nojekyll`, `404.html`, `robots.txt`, `sitemap.xml`.
- Dev commits never include `docs/`. Only `publish.bat` commits it.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Anyone-facing copy is plain and short, in the voice of Anna's own texts. No long dashes in visible copy.

## Review Focus

1. **A broken or incomplete Info.docx** (missing `##Title`, misspelled category, no Content files). The build must stop with a message naming the folder and the problem, never publish a half-empty page. Test in Task 3.
2. **Media file names with uppercase extensions, spaces or accents** (`Still 2.PNG`, `.MP4`). They must still be classified and produce URL-safe output names. Test in Task 3.
3. **Videos with no audio track or odd frame rates.** Encoding must not fail on missing audio. Test in Task 5.
4. **A project renamed, removed or set `_NotActive` between builds.** Its old pages and media must be deleted from `docs/` and dropped from sitemap and grid. Test in Task 4 (prune) and Task 6 (build).
5. **Info.docx re-saved by Word later** (text split across runs, Word's own bullet/number lists, real hyperlinks). The reader must join runs, turn numbered paragraphs (`w:numPr`) into `- ` lines, and hyperlinks into `[text](url)`. Test in Task 1.

---

### Task 1: Project scaffold and Word reader

**Files:**
- Create: `package.json`, `.gitignore`, `builder/lib/docx.mjs`, `tests/helpers.mjs`, `tests/docx.test.mjs`

**Interfaces:**
- Produces:
  - `readDocxText(filePath: string): Promise<string>` returns the document as text. `w:br` and each paragraph end become `\n`, runs in a paragraph are joined, XML entities are decoded, and images are ignored. A paragraph with `w:numPr` is prefixed `- `. A `w:hyperlink` becomes `[text](url)`, with the url taken from `word/_rels/document.xml.rels`.
  - `parseSections(text: string): Record<string, string>` treats lines matching `/^##\s*(.+?)\s*$/` as section starts. Keys are lowercased with inner whitespace collapsed (`"work title"`). Values are the following lines up to the next marker, trimmed, with inner newlines kept. Text before the first marker is ignored.
  - `editDocxXml(filePath: string, edit: (xml: string) => string): Promise<void>` rewrites `word/document.xml` in place and keeps every other zip entry.
  - `tests/helpers.mjs`: `makeDocx(path, paragraphs: string[][], opts?)`. Each paragraph is an array of lines joined by `<w:br/>`. `opts.numbered` holds paragraph indexes that get `w:numPr`, and `opts.links` is `[{text, url}]` appended as hyperlinks. Also `tmpDir(): Promise<string>`.

- [ ] **Step 1: Scaffold.** Run `git init -b main` in `SITE`. Create `package.json` with `"type": "module"` and scripts:
  - `"build": "node builder/build.mjs"`
  - `"preview": "node builder/preview.mjs"`
  - `"test": "node --test \"tests/**/*.test.mjs\""`

  Add the deps above with `npm install jszip sharp ffmpeg-static @fontsource-variable/inter`. `.gitignore` lists: `node_modules/`, `.cache/`, `.backup/`.

  If `git config user.name` is empty, stop and ask Anna which name and email to commit under. Set them repo-local only.
- [ ] **Step 2: Write failing tests** in `tests/docx.test.mjs`:
  - `reads the Info.docx layout`: a fixture shaped like the real files: `["## Title ", "", "Relight: Slay Animation", "", "##Description", "", "Night scene."]`, then `["Second paragraph &amp; more."]`, then `["Part of the program.", "##Software", "Unreal Engine, DaVinci Resolve"]`. Assert `parseSections(text)` deep-equals `{title: "Relight: Slay Animation", description: "Night scene.\n\nSecond paragraph & more.\n\nPart of the program.", software: "Unreal Engine, DaVinci Resolve"}`.
    - Normalise: collapse 3+ newlines to 2.
  - `joins runs split by Word`: one paragraph whose text "Derelict" is split over two `<w:r>` elements. The text contains `Derelict`.
  - `numbered paragraphs become dash lines`: a paragraph with `w:numPr` reads as `- Item`.
  - `hyperlinks become markdown links`: the text contains `[Karim Yasser](https://www.artstation.com/karimyasser1)`.
  - `editDocxXml round-trips`: insert a paragraph, re-read, and the new text is present. The zip entry list is unchanged.
- [ ] **Step 3: Run** `npm test`. Expected: FAIL, module not found.
- [ ] **Step 4: Implement** `builder/lib/docx.mjs`. Use a single regex token pass over `document.xml` (tokens: `w:t`, `w:br`, `w:tab`, paragraph open with `w:numPr` lookahead, `</w:p>`, hyperlink open/close). No XML library.
- [ ] **Step 5: Run** `npm test`. Expected: PASS. Then run `node -e` to print `parseSections(await readDocxText('../07_Relight_SlayAnimation/Info.docx'))`. It shows title, description and software exactly as in the file.
- [ ] **Step 6: Commit** `package.json package-lock.json .gitignore builder tests DESIGN.md plans` with message `feat: scaffold builder and Word reader`.

### Task 2: One-time Info.docx edits (categories and typo)

**Files:**
- Create: `builder/tools/edit-info-docx.mjs`

**Interfaces:**
- Consumes: `readDocxText`, `parseSections`, `editDocxXml` (Task 1).

- [ ] **Step 1: Implement the tool.** It holds this exact map, folder → `##Categories` value:
  - `01_Korek_CityAfterAttack`, `02_Korek_Riverbank`, `03_Korek_FutureCity_NotActive`: `Environment Art, Lighting, Cinematics`
  - `04_Relight_DarkRuins`, `05_Relight_OldWest`, `06_Relight_DerelictCorridor`: `Lighting`
  - `07_Relight_SlayAnimation`: `Lighting, Cinematics`
  - `08_Bandbox_CinematicProductTeaser`: `Cinematics, Lighting, Environment Art`

  For each folder, in this order:
  1. Copy `Info.docx` to `.backup/2026-12-09/<folder>/Info.docx`, and refuse to overwrite an existing backup.
  2. Skip the insert if `parseSections` already has `categories`.
  3. Otherwise insert `<w:p><w:r><w:t>##Categories</w:t></w:r><w:r><w:br/></w:r><w:r><w:t>VALUE</w:t></w:r></w:p>` before the last `<w:sectPr`.
  4. For `06_…` only, replace `Redelict` with `Derelict`. Abort that file if the string isn't found and the title isn't already `Relight: Derelict Corridor`.

  Print one line per folder (`added`, `skipped`, `typo fixed`).
- [ ] **Step 2: Dry check.** Run against a copy first. Copy `SRC/07_…/Info.docx` into a temp dir, point the tool at it with `--root <tmp>`, and run it twice. The first run prints `added`, the second `skipped`. `readDocxText` shows `categories: "Lighting, Cinematics"`.
- [ ] **Step 3: Run for real** with `node builder/tools/edit-info-docx.mjs`, which defaults to root `..`. Expected: 8 `added`, 1 `typo fixed`, and 8 backups exist.
- [ ] **Step 4: Verify.** For every folder, `parseSections` gives the expected categories, and `06`'s title is `Relight: Derelict Corridor`.
- [ ] **Step 5: Commit** `builder/tools` with message `chore: add categories to Info.docx files`. Backups are gitignored.

### Task 3: Content model (projects, bio, text formatting)

**Files:**
- Create: `builder/site.json`, `builder/lib/text.mjs`, `builder/lib/projects.mjs`, `tests/text.test.mjs`, `tests/projects.test.mjs`

**Interfaces:**
- Consumes: `readDocxText`, `parseSections`.
- Produces:
  - `slugify(folderName: string): string`. Strips `^\d+_`, splits on `_`, spaces and CamelCase boundaries, removes accents, lowercases, and joins with `-`. Example: `06_Relight_DerelictCorridor` → `relight-derelict-corridor`.
  - `fileBase(fileName: string): string` gives URL-safe output names for media. It drops the extension, removes accents, lowercases, and turns each run of non-alphanumerics into `-`. It keeps the leading number, so `03_Still.png` and `04_Still.png` don't collide: `03_Still.png` → `03-still`, `Still 2.PNG` → `still-2`. `makeImageSet`/`encodeVideo` callers pass this as `base`.
  - `escapeHtml(s: string): string`
  - `formatBody(text: string, people: Record<string,string>): string` (HTML):
    - Strip link markers `/https?:\/\/[^\s|]+\|/g`.
    - Each non-empty line becomes a block. Consecutive `^[-•]\s+` lines form a `<ul>`, and `^\d+[.)]\s+` lines form an `<ol>`.
    - In `<ul>` items, a lead before `:` of up to 40 chars becomes `<strong>`.
    - A line ≤ 40 chars ending in `:` becomes `<h3>`. Other lines become `<p>`.
    - `My part:` at a paragraph start becomes `<strong>My part:</strong>`.
    - `[text](url)` becomes `<a href="url" rel="noopener">text</a>`.
    - Every name in `people` is linked the same way.
    - All text is escaped first.
  - `plainSummary(text: string, max = 160): string` is the plain text of the description, markers stripped, cut at a word boundary with `…`.
  - `classifyMedia(fileName: string): "image" | "video" | null`. Case-insensitive: `.png .jpg .jpeg .webp` → image, `.mp4 .mov .webm` → video.
  - `isThumbnail(fileName: string): boolean` matches `/thumbnail/i`.
  - `captionFor(fileName: string): string | null`. `/before_?after/i` → `"Before / After"`, `/break_?down/i` → `"Breakdown"`, otherwise `null`.
  - `scanProjects(sourceRoot: string, site: Site): Promise<Project[]>`. A `Project` is `{ number, folder, slug, title, descriptionText, descriptionHtml, summary, software: string[], categories: string[] /* ids */, thumbnail: string /* abs path */, media: { kind: "image"|"video", src: string, caption: string|null }[] }`.
    - `media` excludes the thumbnail unless it's the only image or video.
    - Media is sorted by filename with `localeCompare(numeric)`.
    - It throws `Error` with the folder name for: no title, an unknown category label, no thumbnail and no image, or a missing Info.docx.
  - `readBio(bioPath: string, site: Site): Promise<Bio>`. A `Bio` is `{ name, title, summaryHtml, summaryText }`, from sections `name`, `work title` and `professional summary`.
  - `loadSite(): Promise<Site>` reads `builder/site.json`.
- `builder/site.json` holds exactly:
  - `domain: "annamaslenko.com"`, `siteUrl: "https://annamaslenko.com"`, `email: "anna.maslenko3d@gmail.com"`, `location: "Prague, Czech Republic"`
  - `availability: "Open to full-time roles and long-term freelance, remote or on site."`
  - `links: { linkedin: "https://www.linkedin.com/in/anna-maslenko/", artstation: "https://www.artstation.com/anna_mas" }`
  - `people: { "Karim Yasser": "https://www.artstation.com/karimyasser1" }`
  - `categories: [{id:"cinematics",label:"Cinematics"},{id:"lighting",label:"Lighting"},{id:"environment-art",label:"Environment Art"}]`
  - `experience`:
    - Unreal Engine Artist · Punctum Images · June 2025 – Present · Prague, CZ · "Sole artist on an automotive brand's country configurator. 80+ cinematic stills and videos, re-commissioned by the client in 2026."
    - 3D Artist · Precismo · January 2025 – March 2025 · Prague, CZ · "Ran the 3D-scan-to-web pipeline: retopology, retexturing and a Blender explainer animation."
    - 3D Artist · YORD · August 2019 – December 2024 · Prague, CZ · "Generalist across the full pipeline for VR, AR and CGI video: environments, lighting, optimisation and MetaHumans. Worked on Cooper's Clean Air Quest, an Auggie Award winner."
    - Fields: `role, company, period, place, text`.
  - `skills`: Cinematic Lighting, Cinematic Rendering, Unreal Engine, Unity, 3D Modeling, Environment Design, Texturing, Blender, VR, AR, MetaHuman
  - `software`: Unreal Engine, Blender, Unity, DaVinci Resolve, Substance 3D Painter, Substance 3D Designer, ZBrush, 3ds Max, Maya, MotionBuilder, Marvelous Designer, Photoshop, After Effects, Premiere
  - `images: { thumbWidths: [640,1280,1920], stillWidths: [1280,1920,2560], avifQuality: 70, jpegQuality: 90 }`
  - `video: { maxWidth: 1920, crf: 16, preset: "slow", audioBitrate: "192k", posterAt: 1 }`

- [ ] **Step 1: Write failing tests**:
  - `slugify` covers all 8 real folder names plus `"05_Starý Most"` → `stary-most`.
  - `fileBase("03_Still.png") === "03-still"`, `fileBase("Still 2.PNG") === "still-2"`, `fileBase("Před_Po.jpg") === "pred-po"`.
  - `formatBody`:
    - The Derelict text's numbered list gives an `<ol>` with 4 `<li>`.
    - BandBox's `- Scale & Cinematography: …` gives `<li><strong>Scale &amp; Cinematography:</strong>`.
    - `Technical Breakdown:` gives `<h3>`.
    - `Karim Yasser.https://www.artstation.com/karimyasser1|` gives a link on the name and no raw URL.
    - `<script>` comes out escaped.
  - `classifyMedia("Still 2.PNG") === "image"`, `classifyMedia("a.MP4") === "video"`, `classifyMedia("notes.txt") === null`.
  - `captionFor("03_BeforeAftert.jpg") === "Before / After"`, `captionFor("02_BreakdownVid.mp4") === "Breakdown"`, `captionFor("01_Video_Fin.mp4") === null`.
  - `scanProjects` on a temp fixture (folders `01_A_One`, `02_B_Two`, `03_C_Three_NotActive`, with Info.docx via `makeDocx` and tiny PNG/MP4 placeholder files):
    - It returns `[02, 01]` in that order and skips `_NotActive`.
    - It maps `"Environment Art, Lighting"` to `["environment-art","lighting"]`.
    - A thumbnail-only project gets `media` = [thumbnail].
    - It throws `/01_A_One.*title/i` when the title is missing, and `/Categorie|unknown category/i` for a bad label.
- [ ] **Step 2: Run** `npm test`. Expected: the new tests fail.
- [ ] **Step 3: Implement** `text.mjs`, `projects.mjs` and `site.json`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS. Then print `scanProjects('..')` as title + slug + categories + media count. Expected, in order:
  - BandBox 3 images
  - Slay 3 videos
  - Derelict 2 videos + 4 images
  - Old West 2 images + 1 video
  - Dark Ruins 1 image (its thumbnail)
  - Riverbank 1 video
  - City After Attack 1 video
- [ ] **Step 5: Commit** with message `feat: read projects and bio from folders`.

### Task 4: Image pipeline, cache and prune

**Files:**
- Create: `builder/lib/context.mjs`, `builder/lib/images.mjs`, `builder/lib/prune.mjs`, `tests/images.test.mjs`, `tests/prune.test.mjs`

**Interfaces:**
- Produces:
  - `createContext({ docsDir, cacheFile, site }): Promise<Ctx>`. A `Ctx` is `{ docsDir, site, outputs: Set<string> /* rel paths, "/" separators */, isFresh(rel, key): boolean, record(rel, key), saveCache(): Promise<void> }`.
    - The cache file is `.cache/media.json`.
    - `isFresh` is true only if the file exists in `docsDir` and the stored key equals `key`.
  - `sourceKey(srcPath: string, settings: object): Promise<string>` returns a sha1 of the path, size, mtimeMs and `JSON.stringify(settings)`.
  - `makeImageSet(ctx, { src, relDir, base, widths, full }): Promise<ImageSet>`. An `ImageSet` is `{ width, height, avif: {w, url}[], jpg: {w, url}[], full: string | null }`.
    - Widths larger than the source are dropped, but at least the source width is kept.
    - File names are `${base}-${w}.avif|jpg` and `${base}-full.jpg`.
    - URLs are root-relative (`/media/<slug>/…`).
    - Every file is added to `ctx.outputs`. Cached files are skipped.
    - AVIF uses `{quality: avifQuality, chromaSubsampling: "4:4:4"}`. JPEG uses `{quality: jpegQuality, mozjpeg: true, chromaSubsampling: "4:4:4"}`.
  - `makeOgImage(ctx, { src, relDir }): Promise<string>` produces 1200×630 `og.jpg` with cover/attention crop and returns its URL.
  - `prune(docsDir: string, keep: Set<string>): Promise<string[]>` deletes every file under `docsDir` that isn't in `keep`, removes empty folders, and returns the deleted rel paths. It never touches anything outside `docsDir`.

- [ ] **Step 1: Write failing tests**:
  - From a generated 3000×2000 PNG with gradients, `makeImageSet` with widths `[1280,1920,2560]` and `full: true` writes 7 files. The first AVIF URL starts with `/media/`, and `width`/`height` are 3000/2000.
  - A second call with an unchanged source doesn't rewrite (the file mtime is unchanged).
  - A 500 px source with widths `[1280]` yields one variant at 500.
  - `makeOgImage` gives a 1200×630 image.
  - `prune`: with `keep = {a.html, media/x/1.jpg}` and the extra files `media/y/2.jpg` and `old/index.html`, it deletes exactly the extras, removes `media/y` and `old`, and leaves a sibling folder outside `docsDir` untouched.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** with message `feat: image pipeline with cache and prune`.

### Task 5: Video pipeline and quality check (Anna signs off here)

**Files:**
- Create: `builder/lib/video.mjs`, `builder/tools/quality-check.mjs`, `tests/video.test.mjs`

**Interfaces:**
- Consumes: `Ctx`, `sourceKey` (Task 4).
- Produces:
  - `ffmpegArgs(src: string, out: string, v: VideoSettings): string[]`. Contains:
    - `-map 0:v:0 -map 0:a:0?`
    - `-c:v libx264 -preset <preset> -crf <crf> -profile:v high -pix_fmt yuv420p`
    - `-vf scale='min(<maxWidth>,iw)':-2:flags=lanczos`
    - `-x264-params aq-mode=3`
    - `-c:a aac -b:a <audioBitrate>`
    - `-movflags +faststart`
    - `-y`
  - `runFfmpeg(args: string[]): Promise<void>` spawns `ffmpeg-static`. On a non-zero exit it rejects with the last 20 stderr lines.
  - `encodeVideo(ctx, { src, relDir, base }): Promise<VideoAsset>`. A `VideoAsset` is `{ url, poster: string /* url */, width, height, bytes }`.
    - The poster is a frame at `posterAt` seconds from the encoded file, saved as JPEG q85, with dims read by sharp.
    - It throws if the output is ≥ 95 MB, naming the file and suggesting a higher CRF.

- [ ] **Step 1: Write failing tests**:
  - `ffmpegArgs` contains each flag above with values from `site.json`.
  - With a silent 2 s 2560×1440 `testsrc2` clip (made by `makeVideo` in helpers via lavfi), `encodeVideo` succeeds. The output is 1920 wide, the poster exists, and `bytes > 0`.
  - A second run is a cache hit (no re-encode, mtime unchanged).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Quality check tool.** `node builder/tools/quality-check.mjs [videoPath]` defaults to `../06_Relight_DerelictCorridor/Content/01_Video_Fin.mp4`.
  - It encodes with `site.json` settings into `.cache/quality-check/`.
  - It grabs frames at 3 s, 8 s and 12 s from the original (scaled to the output width with lanczos) and from the encode, as PNG.
  - It writes `.cache/quality-check/index.html`. For each time, the page shows the original and compressed frames at 100% in the same spot. Clicking toggles between them, and a label shows which is visible. File sizes and settings are shown at the top.
- [ ] **Step 6: Run it, then show Anna.** Open the page in the browser pane, check it yourself first by toggling each frame and looking at fog and dark gradients, then send it to Anna.
  - **STOP and wait for her verdict.** If she sees banding or softness, adjust `video.crf` (lower), `video.maxWidth` (2560) or `preset` in `site.json`, and repeat Step 6.
  - Record the approved settings in `DESIGN.md` under "Media processing".
- [ ] **Step 7: Commit** with message `feat: video pipeline and quality check`, including `site.json` and `DESIGN.md`.

### Task 6: Page templates and build

**Files:**
- Create: `builder/templates/layout.mjs`, `home.mjs`, `project.mjs`, `about.mjs`, `contact.mjs`, `notfound.mjs`, `builder/build.mjs`, `tests/templates.test.mjs`, `tests/build.test.mjs`

**Interfaces:**
- Consumes: everything above.
- Produces:
  - `layout({ site, bio, title, description, path, ogImage, active, body }): string` returns a full HTML document.
    - `<title>` is `${title} | Anna Maslenko`, except on home, where it's `Anna Maslenko | Real-Time & Cinematic Lighting Artist`.
    - It includes the meta description, canonical `siteUrl+path`, `og:title/description/image/url`, `twitter:card=summary_large_image`, favicons, `/assets/fonts/inter/index.css` and `/assets/css/site.css`.
    - The header has the name linking to `/` and the bio title. The nav links Home `/`, About `/about/`, Contact `/contact/`, and the link matching `active` gets `aria-current="page"`.
    - The footer has `© <year> Anna Maslenko` plus Email, LinkedIn and ArtStation links.
  - `homePage({ site, bio, tiles }) : string`. A tile is `{ project, thumb: ImageSet }`.
    - The filter is a `<nav class="filter">` with `<a href="#all">All</a>` then one `<a href="#<id>">` per category.
    - Each tile is `<a class="tile" href="/projects/<slug>/" data-categories="<ids space-separated>" style="--a:<w/h to 3 decimals>">`. It holds `<picture>` (avif srcset + jpg img with `width`/`height`, `loading` eager for the first 6 and lazy after, alt = title) and `<span class="tile-title">`.
    - The scripts are `/assets/js/filter.js` (defer).
  - `projectPage({ site, bio, project, assets, prev, next }): string`. `assets` is in media order: `{kind:"image", set: ImageSet, caption}` or `{kind:"video", video: VideoAsset, caption}`.
    - Order: `<h1>` title, `.description` (descriptionHtml), `<ul class="software">` tags, then `.media` blocks.
    - The first video gets `autoplay muted loop playsinline`, the rest `playsinline preload="metadata"`, and all get `controls`, `poster`, `width` and `height`.
    - Images are `<a class="zoom" href="<full>">` wrapping `<picture>` with `sizes="(max-width: 1920px) 100vw, 1920px"`.
    - Captions are `<figcaption>`.
    - Prev/next are links (prev = newer, next = older, no wrap) plus "All work" → `/`.
    - The script is `/assets/js/lightbox.js` (defer).
  - `aboutPage({ site, bio })` has the bio summaryHtml, then Experience (`role`, `company`, `period · place`, `text`), Skills tags, Software tags, and contact links.
  - `contactPage({ site, bio })` has the availability line, the location, email as a `mailto:` link with the address HTML-entity-encoded, LinkedIn and ArtStation.
  - `notFoundPage({ site, bio })`.
  - `build({ sourceRoot = "..", siteDir = "." } = {}): Promise<BuildReport>`. A `BuildReport` is `{ projects: number, written: number, encoded: number, pruned: string[], totalBytes: number, warnings: string[] }`.
    - It writes every page and asset.
    - It copies `builder/assets/**` to `docs/assets/` and `node_modules/@fontsource-variable/inter/{index.css,files/}` to `docs/assets/fonts/inter/`.
    - It renders favicons from `builder/assets/favicon.svg` (32 px PNG, 180 px apple-touch).
    - It writes `CNAME`, `.nojekyll`, `robots.txt` and `sitemap.xml`, registers all of them in `ctx.outputs`, and runs `prune`.
    - It enforces the size limits. The home `ogImage` is the first project's.
    - When run as a CLI (`node builder/build.mjs`), it prints a short summary and exits 1 with the message on error.

- [ ] **Step 1: Write failing tests** (template tests use plain objects, no files):
  - Home:
    - 3 categories give 4 filter links in the order All, Cinematics, Lighting, Environment Art.
    - A tile has the right `href`, `data-categories="cinematics lighting"` and `--a:1.778` for a 3840×2160 thumb.
    - Tiles 7+ have `loading="lazy"`.
  - Project:
    - Only the first video has `autoplay`.
    - A thumbnail-only project renders one image.
    - The caption "Before / After" appears as `<figcaption>`.
    - The first project has no prev link.
  - Layout:
    - About is `aria-current` on the about page.
    - There's no `fonts.googleapis` anywhere in the output.
    - The canonical is `https://annamaslenko.com/about/`.
  - Contact: the address doesn't appear in plain text in the HTML, but decoding entities finds it.
  - `build` (integration on a temp fixture with 2 projects, tiny media):
    - It writes `index.html`, `about/index.html`, `contact/index.html`, `projects/<slug>/index.html` ×2, `404.html`, `CNAME` = `annamaslenko.com`, `.nojekyll`, and a `sitemap.xml` listing 5 URLs.
    - Renaming one fixture folder to `_NotActive` and rebuilding removes its page and media and drops it from the sitemap.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the templates and `build.mjs`. Create a minimal `builder/assets/` skeleton (`css/site.css`, `js/filter.js`, `js/lightbox.js`, `favicon.svg` "AM" monogram) so the build runs. Task 7 does the styling.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** with message `feat: page templates and build`.

### Task 7: Look, behaviour and local preview

**Files:**
- Modify: `builder/assets/css/site.css`, `builder/assets/js/filter.js`, `builder/assets/js/lightbox.js`, `builder/assets/favicon.svg`
- Create: `builder/preview.mjs`, `build.bat`, `preview.bat`, `tests/preview.test.mjs`

**Interfaces:**
- Produces:
  - `startPreview({ root = "docs", port = 4173 }): Promise<http.Server>`. It serves static files, maps `/x/` to `/x/index.html`, falls back to `404.html`, and supports `Range` requests (206 with `Content-Range`) so videos can seek. Content types cover html, css, js, avif, jpg, png, svg, mp4, woff2, xml, txt.
  - `build.bat` runs `npm run build` and `pause`. `preview.bat` runs `npm run preview` and opens `http://localhost:4173`.

- [ ] **Step 1: Write failing test** `tests/preview.test.mjs`:
  - `GET /about/` → 200 html.
  - `GET /nope` → 404 body from `404.html`.
  - `GET /v.mp4` with `Range: bytes=0-9` → 206, `Content-Length: 10`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement** `preview.mjs` with `node:http`, no deps. **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Style** `site.css` to the spec's "Look" and `Main_Page.png`:
  - Colours as custom properties: header `#0d0d10`, filter bar `#18181c`, page `#111114`, text `#f2f2f2`, muted `#9a9aa2`, accent `#1e9bf0` (the mockup's blue).
  - Inter: name 800 weight, about 40–48 px. Bio title 400, about 20 px.
  - Filter labels uppercase 600 with letter-spacing. The active filter link uses the accent.
  - Justified grid:
    - `.grid { display:flex; flex-wrap:wrap; gap:6px }`
    - `.tile { flex: var(--a) 1 calc(var(--a) * var(--row)); aspect-ratio: var(--a) }`
    - `.grid::after { content:""; flex-grow: 1e9 }` so the last row isn't stretched.
    - `--row: clamp(160px, 19vw, 480px)`.
    - Images `object-fit: cover`.
  - Hover: image `scale(1.04)` over 400 ms, with a bottom gradient and title fading in. Under `@media (hover: none)` the title is always visible.
  - Project page: text column max 760 px, media max 1920 px centered with 24 px vertical gaps, software tags as small outlined pills.
  - Visible `:focus-visible` outline in the accent.
  - `prefers-reduced-motion` disables the zoom and transitions.
- [ ] **Step 6: Behaviour.**
  - `filter.js` reads `location.hash` (default `all`), sets `hidden` on tiles whose `data-categories` lack the id, and sets `aria-current` on the active filter link. It updates on `hashchange`.
  - `lightbox.js`:
    - Clicking `.zoom` opens a `<dialog>` with the full image and the item's index.
    - `←`/`→` move through the page's images and `Esc` closes.
    - Clicking the backdrop or the close button closes it.
    - Focus returns to the link on close.
    - The image fits the viewport with `object-fit: contain`, which also handles the 6000×2000 panorama.
- [ ] **Step 7: Visual check.** Run `npm run build`; at this point only already-cached media is fine. Run `npm run preview`, open `http://localhost:4173` in the browser pane, and screenshot:
  - Home at 1920×1080. Expected: 5 squares in row 1, two 16:9 tiles in row 2.
  - Each filter.
  - One project page per kind: Derelict, Dark Ruins, BandBox.
  - About and Contact.
  - Mobile (375×812).

  Expected: no console errors, layout matches `Main_Page.png` in spirit, nothing overflows horizontally on mobile, and the lightbox works with the keyboard. Fix what's off before committing.
- [ ] **Step 8: Commit** with message `feat: site styling, filter, lightbox and preview`.

### Task 8: Full build with all media

- [ ] **Step 1: Run** `npm run build` in the background, since encoding takes minutes. Expected: 7 projects, all videos encoded, no file ≥ 95 MB, total under 700 MB, and no warnings except ones you can explain.
- [ ] **Step 2: Re-run** `npm run build`. Expected: finishes in seconds with 0 encoded (cache works).
- [ ] **Step 3: Check every page** in the preview:
  - Each video plays and seeks.
  - Posters aren't black frames. If one is, raise `posterAt` for that file by adding an optional per-file override only if needed, and say so.
  - Every still opens full size.
  - The Karim Yasser links work.
  - "Derelict Corridor" is spelled right.
  - Riverbank shows "Šlechtová" correctly.
- [ ] **Step 4: Run** `npm test`. Expected: all PASS.
- [ ] **Step 5: Show Anna.** Send her the preview with screenshots and the size report. **STOP for her feedback** before publishing, and fold any changes back into the relevant task's files.
- [ ] **Step 6: Commit** source changes only, with message `chore: full build verified`.

### Task 9: Publish and connect the domain

**Files:**
- Create: `publish.bat`, `README.md` (Anna's how-to: add a project, build, preview, publish; folder and Info.docx conventions)

- [ ] **Step 1:** Write `publish.bat`. It runs `npm run build`, then `git add -A docs builder package.json package-lock.json DESIGN.md README.md` and `git commit -m "Publish %date%"`, then `git push origin main`. It pauses at the end and stops with a clear message if the build fails.
- [ ] **Step 2: Ask Anna before anything goes public.** She creates the empty public repo `annamas3d.github.io` on github.com herself (no README). Explain this means the site's files become public.
- [ ] **Step 3:** After her yes, run `git remote add origin https://github.com/annamas3d/annamas3d.github.io.git`, then run `publish.bat`. Git Credential Manager opens her browser to sign in; she does that herself.
- [ ] **Step 4:** She sets Pages to Settings → Pages → Deploy from branch `main` `/docs` (guide her, don't click for her). Verify `https://annamas3d.github.io/` loads all pages and videos.
- [ ] **Step 5: Domain.** Confirm her registrar (Namecheap is likely). Give her the exact records:
  - `A @` → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
  - `CNAME www` → `annamas3d.github.io`
  - Remove any URL-redirect or parking records.

  After DNS propagates, she ticks "Enforce HTTPS" in Pages settings. Verify `https://annamaslenko.com/` and `https://www.annamaslenko.com/` both serve the site.
- [ ] **Step 6: Commit** `publish.bat README.md` with message `docs: publishing and how-to`.
