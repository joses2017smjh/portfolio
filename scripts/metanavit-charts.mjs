// Draws the three MetaNaviT case-study charts from src/data/metanavit-results.json:
//   public/media/metanavit/charts/retrieval.svg   nDCG@10 by pipeline stage on three datasets
//   public/media/metanavit/charts/what-lost.svg   selected primary comparisons against their parents (forest plot)
//   public/media/metanavit/charts/deployment.svg  the live demo on AWS and its deploy path
// Each is drawn twice: 720 units wide for the page column, and 540 wide (the *-narrow.svg files) for phones, where
// the page switches to it with <picture>. At 540 the smallest text (20 units) renders at about 12 px or more on a
// 360 px screen.
//
// Run after `npm ci`: node scripts/metanavit-charts.mjs
// No dependencies. The SVGs are shown through <img>, which cannot reach the page's fonts, so the site's own
// Instrument Sans and Fragment Mono (already installed by fontsource) are embedded as data URIs, and their
// advance widths are read here so labels can be measured and wrapped. The script throws if a label runs past the
// margins or collides with another on the same line. The output is deterministic.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliDecompressSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "src/data/metanavit-results.json"), "utf8"));
const outDir = join(root, "public/media/metanavit/charts");

// Site tokens (src/styles/global.css :root). The site has a light theme only; every chart sits on a solid
// white card so it reads the same on the page and when opened on its own.
const C = {
  bg: "#ffffff",
  text: "#131313",
  dim: "#6f6f6f",
  hairline: "#e8e8e6",
  surface: "#f5f5f3",
  // MetaNaviT's own blues, from its logo (a white cloud on sky blue #9ad6f9). `blue` also colours words and labels,
  // so it is the text-safe step (5.9:1 on white).
  blue: "#1767a8",
  red: "#a31621",
  // ordinal steps of the logo blue for the pipeline stages, and a neutral grey for the baseline
  bm25: "#a6a6a1",
  blue1: "#9ad6f9",
  blue2: "#45a5e6",
};
const WIDE = 720;
const NARROW = 540;
const PAD = 28;
const MIN_TEXT = 20; // smallest font size in user units

// ---------------------------------------------------------------------------------------------- fonts
const FONT_FILES = {
  sans: "node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2",
  mono: "node_modules/@fontsource/fragment-mono/files/fragment-mono-latin-400-normal.woff2",
};
const WOFF2_TAGS = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca",
  "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE",
  "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar",
  "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort", "morx",
  "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill"];

