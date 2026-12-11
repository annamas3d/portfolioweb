# annamaslenko.com

This folder builds Anna Maslenko's portfolio site from the project folders next to it, and publishes it to annamaslenko.com.

## Everyday use

1. Change something in a project folder (text, images or videos).
2. Double-click **build.bat**. It rebuilds the site into the `docs` folder. The first build after adding videos takes a few minutes; after that it only redoes what changed.
3. Double-click **preview.bat**. It opens the site at http://localhost:4173 so you can check it. Close the black window to stop it.
4. Double-click **publish.bat**. It builds once more, saves the new version and uploads it. The site updates within a few minutes.

## Adding a project

Make a new folder next to `_site`, named with the next number and a short name, for example `09_Relight_NightMarket`. Higher numbers show first on the site.

Inside it:

- **Info.docx** with these sections, each heading on its own line:
  - `##Title` the project name, for example `Relight: Night Market`.
  - `##Description` the text for the project page. The first paragraph is the short description shown big at the top; the rest is the technical breakdown. Lines starting with `-` become a bullet list and lines starting with `1.` become a numbered list. `My part:` is shown in bold. Word links stay links.
  - `##Software` comma separated, for example `Unreal Engine, DaVinci Resolve`.
  - `##Categories` one or more of `Cinematics`, `Lighting`, `Environment Art`, `Art Direction`, `Motion Design`, comma separated. Each one is a filter on the Projects page; a new one has to be added to `builder/site.json` first (ask Claude).
- **Content** folder with the images and videos:
  - One file with `Thumbnail` in its name is the tile on the Projects page. It's cropped to 16:9. Square thumbnails keep their upper part and lose the bottom third, where the Unreal logo sits on the current ones.
  - Everything else shows on the project page in file name order, so number them: `01_FinVid.mp4`, `02_BeforeAfter.mp4`, `03_Still.png`.
  - The first video plays by itself, muted, and loops.
  - The home page plays a short part of the project's first finished video (not a breakdown or before/after). To pick a different video or moment, or a still instead (as for Old West), ask Claude: it is set in `builder/site.json` under `reel`. A project with no video shows its first still there (its thumbnail only if it has no other image).
  - Names with `BeforeAfter` get the caption "Before / After"; names with `Breakdown` get "Breakdown".

Then run build.bat and preview.bat.

## Hiding a project

Add `_NotActive` to the end of its folder name, for example `03_Korek_FutureCity_NotActive`. Remove it to show the project again. A shown project needs at least one image in Content (the thumbnail counts); a shown project with no image stops the build, so keep `_NotActive` until its files are in.

## Changing other text

- Name, title and bio: **Bio.docx** next to `_site`.
- Your files keep their own names. On the website every picture and video gets "anna-maslenko" added to its name automatically, so image search ties them to you.
- Email, LinkedIn, ArtStation, the availability line, the short description search results show (`description`), experience, skills and software: `builder/site.json`. Edit it carefully in a text editor (keep the quotes and commas), or ask Claude to change it.

## Limits

- Videos are compressed to 1440p. Each finished file must stay under 95 MB; the build stops and names the file if one is too big.
- The whole site should stay under about 700 MB (GitHub allows 1 GB). The build warns above 700 MB.

## If the build stops

It prints `Build stopped:` and the reason, usually naming the folder, for example a missing `##Title` or an unknown category. Fix that folder and run build.bat again.

## Where the site lives

- Code and files: the public GitHub repository `annamas3d/portfolioweb`.
- GitHub Pages serves the `docs` folder of the `main` branch (Settings, then Pages).
- Domain records at the registrar:
  - `A` record for `@` pointing to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153
  - `CNAME` record for `www` pointing to `annamas3d.github.io`
