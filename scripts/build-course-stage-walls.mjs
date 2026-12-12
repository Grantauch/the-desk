// Builds the cover wall texture behind each course page: 24 StoryHub covers from that
// course in a 6 x 4 grid, one webp per course in public/course-stage/.
// Authoring step only, not part of verify. Run it after a batch of new StoryHubs:
//   node --experimental-strip-types scripts/build-course-stage-walls.mjs
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import sharp from 'sharp';
import { coverPool } from '../src/data/courseShelves.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const COLS = 6;
const ROWS = 4;
const W = 256;
const H = 160;
const courses = {
  'us-history': 'US History',
  'hidden-history': 'Hidden History',
  'beyond-the-scoreboard': 'Beyond the Scoreboard',
};

for (const [slug, course] of Object.entries(courses)) {
  const pool = [...new Set(coverPool(course))].filter((cover) => fs.existsSync(path.join(root, 'public', cover)));
  if (!pool.length) throw new Error(`No covers for ${course}`);
  const picks = Array.from({ length: COLS * ROWS }, (_, i) => pool[Math.floor((i * pool.length) / (COLS * ROWS)) % pool.length]);
  const tiles = await Promise.all(picks.map(async (cover, i) => ({
    input: await sharp(path.join(root, 'public', cover), { density: 96 })
      .resize(W, H, { fit: 'cover', position: 'attention' })
      .toBuffer(),
    left: (i % COLS) * W,
    top: Math.floor(i / COLS) * H,
  })));
  const out = path.join(root, 'public/course-stage', `${slug}-wall.webp`);
  await sharp({ create: { width: COLS * W, height: ROWS * H, channels: 3, background: '#000' } })
    .composite(tiles)
    .webp({ quality: 64 })
    .toFile(out);
  console.log(`${slug}: ${pool.length} covers in pool, wrote ${path.relative(root, out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
}