/** Advance widths (in em) by code point, read from a WOFF2 file's cmap and hmtx tables. */
function readMetrics(buf) {
  if (buf.toString("latin1", 0, 4) !== "wOF2") throw new Error("not a WOFF2 file");
  const numTables = buf.readUInt16BE(12);
  const compressed = buf.readUInt32BE(20);
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = buf[p++];
      v = v * 128 + (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    throw new Error("bad UIntBase128");
  };
  const dir = [];
  for (let i = 0; i < numTables; i++) {
    const flags = buf[p++];
    let tag = WOFF2_TAGS[flags & 0x3f];
    if ((flags & 0x3f) === 63) {
      tag = buf.toString("latin1", p, p + 4);
      p += 4;
    }
    const version = flags >> 6;
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    let length = base128();
    if (transformed) length = base128();
    dir.push({ tag, length, transformed });
  }
  const stream = brotliDecompressSync(buf.subarray(p, p + compressed));
  const t = {};
  let off = 0;
  for (const d of dir) {
    t[d.tag] = { b: stream.subarray(off, off + d.length), transformed: d.transformed };
    off += d.length;
  }
  const upm = t.head.b.readUInt16BE(18);
  const nMetrics = t.hhea.b.readUInt16BE(34);
  const hm = t.hmtx;
  const adv = (g) => {
    const i = Math.min(g, nMetrics - 1);
    return hm.transformed ? hm.b.readUInt16BE(1 + 2 * i) : hm.b.readUInt16BE(4 * i);
  };
  // cmap: format 4 (3,1) is enough for the Latin subset
  const cm = t.cmap.b;
  let sub = -1;
  for (let i = 0, n = cm.readUInt16BE(2); i < n; i++) {
    const pid = cm.readUInt16BE(4 + 8 * i);
    const eid = cm.readUInt16BE(6 + 8 * i);
    const o = cm.readUInt32BE(8 + 8 * i);
    if (cm.readUInt16BE(o) === 4 && (pid === 3 || pid === 0) && (sub < 0 || eid === 1)) sub = o;
  }
  if (sub < 0) throw new Error("no format 4 cmap");
  const seg = cm.readUInt16BE(sub + 6) / 2;
  const ends = sub + 14;
  const starts = ends + 2 * seg + 2;
  const deltas = starts + 2 * seg;
  const ranges = deltas + 2 * seg;
  const glyph = (c) => {
    for (let s = 0; s < seg; s++) {
      if (c > cm.readUInt16BE(ends + 2 * s)) continue;
      const start = cm.readUInt16BE(starts + 2 * s);
      if (c < start) return 0;
      const delta = cm.readInt16BE(deltas + 2 * s);
      const ro = cm.readUInt16BE(ranges + 2 * s);
      if (ro === 0) return (c + delta) & 0xffff;
      const g = cm.readUInt16BE(ranges + 2 * s + ro + 2 * (c - start));
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  };
  const cache = new Map();
  return (c) => {
    if (!cache.has(c)) {
      const g = glyph(c);
      cache.set(c, g === 0 ? 0.6 : adv(g) / upm);
    }
    return cache.get(c);
  };
}

const fonts = {};
for (const [key, file] of Object.entries(FONT_FILES)) {
  const buf = readFileSync(join(root, file));
  fonts[key] = { b64: buf.toString("base64"), em: readMetrics(buf) };
}

/** Rendered width of `s` in user units. The variable font's metrics are its default (400) instance, so heavier
 *  text gets a margin. */
function measure(s, size, font = "sans", weight = 400) {
  let w = 0;
  for (const ch of s) w += fonts[font].em(ch.codePointAt(0));
  return w * size * (font === "sans" && weight > 400 ? 1.06 : 1);
}

function wrap(s, maxWidth, size, font = "sans", weight = 400) {
  const words = s.split(" ");
  const out = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && measure(next, size, font, weight) > maxWidth) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

// ---------------------------------------------------------------------------------------------- svg helpers
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n2 = (v) => Number(v.toFixed(2)).toString();

// Every label of the chart being drawn, so it can be checked against the margins and its neighbours.
let placed = [];

function text(x, y, s, { size = 24, font = "sans", weight = 400, fill = C.text, anchor = "start" } = {}) {
  if (size < MIN_TEXT) throw new Error(`"${s}" is ${size} units, under the ${MIN_TEXT}-unit floor`);
  const w = measure(s, size, font, weight);
  const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  placed.push({ x0, x1: x0 + w, y, size, s });
  const a = [`class="${font === "mono" ? "m" : "s"}"`, `x="${n2(x)}"`, `y="${n2(y)}"`, `font-size="${size}"`];
  if (weight !== 400) a.push(`font-weight="${weight}"`);
  if (fill !== C.text) a.push(`fill="${fill}"`);
  if (anchor !== "start") a.push(`text-anchor="${anchor}"`);
  return `<text ${a.join(" ")}>${esc(s)}</text>`;
}

/** Wrapped text block; returns [svg, height used]. `lh` is the line height in user units. */
function para(x, y, s, maxWidth, opts = {}) {
  const { size = 24, lh = Math.round(size * 1.35), balance = false } = opts;
  let lines = wrap(s, maxWidth, size, opts.font, opts.weight);
  // balance: the narrowest width that keeps the same number of lines, so a title does not leave one word alone
  for (let w = maxWidth; balance && lines.length > 1 && w > maxWidth / 2; w -= 4) {
    const next = wrap(s, w, size, opts.font, opts.weight);
    if (next.length > lines.length) break;
    lines = next;
  }
  return [lines.map((l, i) => text(x, y + i * lh, l, opts)).join(""), lines.length * lh];
}

const line = (x1, y1, x2, y2, stroke, width = 1, extra = "") =>
  `<line x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" stroke="${stroke}" stroke-width="${width}"${extra}/>`;

/** Throws if a label of the chart just drawn leaves the margins or overlaps another label on its line. */
function checkPlaced(name, W) {
  for (const t of placed) {
    if (t.x0 < PAD - 0.5 || t.x1 > W - PAD + 0.5) throw new Error(`${name}: "${t.s}" spans ${n2(t.x0)}–${n2(t.x1)}, outside ${PAD}–${W - PAD}`);
  }
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i];
      const b = placed[j];
      if (Math.abs(a.y - b.y) < 0.85 * Math.max(a.size, b.size) && a.x0 < b.x1 + 4 && b.x0 < a.x1 + 4) {
        throw new Error(`${name}: "${a.s}" and "${b.s}" overlap`);
      }
    }
  }
  placed = [];
}

/** Labels for every k-th gridline, k the smallest step at which the widest label clears its neighbours; zero is
 *  always labelled. */
function labelEvery(ticks, px, fmt, size) {
  const widest = Math.max(...ticks.map((v) => measure(fmt(v), size, "mono")));
  const k = Math.max(1, Math.ceil((widest + 12) / px));
  return (v, step) => Math.abs(Math.round(v / (step * k)) - v / (step * k)) < 1e-6;
}

function svg(W, height, title, desc, body) {
  const style = [
    `@font-face{font-family:"Instrument Sans Variable";font-style:normal;font-weight:400 700;src:url(data:font/woff2;base64,${fonts.sans.b64}) format("woff2")}`,
    `@font-face{font-family:"Fragment Mono";font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${fonts.mono.b64}) format("woff2")}`,
    `.s{font-family:"Instrument Sans Variable",system-ui,-apple-system,"Segoe UI",sans-serif}`,
    `.m{font-family:"Fragment Mono",ui-monospace,"SFMono-Regular",Menlo,monospace}`,
  ].join("");
  return [
    // the default text colour is inherited from the root; a fill= on a label overrides it
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.ceil(height)}" fill="${C.text}" role="img" aria-labelledby="t d">`,
    `<title id="t">${esc(title)}</title>`,
    `<desc id="d">${esc(desc)}</desc>`,
    `<style>${style}</style>`,
    `<rect width="${W}" height="${Math.ceil(height)}" fill="${C.bg}"/>`,
    body,
    `</svg>`,
    "",
  ].join("\n");
}

