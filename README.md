# Jose Sanchez Gonzalez — Portfolio

Personal portfolio site. Astro + TypeScript, MDX content collections, real CSS
with custom properties, no client framework. Deployed on Vercel.

[Live portfolio](https://jose-sanchez-portfolio-com.vercel.app) · [Project README template](docs/PROJECT_README_TEMPLATE.md) · [Demo shot lists](docs/DEMO_SHOT_LISTS.md) · [Refresh audit](docs/PORTFOLIO_REFRESH_2026-10-12.md)

The homepage is one grid of projects: a picture, the tools, and the title. Each
project page opens with the demo and its result, then shows every technical
section in full. [Validation of the October refresh](docs/VALIDATION_2026-10-12.md).

## Reproduce on any machine

Everything is pinned and self-contained — no CDN fonts, no global tooling, no
machine-specific paths.

```sh
git clone https://github.com/joses2017smjh/Jose_Sanchez_Portfolio.com.git
cd Jose_Sanchez_Portfolio.com
nvm use            # or install Node >= 20.3 (version pinned in .nvmrc)
npm ci             # exact versions from package-lock.json
npm run dev        # http://localhost:4321
npm run build      # static output in dist/
npm run check:portfolio # rendered content, evidence boundaries, local media
```

## Add a project

Create one file: `src/content/projects/<slug>.mdx`. The filename becomes the
URL (`/projects/<slug>`). Summary fields live in the frontmatter; extended notes can use an MDX body. The Zod
schema in [src/content.config.ts](src/content.config.ts) enforces max lengths
(problem ≤ 400 chars, approach ≤ 700, result ≤ 350) so the build fails if an
entry gets long-winded. Depth belongs in the project's GitHub README.

Media rules:

- Motion assets are **mp4/webm loops, never gifs**. Put them in
  `public/media/`, set `video:` and a `poster:` frame (required — it's the
  `prefers-reduced-motion` fallback, where videos don't autoplay). Every video
  also has manual controls and a descriptive label.
- No motion asset? Set `image:` instead.
- `track:` (`humanoid`, `hardware`, `rag`, `vision`, `coursework`) and `order:` set
  the position in the homepage grid.
- The homepage thumbnail is cut by `node scripts/make-thumbs.mjs`.
- `draft: true` hides an entry from the build.

## Add a /now entry

Create `src/content/now/<date>-<slug>.md` with `date` and `title` frontmatter
and a short body. Newest date renders first.

## Personal info

Name, positioning line, bio, and the GitHub/LinkedIn/Email/Resume links live
in [src/site.config.ts](src/site.config.ts) — no component edits needed.
Drop your resume at `public/resume.pdf`.

## Deploy

The production site is [jose-sanchez-portfolio-com.vercel.app](https://jose-sanchez-portfolio-com.vercel.app).
The existing Vercel integration builds pushes to `main`. `npm run build` emits
static files to `dist/`; no application server or private API keys are required.

## Design system

Tokens live in [src/styles/global.css](src/styles/global.css): white
background and readable grey text (blue links, red hover/active), type
(Instrument Sans body, Fragment Mono for tags/dates/captions/section
dates and the header), spacing scale, and plain captioned figures. All links
open in the same tab by design.
