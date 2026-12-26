import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

/**
 * Projects.
 *
 * All narrative content lives in frontmatter, on purpose: the max lengths
 * below are the brevity contract. If a field won't fit, the build fails and
 * the fix is to cut words, not raise the limit. Depth belongs in the GitHub
 * README, not here.
 */
const projects = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string().max(60),
    // What it does, not how. One line.
    summary: z.string().max(120),
    featured: z.boolean().default(false),
    track: z.enum(["humanoid", "rag", "vision", "hardware", "coursework"]),
    contribution: z.string().max(400),
    // Recruiter-facing cards: short copy, one result, three chosen keywords.
    // Keep the complete narrative and stack on the case-study page.
    card: z.object({
      title: z.string().max(45),
      summary: z.string().max(100),
      evidence: z.string().max(120),
      caption: z.string().max(80),
      tags: z.array(z.string().max(24)).length(3),
    }),
    // 2-3 sentences.
    problem: z.string().max(400),
    // 3-5 sentences, hiring-manager altitude.
    approach: z.string().max(700),
    // Concrete numbers where you have them.
    result: z.string().max(350),
    // Real-text skill tags for keyword scanners.
    tags: z.array(z.string().max(24)).min(1).max(10),
    // Omit for private/coursework projects with no public repo.
    repo: z.string().url().optional(),
    // A focused report when several case studies share a repository.
    technicalReadme: z.string().url().optional(),
    paper: z.string().url().optional(),
    // A system diagram, shown full width at its own proportions rather
    // than squeezed into the 16:9 figure box — detail has to stay legible.
    diagram: z
      .object({
        image: z.string(),
        alt: z.string().max(200),
        caption: z.string().max(160),
      })
      .optional(),
    // A project's own mark and colours, opt-in: the logo sits beside the page title, and the accent and wash colour
    // the "Result & current limits" box. Pages without it keep the site's blue and grey.
    brand: z
      .object({
        logo: z.string(),
        accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        wash: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      })
      .optional(),
    // One chart shown open, right under "Result & current limits", for a
    // project whose headline result is a chart; everything else stays in the
    // collapsed details. It takes letter A, and section strips continue after.
    keyFigure: z
      .object({
        image: z.string(),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        // Optional narrow version, swapped in at 480px wide and below.
        narrow: z
          .object({
            image: z.string(),
            width: z.number().int().positive(),
            height: z.number().int().positive(),
          })
          .optional(),
        alt: z.string().max(320),
        caption: z.string().max(140),
      })
      .optional(),
    // Extra links with their own labels (a sibling repo, a mirror, a demo).
    links: z
      .array(z.object({ label: z.string().max(40), href: z.string().url() }))
      .max(4)
      .optional(),
    // The write-up, rendered page by page and read by scrolling sideways.
    paperStrip: z
      .object({
        pdf: z.string(),
        // page image path with {n} standing in for the page number
        pages: z.string(),
        count: z.number().int().positive().max(30),
      })
      .optional(),
    demo: z.string().url().optional(),
    // Media, from /public. Provide video (mp4/webm) when a motion asset
    // exists; poster is required with video (reduced-motion fallback).
    video: z.string().optional(),
    poster: z.string().optional(),
    // A separately cut clip for the card, when the card wants a tighter
    // edit than the detail page (the full take stays in `video`).
    cardVideo: z.string().optional(),
    // Portrait card clips letterbox in the wide card box; this zooms them
    // to fill it. Wide clips must leave it off or they lose their edges.
    cardZoom: z.boolean().default(false),
    image: z.string().optional(),
    // Two clips shown side by side inside the hero figure, both playing
    // at once (a good/bad pair reads better together than in sequence).
    // `image` stays the single-frame fallback for list thumbnails.
    pair: z
      .array(
        z.object({
          image: z.string(),
          alt: z.string().max(160),
          poster: z.string().optional(),
          // Marks one half of a good/bad pair. "fail" draws the red frame
          // and the label, so the reader is told which is which rather
          // than having to infer it from the shared caption.
          outcome: z.enum(["pass", "fail"]).optional(),
          // Short label shown in the frame corner (defaults per outcome).
          tag: z.string().max(24).optional(),
        }),
      )
      .length(2)
      .optional(),
    alt: z.string().max(160),
    figcaption: z.string().max(120),
    // Named demo sections on the detail page (e.g. one per model), each
    // with its own figure strip. Their letters run first; the gallery's
    // continue after them.
    sections: z
      .array(
        z.object({
          heading: z.string().max(60),
          body: z.string().max(400).optional(),
          // Optional: some sections are prose that sits between figures.
          figures: z
            .array(
              z.object({
                image: z.string(),
                alt: z.string().max(160),
                caption: z.string().max(120),
                poster: z.string().optional(),
              }),
            )
            .max(4)
            .optional(),
        }),
      )
      .max(4)
      .optional(),
    // Extra figures shown as a horizontal scroll-snap strip on the
    // detail page (FIG. NNA, NNB, ...).
    gallery: z
      .array(
        z.object({
          image: z.string(),
          alt: z.string().max(160),
          caption: z.string().max(120),
        }),
      )
      .max(8)
      .optional(),
    date: z.coerce.date(),
    // Lower = earlier in the list (and lower figure number).
    order: z.number().int().nonnegative(),
    draft: z.boolean().default(false),
  })
    .refine((p) => p.video || p.image, {
      message: "A project needs a video or an image.",
    })
    .refine((p) => !p.video || p.poster, {
      message: "A video needs a poster frame for reduced-motion viewers.",
    }),
});

/**
 * /now — dated log entries, newest first. Keep them short.
 */
const now = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/now" }),
  schema: z.object({
    date: z.coerce.date(),
    title: z.string().max(80),
    photos: z
      .array(
        z.object({
          image: z.string(),
          alt: z.string().max(160),
          caption: z.string().max(180),
          when: z.string().max(24).optional(),
          // Poster frame for .mp4 shots (reduced-motion fallback).
          poster: z.string().optional(),
        }),
      )
      .max(10)
      .optional(),
  }),
});

export const collections = { projects, now };