const minus = (s) => s.replace(/^-/, "−");
const f3 = (v) => minus(v.toFixed(3));
const s3 = (v) => (v > 0 ? "+" : "") + f3(v);
const NB = "\u00a0"; // no-break space: wrap() splits on plain spaces only
const ci3 = (c) => `${s3(c.delta)} [${s3(c.lo)},${NB}${s3(c.hi)}]`;
const tick = (v, step) => {
  if (Math.abs(v) < 1e-9) return "0";
  const s = v.toFixed(step < 0.1 ? 2 : 1);
  return v > 0 ? `+${s}` : minus(s);
};

/** A bar growing from x0 to x1 with a 4px rounded data end and a square baseline. */
function bar(x0, x1, cy, h, fill) {
  const r = Math.min(4, (x1 - x0) / 2);
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  return `<path d="M${n2(x0)} ${n2(y0)}H${n2(x1 - r)}Q${n2(x1)} ${n2(y0)} ${n2(x1)} ${n2(y0 + r)}V${n2(y1 - r)}Q${n2(x1)} ${n2(y1)} ${n2(x1 - r)} ${n2(y1)}H${n2(x0)}Z" fill="${fill}"/>`;
}

/** An interval with a 2px surface ring underneath so it stays visible over a dark bar. */
function whisker(xa, xb, cy, color, cap = 7) {
  const ring = line(xa, cy, xb, cy, C.bg, 5) + line(xa, cy - cap - 1, xa, cy + cap + 1, C.bg, 5) + line(xb, cy - cap - 1, xb, cy + cap + 1, C.bg, 5);
  return ring + line(xa, cy, xb, cy, color, 2) + line(xa, cy - cap, xa, cy + cap, color, 2) + line(xb, cy - cap, xb, cy + cap, color, 2);
}

// ---------------------------------------------------------------------------------------------- retrieval.svg
const WORD_PHRASE = { "above zero": "above zero", "covers zero": "a tie (covers zero)", "below zero": "a loss (below zero)" };

/** A dataset or panel header: a bold title on the left and a mono note on the right, or the note on its own line
 *  when both do not fit. Returns [svg, height used below the baseline]. */
function header(W, y, title, note, { size = 24, noteSize = 20 } = {}) {
  const fits = measure(title, size, "sans", 600) + measure(note, noteSize, "mono") + 20 <= W - 2 * PAD;
  if (fits) return [text(PAD, y, title, { size, weight: 600 }) + text(W - PAD, y, note, { size: noteSize, font: "mono", fill: C.dim, anchor: "end" }), 0];
  return [text(PAD, y, title, { size, weight: 600 }) + text(PAD, y + 28, note, { size: noteSize, font: "mono", fill: C.dim }), 28];
}

