# Editing guide — where every word and picture lives

No component or layout code ever needs touching to change content. Everything
you can see on the site comes from the files below. Edit, save, refresh.

## The map

| What you see | Where to edit it |
|---|---|
| Your name, the opening line, the About paragraph | `src/site.config.ts` |
| Résumé / LinkedIn / GitHub links in the header | `src/layouts/Base.astro`, `src/resume.config.ts` |
| The /beyond pages | `src/resume.config.ts` |
| Everything on a project card and its detail page | `src/content/projects/<project>.mdx` |
| Entries on the /now page | `src/content/now/<date>-<name>.md` |
| The images themselves | `public/media/<project>/` |
| Homepage thumbnails | `scripts/make-thumbs.mjs` |
| Your resume | drop the PDF at `public/resume.pdf` |
| Colors, fonts, spacing | the `:root` block at the top of `src/styles/global.css` |
| Section headings ("Projects", "Now"), nav labels | `src/pages/index.astro`, `src/pages/now.astro`, `src/layouts/Base.astro` |

## The quick way: just write markdown

Every project file has two halves. The top half (between the `---` lines) is
labeled fields — title, tags, the hero picture. **Below the closing `---` you
can write plain markdown, and it appears on the page in exactly the order you
write it.** That is the place to reshuffle text and pictures without touching
any field or component:

```markdown
---
title: "Point Cloud Classification"
...frontmatter stays up here...
---

## How it started

A paragraph. Just type it.

![A rotating chair point cloud](/media/pointcloud/pointnet_good_chair.mp4)

Another paragraph, after the picture. Move this block above the picture and
it moves on the page. Nothing else needs to change.

## What broke

- bullets work
- so do `code`, **bold**, and [links](https://example.com)
```

Rules of thumb:

- Order in the file = order on the page. Cut and paste blocks to reorder.
- `![alt text](/media/folder/file.jpg)` for a picture; the same syntax with a
  `.mp4` gives a looping clip.
- Pictures live in `public/media/<project>/`; the path in the markdown always
  starts at `/media/`.
- This free-form section renders after Result / Problem / Approach / What I
  built and the `sections:` figures. If you only want free-form
  writing, leave the optional `sections:` field out of the frontmatter
  entirely.

Use the labeled fields when you want the strict, consistent look (the card,
the figure grids). Use the markdown body when you just want
to write.

## Editing project text

Open the project's file in `src/content/projects/`. It's all labeled fields:

```yaml
title: "..."        # max 60 characters
summary: "..."      # case-study intro and page description — max 120
card:               # the homepage shows only the title and the tags
  title: "..."      # max 45 characters
  tags: ["Python", "PyTorch", "Robotics"] # exactly 3 relevant keywords
  summary: "..."    # kept for reuse, not shown — max 100
  evidence: "..."   # kept for reuse, not shown — max 120
  caption: "..."    # kept for reuse, not shown — max 80
problem: >-         # 2-3 sentences — max 400
  ...
approach: >-        # 3-5 sentences — max 700
  ...
result: >-          # the numbers — max 350
  ...
tags: ["PyTorch", "ROS2"]   # up to 10 tags
```

The limits are enforced on purpose: if text is too long, `npm run build`
fails and the error names the exact field and file. Cut words, don't look
for a way around it — depth belongs in the GitHub README it links to.

## Changing a picture

1. Put the new file in `public/media/<project>/` (jpg/png/svg, or mp4/webm
   for motion — never gif).
2. In the project's `.mdx`, point at it:

```yaml
image: "/media/depth/my_new_figure.jpg"   # the hero
alt: "One sentence describing it for screen readers."
figcaption: "Short caption under the figure."  # max 120
```

3. Extra figures (the grid under "Figures" on detail pages) are the same three
   lines repeated under `gallery:` — add, remove, or reorder freely:

```yaml
gallery:
  - image: "/media/depth/another_figure.png"
    alt: "..."
    caption: "..."
```

For a video loop instead of an image, use `video:` plus a required
`poster:` frame (shown to reduced-motion visitors), and drop `image:`.

4. Every section on a project page is open; nothing sits behind a click. To
   put one chart right under "Result and limits", set `keyFigure:` (see
   `metanavit.mdx`):

```yaml
keyFigure:
  image: "/media/metanavit/charts/retrieval.svg"
  width: 720
  height: 1256
  narrow:                       # optional: swapped in at 480px wide and below
    image: "/media/metanavit/charts/retrieval-narrow.svg"
    width: 540
    height: 1536
  alt: "What the chart shows, in a sentence or two."   # max 320
  caption: "Short caption."                           # max 140
```

5. A project with its own logo and colours can set `brand:`. The logo goes
   beside the page title, and the accent colours the rule beside "Result and
   limits". Pages without `brand:` keep the site's blue:

```yaml
brand:
  logo: "/media/metanavit/logo.jpeg"
  accent: "#1767a8"   # keep it readable on white
```

   The MetaNaviT charts take their blues from the same logo. They are
   generated, not drawn: change the colours or the numbers in
   `scripts/metanavit-charts.mjs` and `src/data/metanavit-results.json`,
   then run `node scripts/metanavit-charts.mjs`.

## Reordering / adding / hiding projects

- The homepage is one grid. `track:` sets the group order: `humanoid`,
  `hardware`, `rag`, `vision`, `coursework`. `order:` sorts inside a group.
- Each card needs a thumbnail. Add a line to `scripts/make-thumbs.mjs` and run
  `node scripts/make-thumbs.mjs`.
- The link row on a project page comes from `repo:` (Code), `technicalReadme:`
  (Report, when it is more than the repository README), `paper:` and `demo:`.
  Put supporting records in `links:`; they appear once, at the end.
- New project = new `.mdx` file in the same folder; the filename becomes
  the URL.
- `draft: true` hides a project without deleting it.
- `scripts/check-portfolio.mjs` lists the projects in order and keeps the
  homepage under 230 words and 20 links. Update its list when you add one.

## Adding a /now entry

The /now and /beyond pages are live but are not in the header.

New file `src/content/now/2026-09-01-whatever.md`:

```yaml
---
date: 2026-09-01
title: "Short title"
---
A sentence or three about what you're building.
```

Newest date automatically appears first.

## Reformatting (colors, type, spacing)

All design decisions are variables in one block at the top of
`src/styles/global.css` — background, text colors, the blue and red, font
sizes, spacing steps, column width. Change a variable there and it applies
everywhere at once.

## Seeing and publishing changes

```sh
npm run dev        # live preview at localhost:4321 — updates as you save
npm run build      # validate schemas and build all pages
npm run check:portfolio # after build: check featured projects, evidence labels, local media
git add -A && git commit -m "update content" && git push
```

The push is the publish button: Vercel rebuilds the live site from it
automatically in about a minute.
