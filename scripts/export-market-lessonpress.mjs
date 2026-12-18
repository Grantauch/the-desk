// Writes the Lesson Press copy of the class stock market pages.
// Usage: node scripts/export-market-lessonpress.mjs <folder>
// The folder gets index.html, teacher/index.html and assets/, ready to be
// public/trade/ in the thelessonpress repo. The scripts and styles are the
// same files grant-desk.com serves. The two page shells differ, and the store
// copy adds its own theme and fonts from services/market/lessonpress/assets.
import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export async function exportLessonPress(target) {
  const out = resolve(target);
  await mkdir(resolve(out, 'teacher'), { recursive: true });
  await cp(resolve(root, 'public/market/assets'), resolve(out, 'assets'), { recursive: true });
  await cp(resolve(root, 'services/market/lessonpress/assets'), resolve(out, 'assets'), { recursive: true });
  await cp(resolve(root, 'services/market/lessonpress/index.html'), resolve(out, 'index.html'));
  await cp(resolve(root, 'services/market/lessonpress/teacher/index.html'), resolve(out, 'teacher/index.html'));
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv[2];
  if (!target) { console.error('Give the folder to write, for example ../thelessonpress/public/trade'); process.exit(1); }
  console.log(`Wrote ${await exportLessonPress(target)}`);
}