function retrievalChart(r, W) {
  const fills = [C.bm25, C.blue1, C.blue2, C.blue];
  const labelSize = W < WIDE ? 21 : 23;
  const labelW = Math.max(...r.datasets.flatMap((d) => d.rows.map((row) => measure(row.label, labelSize)))) + 16;
  const x0 = PAD + labelW;
  const x1 = W - PAD - 92; // room for the value label after the interval
  const sx = (v) => x0 + v * (x1 - x0);
  // gridlines every 0.2, or every 0.25 when 0.2 is too tight to label; labels on as many as fit
  const fmt = (v) => (v === 0 ? "0" : v.toFixed(Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? 1 : 2));
  const gridStep = 0.2 * (x1 - x0) >= measure("0.8", MIN_TEXT, "mono") + 12 ? 0.2 : 0.25;
  const grid = [];
  for (let v = 0; v <= 1 + 1e-9; v += gridStep) grid.push(Math.round(v * 100) / 100);
  const labelled = labelEvery(grid, gridStep * (x1 - x0), fmt, MIN_TEXT);
  const rowH = 38;
  const parts = [];
  let y = PAD + 30;
  parts.push(text(PAD, y, "nDCG@10 by pipeline stage", { size: 30, weight: 600 }));
  y += 34;
  let [p, h] = para(PAD, y, "Mean and 95% bootstrap interval, with bge-small-en-v1.5 embeddings and the bge-reranker-v2-m3 reranker. Higher is better.", W - 2 * PAD, { size: 21, fill: C.dim, lh: 28 });
  parts.push(p);
  y += h - 6;
  for (const d of r.datasets) {
    y += 22;
    parts.push(line(PAD, y, W - PAD, y, C.hairline, 1));
    y += 36;
    [p, h] = header(W, y, d.title, `${d.n} ${d.unit}`);
    parts.push(p);
    y += h + 12;
    const top = y;
    const bottom = top + d.rows.length * rowH;
    for (const v of grid) parts.push(line(sx(v), top, sx(v), bottom, v === 0 ? C.dim : C.hairline, 1));
    d.rows.forEach((row, i) => {
      const cy = top + rowH * i + rowH / 2;
      parts.push(text(PAD, cy + 8, row.label, { size: labelSize }));
      parts.push(bar(sx(0), sx(row.mean), cy, 22, fills[i]));
      parts.push(whisker(sx(row.lo), sx(row.hi), cy, C.text, 7));
      parts.push(text(Math.max(sx(row.hi), sx(row.mean)) + 10, cy + 8, row.mean.toFixed(4), { size: 21, font: "mono" }));
    });
    y = bottom + 22;
    for (const v of grid) if (labelled(v, gridStep)) parts.push(text(sx(v), y, fmt(v), { size: MIN_TEXT, font: "mono", fill: C.dim, anchor: "middle" }));
    y += 6;
    for (const c of d.callouts) {
      const s = c.kind === "published"
        ? `${c.label}: ${c.ours.toFixed(4)} vs ${c.published.toFixed(4)}`
        : `${c.label}: ${ci3(c)}, ${WORD_PHRASE[c.word]}`;
      [p, h] = para(PAD, y + 28, s, W - 2 * PAD, { size: 21, lh: 28 });
      parts.push(p);
      y += h;
    }
    if (d.reranker_shape) {
      [p, h] = para(PAD, y + 28, `The reranker row here uses ${d.reranker_shape}.`, W - 2 * PAD, { size: 21, fill: C.dim, lh: 28 });
      parts.push(p);
      y += h;
    }
    y += 4;
  }
  y += 22;
  parts.push(line(PAD, y, W - PAD, y, C.hairline, 1));
  [p, h] = para(PAD, y + 30, "The fixture is the project's own synthetic benchmark; SciFact and FiQA are public BEIR sets. All rows are in-memory benchmark runs; the live site serves no reranker.", W - 2 * PAD, { size: 21, fill: C.dim, lh: 28 });
  parts.push(p);
  y += h + 22;
  const title = "MetaNaviT retrieval quality: nDCG@10 for BM25, dense, hybrid and hybrid plus reranker on three datasets";
  const desc = r.datasets
    .map((d) => `${d.title}, ${d.n} ${d.unit}: ` + d.rows.map((row) => `${row.label} ${row.mean.toFixed(4)} [${row.lo.toFixed(4)}, ${row.hi.toFixed(4)}]`).join("; ") + ". " +
      d.callouts.map((c) => (c.kind === "published" ? `${c.label}: ${c.ours.toFixed(4)} vs ${c.published.toFixed(4)}` : `${c.label}: ${ci3(c)}, ${WORD_PHRASE[c.word]}`)).join(". ") + ".")
    .join(" ");
  return svg(W, y, title, desc, parts.join("\n"));
}

// ---------------------------------------------------------------------------------------------- what-lost.svg
const WORD_COLOR = { "above zero": C.blue, win: C.blue, "below zero": C.red, loss: C.red, "covers zero": C.dim, tie: C.dim };

function niceDomain(legs) {
  const lo = Math.min(0, ...legs.map((l) => l.lo));
  const hi = Math.max(0, ...legs.map((l) => l.hi));
  const step = hi - lo > 0.25 ? 0.1 : 0.05;
  const pad = 0.05;
  return { lo: Math.floor((lo - 1e-9) / pad) * pad, hi: Math.ceil((hi + 1e-9) / pad) * pad, step };
}

