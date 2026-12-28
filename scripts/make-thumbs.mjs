// Cuts the homepage thumbnails (800x600) out of the project media. Run it after changing a crop:
//   node scripts/make-thumbs.mjs
// Each box is [left, top, width, height] in the source picture's own pixels, at 4:3. Boxes leave out
// dashboard panels and labels, so a small picture still reads. A last number brightens a dark render.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const media = new URL("../public/media/", import.meta.url).pathname;
const thumbs = {
  "bhl-robustness-ladder": ["bhl/terrain-bumpy.jpg", [470, 0, 560, 420]],
  "humanoid-navigation": ["bhl/random-maze-humanoid-sensors.jpg", [98, 22, 548, 411]],
  "language-guided-manipulation": ["waiter/language-guided-task.jpg", [0, 34, 556, 417]],
  "berkeley-humanoid-vr": ["humanoid/26-fully-built-movement.jpg", [0, 60, 1200, 900]],
  metanavit: ["metanavit/search-live-2026-12-16.jpg", [180, 76, 858, 643]],
  "agentic-soccer-mcp": ["soccer/grid_morph.jpg", [20, 66, 490, 367]],
  "depth-estimation-robotic-pruning": ["depth/orchard_rig_poster.jpg", [0, 40, 480, 360]],
  "isaac-pruning-workflow": ["pruning/isaac_two_trees_vision_sequence.jpg", [150, 118, 680, 510]],
  "isaac-folding": ["folding/policy-fold-reach.jpg", [180, 0, 380, 285], 1.7],
  "dom-math-transformer": ["dom/success_hard_poster.jpg", [0, 0, 900, 675]],
  "point-cloud-classification": ["pointcloud/pointnet_good_chair.jpg", [0, 50, 480, 360]],
};

mkdirSync(`${media}thumbs`, { recursive: true });
for (const [slug, [source, [left, top, width, height], brightness = 1]] of Object.entries(thumbs)) {
  await sharp(media + source)
    .extract({ left, top, width, height })
    .resize(800, 600)
    .modulate({ brightness })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`${media}thumbs/${slug}.jpg`);
}
console.log(`${Object.keys(thumbs).length} thumbnails written`);