function whatLostChart(wl, W) {
  const tagSize = W < WIDE ? MIN_TEXT : 22;
  const wordSize = tagSize;
  const allLegs = wl.panels.flatMap((p) => p.families.flatMap((f) => f.arms.flatMap((a) => a.legs)));
  const tagOf = (l) => `${l.dataset} ${l.n}`;
  const tagW = Math.max(...allLegs.map((l) => measure(tagOf(l), tagSize, "mono"))) + 14;
  const wordW = Math.max(...allLegs.map((l) => measure(l.word, wordSize, "mono"))) + 14;
  const x0 = PAD + tagW;
  const x1 = W - PAD - wordW;
  const legH = 30;
  const grids = [];
  const parts = [];
  let y = PAD + 30;
  let [p, h] = para(PAD, y, "Techniques that did not pass their declared bar", W - 2 * PAD, { size: 30, weight: 600, lh: 36, balance: true });
  parts.push(p);
  y += h - 2;
  [p, h] = para(PAD, y, `Selected primary comparisons of eight studies: technique minus its parent, ${data.interval} interval. Right of zero is better. Words are the ones stored in the results files. What each study leaves out is named under it.`, W - 2 * PAD, { size: 21, fill: C.dim, lh: 28 });
  parts.push(p);
  y += h - 8;
  const legend = [["above zero / win", C.blue], ["covers zero / tie", C.dim], ["below zero / loss", C.red]];
  let lx = PAD;
  for (const [label, color] of legend) {
    const w = measure(label, 21) + 40;
    if (lx + w > W - PAD) {
      lx = PAD;
      y += 28;
    }
    parts.push(`<circle cx="${lx + 8}" cy="${y + 13}" r="7" fill="${color}" stroke="${C.bg}" stroke-width="2"/>`);
    parts.push(text(lx + 22, y + 20, label, { size: 21, fill: C.dim }));
    lx += w;
  }
  y += 34;

  for (const panel of wl.panels) {
    const legs = panel.families.flatMap((f) => f.arms.flatMap((a) => a.legs));
    const dom = niceDomain(legs);
    const sx = (v) => x0 + ((v - dom.lo) / (dom.hi - dom.lo)) * (x1 - x0);
    y += 18;
    const fits = measure(panel.title, 24, "sans", 600) + measure(panel.metric, 21, "mono") + 20 <= W - 2 * PAD;
    const bandH = fits ? 40 : 68;
    parts.push(`<rect x="${PAD - 10}" y="${y}" width="${W - 2 * PAD + 20}" height="${bandH}" rx="4" fill="${C.surface}"/>`);
    parts.push(text(PAD, y + 28, panel.title, { size: 24, weight: 600 }));
    parts.push(fits
      ? text(W - PAD, y + 28, panel.metric, { size: 21, font: "mono", fill: C.dim, anchor: "end" })
      : text(PAD, y + 56, panel.metric, { size: 21, font: "mono", fill: C.dim }));
    y += bandH;
    const ticks = [];
    for (let v = Math.ceil((dom.lo - 1e-9) / dom.step) * dom.step; v <= dom.hi + 1e-9; v += dom.step) ticks.push(Math.round(v * 100) / 100);
    const fmt = (v) => tick(v, dom.step);
    const labelled = labelEvery(ticks, sx(dom.step) - sx(0), fmt, MIN_TEXT);
    const tickRow = (ty) => ticks.filter((v) => labelled(v, dom.step)).map((v) => text(sx(v), ty, fmt(v), { size: MIN_TEXT, font: "mono", fill: C.dim, anchor: "middle" })).join("");
    y += 26;
    parts.push(tickRow(y));
    const panelTop = y;
    y += 6;
    const gridSeg = (top, bottom) =>
      grids.push(ticks.map((v) => line(sx(v), top, sx(v), bottom, Math.abs(v) < 1e-9 ? C.text : C.hairline, Math.abs(v) < 1e-9 ? 1.5 : 1)).join(""));
    for (const fam of panel.families) {
      y += 12;
      // family name and outcome share a line when they fit; otherwise the outcome takes its own
      const nameSize = 24;
      const outSize = 21;
      const outW = measure(fam.outcome, outSize, "sans", 600);
      const oneLine = wrap(fam.name, W - 2 * PAD - outW - 18, nameSize, "sans", 600).length === 1;
      if (oneLine) {
        parts.push(text(PAD, y + 22, fam.name, { size: nameSize, weight: 600 }));
        parts.push(text(W - PAD, y + 22, fam.outcome, { size: outSize, weight: 600, fill: C.dim, anchor: "end" }));
        y += 30;
      } else {
        [p, h] = para(PAD, y + 22, fam.name, W - 2 * PAD, { size: nameSize, weight: 600, lh: 30 });
        parts.push(p);
        y += h;
        [p, h] = para(PAD, y + 20, fam.outcome, W - 2 * PAD, { size: outSize, weight: 600, fill: C.dim, lh: 28 });
        parts.push(p);
        y += h;
      }
      if (fam.note) {
        [p, h] = para(PAD, y + 22, fam.note, W - 2 * PAD, { size: 21, fill: C.dim, lh: 27 });
        parts.push(p);
        y += h + 2;
      }
      for (const arm of fam.arms) {
        if (arm.label) {
          [p, h] = para(PAD, y + 24, arm.label, W - 2 * PAD, { size: 23, lh: 29 });
          parts.push(p);
          y += h;
        }
        gridSeg(y + 2, y + arm.legs.length * legH + 2);
        for (const leg of arm.legs) {
          const cy = y + legH / 2 + 1;
          const color = WORD_COLOR[leg.word];
          if (!color) throw new Error(`no colour for the stored word "${leg.word}"`);
          parts.push(text(PAD, cy + 7, tagOf(leg), { size: tagSize, font: "mono", fill: C.dim }));
          parts.push(whisker(sx(leg.lo), sx(leg.hi), cy, color, 6));
          parts.push(`<circle cx="${n2(sx(leg.delta))}" cy="${n2(cy)}" r="6.5" fill="${color}" stroke="${C.bg}" stroke-width="2"/>`);
          parts.push(text(W - PAD, cy + 7, leg.word, { size: wordSize, font: "mono", anchor: "end" }));
          y += legH;
        }
        y += 3;
      }
    }
    // a tall panel repeats its scale at the bottom
    if (y - panelTop > 600) {
      y += 24;
      parts.push(tickRow(y));
    }
    y += 10;
  }
  y += 14;
  parts.push(line(PAD, y, W - PAD, y, C.hairline, 1));
  const foot = "Fixture: the synthetic benchmark's held-out half, a study's target questions or all 136. Variants: 24 variant corpora. Each panel has its own metric and scale. Every comparison not drawn is in the results files the MetaNaviT README cites.";
  [p, h] = para(PAD, y + 30, foot, W - 2 * PAD, { size: 21, fill: C.dim, lh: 27 });
  parts.push(p);
  y += h + 22;
  const title = "MetaNaviT: techniques that did not pass their declared bars, as selected paired differences against each parent with 95% intervals";
  const desc = wl.panels
    .map((pl) => `${pl.title} (${pl.metric}). ` + pl.families.map((f) => `${f.name}: ${f.outcome}. ` + (f.note ? `${f.note} ` : "") + f.arms.map((a) => (a.label ? `${a.label}: ` : "") + a.legs.map((l) => `${l.dataset} ${s3(l.delta)} [${s3(l.lo)}, ${s3(l.hi)}] ${l.word}`).join("; ") + ".").join(" ")).join(" "))
    .join(" ");
  return svg(W, y, title, desc, [...grids, ...parts].join("\n"));
}

// ---------------------------------------------------------------------------------------------- deployment.svg
function box(x, y, w, h, { fill = C.bg, stroke = C.text, dash = false, width = 1.5 } = {}) {
  return `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${dash ? ' stroke-dasharray="7 5"' : ""}/>`;
}

function arrow(x1, y1, x2, y2, { color = C.text, dash = false } = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const l = 11;
  const hx = x2 - l * Math.cos(a);
  const hy = y2 - l * Math.sin(a);
  const px = Math.sin(a) * 6;
  const py = -Math.cos(a) * 6;
  return line(x1, y1, hx, hy, color, 2, dash ? ' stroke-dasharray="7 5"' : "") +
    `<path d="M${n2(x2)} ${n2(y2)}L${n2(hx + px)} ${n2(hy + py)}L${n2(hx - px)} ${n2(hy - py)}Z" fill="${color}"/>`;
}

/** A titled box whose body wraps to its width; returns [svg, height]. A fixed `height` overrides the fit. */
function card(x, y, w, title, body, opts = {}) {
  const { titleSize = 22, bodySize = 20, fill = C.bg, stroke = C.text, dash = false, height } = opts;
  const inner = w - 28;
  const tLines = wrap(title, inner, titleSize, "sans", 600);
  const bLines = body ? body.split("\n").flatMap((part) => wrap(part, inner, bodySize)) : [];
  const h = height ?? 14 + tLines.length * 28 + bLines.length * 26 + 14;
  let s = box(x, y, w, h, { fill, stroke, dash });
  tLines.forEach((l, i) => (s += text(x + 14, y + 34 + i * 28, l, { size: titleSize, weight: 600 })));
  bLines.forEach((l, i) => (s += text(x + 14, y + 34 + tLines.length * 28 + i * 26, l, { size: bodySize, fill: C.dim })));
  return [s, h];
}

function deploymentChart(d, W) {
  const narrow = W < WIDE;
  const v = (k) => d[k].value;
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const parts = [];
  let y = PAD + 30;
  parts.push(text(PAD, y, "The live demo on AWS", { size: 30, weight: 600 }));
  y += 34;
  let [p, h] = para(PAD, y, `Search over the project's ${v("fixture_files")}-file synthetic fixture, for ${v("per_month")} a month at list price, paid from ${v("credits")}.`, W - 2 * PAD, { size: 21, fill: C.dim, lh: 28 });
  parts.push(p);
  y += h + 2;

  // browser -> CloudFront on one row
  const brW = narrow ? 110 : 122;
  const cfX = PAD + brW + (narrow ? 76 : 84);
  const cfW = W - PAD - cfX;
  const [cfProbe, cfH] = card(cfX, y, cfW, "CloudFront", cap(v("edge")).replace(", no WAF", ";\nno WAF"));
  const [brS] = card(PAD, y, brW, "Browser", null, { height: cfH });
  parts.push(brS, cfProbe, arrow(PAD + brW, y + cfH / 2, cfX, y + cfH / 2));
  parts.push(text((PAD + brW + cfX) / 2, y + cfH / 2 - 12, "HTTPS", { size: MIN_TEXT, font: "mono", fill: C.dim, anchor: "middle" }));
  y += cfH;
  const cfMid = cfX + cfW / 2;
  parts.push(arrow(cfMid, y, cfMid, y + 62));
  parts.push(text(cfMid - 14, y + 26, "HTTP :80 + secret", { size: MIN_TEXT, font: "mono", fill: C.dim, anchor: "end" }));
  parts.push(text(cfMid - 14, y + 50, "X-Origin-Verify header", { size: MIN_TEXT, font: "mono", fill: C.dim, anchor: "end" }));
  y += 64;

  // The host. Wide: what it talks to sits in a column on its right. Narrow: those boxes sit in a row under it. Either
  // way a lane on the far right stays clear for the deploy arrow, which enters at the host's header row.
  const hostW = narrow ? W - 2 * PAD - 44 : 452;
  const hostR = PAD + hostW;
  const laneX = narrow ? hostR + 24 : W - PAD / 2;
  const hostTop = y;
  const hx = PAD + 14;
  const hw = hostW - 28;
  const parts2 = [];
  [p, h] = para(PAD + 14, hostTop + 32, `EC2 ${v("instance")} (${v("host_gib")}${NB}GiB), Docker Compose`, hostW - 28, { size: 22, weight: 600, lh: 28 });
  parts2.push(p);
  const headerY = hostTop + 24; // the deploy arrow's way in
  let iy = hostTop + 32 + h - 2;
  [p, h] = para(PAD + 14, iy, `Admits CloudFront only; ${v("host_hardening")}.`, hostW - 28, { size: 20, fill: C.dim, lh: 26 });
  parts2.push(p);
  iy += h - 16;
  const apiBody = `Image pinned by digest. Serves hybrid search without the reranker. With the reranker loaded (measured off the host on two CPU threads), the API peaked at ${v("reranker_peak_mib").toLocaleString("en-US")}${NB}MiB and scoring one query took ${Math.round(v("rerank_seconds"))}${NB}s (budget ${v("retrieve_budget_s")}${NB}s).`;
  const [apiS, apiH] = card(hx, iy, hw, "FastAPI", apiBody);
  const apiY = iy;
  iy += apiH + 30;
  const [pgS, pgH] = card(hx, iy, hw, "PostgreSQL 16 + pgvector", `One SQL statement: HNSW dense search (${v("embedder")}) and full text (ts_rank_cd, not BM25), fused by reciprocal rank fusion.`);
  const pgY = iy;
  iy += pgH + 30;
  const [rdS, rdH] = card(hx, iy, hw, "Redis", `${cap(v("redis_role"))}.`);
  const rdY = iy;
  iy += rdH + 14;
  const hostH = iy - hostTop;
  parts.push(box(PAD, hostTop, hostW, hostH, { fill: C.surface, stroke: C.text }));
  parts.push(...parts2, apiS, pgS, rdS);
  // api -> postgres straight down; api -> redis along the host's left margin
  parts.push(arrow(hx + hw / 2, apiY + apiH, hx + hw / 2, pgY));
  const mx = PAD + 7;
  parts.push(line(hx, apiY + apiH - 18, mx, apiY + apiH - 18, C.text, 2) + line(mx, apiY + apiH - 18, mx, rdY + 26, C.text, 2) + arrow(mx, rdY + 26, hx, rdY + 26));
  y = hostTop + hostH;
  // outside the host
  const claude = ["Claude API", "Off until an Anthropic key is stored", { dash: true, stroke: C.dim }];
  const store = ["Parameter Store", `${cap(v("parameter_store"))}`, { stroke: C.dim }];
  if (!narrow) {
    const sideX = hostR + 18;
    const sideW = laneX - 14 - sideX;
    const [clS, clH] = card(sideX, apiY, sideW, ...claude);
    parts.push(clS, arrow(hx + hw, apiY + 26, sideX, apiY + 26, { color: C.dim, dash: true }));
    const [psS] = card(sideX, apiY + clH + 22, sideW, ...store);
    parts.push(psS);
  } else {
    // a row under the host: Parameter Store left, Claude API right, reached along the host's right margin
    const gap = 18;
    const halfW = (hostW - gap) / 2;
    const sy = y + 34;
    const mark = placed.length; // the two probes below only measure; their labels are drawn again at full height
    const [, psH0] = card(PAD, sy, halfW, ...store);
    const [, clH0] = card(PAD + halfW + gap, sy, halfW, ...claude);
    placed.length = mark;
    const rowH = Math.max(psH0, clH0);
    const [psS] = card(PAD, sy, halfW, store[0], store[1], { ...store[2], height: rowH });
    const [clS] = card(PAD + halfW + gap, sy, halfW, claude[0], claude[1], { ...claude[2], height: rowH });
    const rx = hostR - 7;
    parts.push(psS, clS);
    parts.push(line(hx + hw, apiY + 26, rx, apiY + 26, C.dim, 2, ' stroke-dasharray="7 5"') + arrow(rx, apiY + 26, rx, sy, { color: C.dim, dash: true }));
    y = sy + rowH;
  }

  // deploy path: a numbered list joined by a rule, with step 4 reaching the host through the right-hand lane
  y += 40;
  parts.push(text(PAD, y, "Deploy", { size: 24, weight: 600 }));
  [p, h] = para(PAD + 100, y, "GitHub Actions, one approval per deploy", laneX - 14 - (PAD + 100), { size: 20, fill: C.dim, lh: 26 });
  parts.push(p);
  y += h - 14;
  const steps = [
    ["CI passes on main", `${v("required_checks")} required checks`],
    ["Owner approves the production job", "the workflow waits for it"],
    ["OIDC assumes a deploy role", "short-lived credentials, no stored AWS keys"],
    ["SSM Run Command runs deploy.sh on the host", "with the image digest; no SSH"],
    ["Smoke test of the public URL", "page, health, search, answer"],
  ];
  const listW = hostW - 48;
  const rows = [];
  for (const [t, b] of steps) {
    const tl = wrap(t, listW, 21, "sans", 600);
    const bl = wrap(b, listW, 20);
    const rh = tl.length * 26 + bl.length * 25 + 16;
    rows.push({ t: tl, b: bl, y, h: rh });
    y += rh;
  }
  const cxStep = PAD + 14;
  parts.push(line(cxStep, rows[0].y + 22, cxStep, rows.at(-1).y + 22, C.blue, 2));
  rows.forEach((r, i) => {
    parts.push(`<circle cx="${cxStep}" cy="${n2(r.y + 22)}" r="14" fill="${C.blue}"/>` + text(cxStep, r.y + 29, String(i + 1), { size: MIN_TEXT, font: "mono", fill: C.bg, anchor: "middle" }));
    r.t.forEach((l, j) => parts.push(text(PAD + 40, r.y + 29 + j * 26, l, { size: 21, weight: 600 })));
    r.b.forEach((l, j) => parts.push(text(PAD + 40, r.y + 29 + r.t.length * 26 + j * 25, l, { size: 20, fill: C.dim })));
  });
  const r4 = rows[3];
  const r4y = r4.y + 22;
  parts.push(line(PAD + 40 + listW, r4y, laneX, r4y, C.blue, 2) + line(laneX, r4y, laneX, headerY, C.blue, 2) +
    arrow(laneX, headerY, hostR, headerY, { color: C.blue }));
  // the label sits on the arrow's way in, in the clear space beside the host's header row (wide layout only)
  if (!narrow) parts.push(text(hostR + 14, headerY - 10, "deploy", { size: MIN_TEXT, font: "mono", fill: C.blue }));
  y += 10;

  // known gaps
  y += 20;
  parts.push(line(PAD, y, W - PAD, y, C.hairline, 1));
  y += 36;
  parts.push(text(PAD, y, "Known gaps", { size: 22, weight: 600 }));
  y += 4;
  for (const g of v("gaps")) {
    [p, h] = para(PAD + 20, y + 26, `${cap(g)}.`, W - 2 * PAD - 20, { size: 20, lh: 26 });
    parts.push(`<circle cx="${PAD + 6}" cy="${y + 19}" r="3.5" fill="${C.text}"/>`, p);
    y += h;
  }
  y += 26;
  const cost = v("parts");
  [p, h] = para(PAD, y + 8, `${v("per_month")} a month = ${v("instance")} ${cost.instance} + 20 GB gp3 ${cost.gp3_20gb} + one public IPv4 ${cost.ipv4}, at list price for 730 hours.`, W - 2 * PAD, { size: 20, fill: C.dim, lh: 26 });
  parts.push(p);
  y += h + 22;

  const title = "MetaNaviT live demo on AWS: CloudFront, one EC2 host with FastAPI, PostgreSQL with pgvector and Redis, and an approval-gated GitHub Actions deploy";
  const desc = `A browser reaches CloudFront over HTTPS (${v("edge")}). CloudFront forwards to one EC2 ${v("instance")} host over HTTP with a secret origin header; the host admits CloudFront only and has ${v("host_hardening")}. Docker Compose runs FastAPI (hybrid search without the reranker; with it loaded, measured off the host on two CPU threads, the API peaked at ${v("reranker_peak_mib").toLocaleString("en-US")} MiB and scoring one query took ${Math.round(v("rerank_seconds"))} s against a ${v("retrieve_budget_s")} s budget), PostgreSQL 16 with pgvector (dense search plus ts_rank_cd full text, fused by RRF) and Redis (${v("redis_role")}). The Claude API is off until a key is stored. Deploys: CI passes, the owner approves, GitHub Actions assumes a deploy role through OIDC and runs deploy.sh on the host with the image digest through SSM Run Command, then smoke-tests the public URL. Known gaps: ${v("gaps").join("; ")}. ${v("per_month")} a month at list price.`;
  return svg(W, y, title, desc, parts.join("\n"));
}

// ---------------------------------------------------------------------------------------------- write
mkdirSync(outDir, { recursive: true });
const draw = {
  retrieval: (W) => retrievalChart(data.retrieval, W),
  "what-lost": (W) => whatLostChart(data.whatLost, W),
  deployment: (W) => deploymentChart(data.deployment, W),
};
for (const [name, fn] of Object.entries(draw)) {
  for (const [W, suffix] of [[WIDE, ""], [NARROW, "-narrow"]]) {
    placed = [];
    const body = fn(W);
    const file = `${name}${suffix}.svg`;
    checkPlaced(file, W);
    writeFileSync(join(outDir, file), body);
    const vb = body.match(/viewBox="0 0 (\d+) (\d+)"/);
    console.log(`${file}: viewBox ${vb[1]}x${vb[2]}, ${(body.length / 1024).toFixed(0)} KB`);
  }
}
