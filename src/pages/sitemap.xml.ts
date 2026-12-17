// sitemap.xml — built at deploy time from the list below.
// If you add a page to src/pages/, add its path here too.
import type { APIRoute } from 'astro';
import { learningHubs } from '../data/learningHubs';
import passConfig from '../data/pass-config.json';
import { remixPublicRoutes } from '../data/remixCatalog';
import { storyHubs } from '../data/storyhubs';

const paths = [
  '/',
  ...(passConfig.checkInEnabled ? ['/check-in/'] : []),
  '/first-day-materials/',
  '/us-history/',
  '/us-history/syllabus/',
  '/storyhubs/',
  '/storyhubs/view/ush9-bytesize-why-they-fought/',
  ...storyHubs.map((hub) => hub.href),
  '/hidden-history/',
  '/hidden-history/syllabus/',
  '/beyond-the-scoreboard/',
  '/beyond-the-scoreboard/syllabus/',
  '/resources/',
  '/news/',
  '/curiosity-desk/',
  ...remixPublicRoutes,
  '/learning-hubs/',
  ...learningHubs.map((hub) => `/learn/${hub.courseSlug}/${hub.slug}/`),
  '/simulations/',
  '/market/',
  '/games/',
  '/hubs/blitzkrieg/',
  '/hubs/ww2-turning-points/',
  '/hubs/bridge-lab/',
  '/hubs/breakaway/',
  '/hubs/boss-fight-review.html',
  '/hubs/evidence-locker.html',
  '/hubs/reconstruction-case-file-student.html',
  '/hubs/situation-room.html',
  '/hubs/bts-bs-high-student.html',
  '/hubs/hh-roswell-signal.html',
  '/checklings/',
  '/hubs/ush9-progressive-era-jeopardy-v3.html',
  '/hubs/ush9-wwi-jeopardy.html',
  '/hubs/ush9-medal-of-honor.html',
  '/hubs/bts-michigan-athletes.html',
  '/hubs/ush9-medal-of-honor-exemplar.html',
  '/hubs/ush9-medal-of-honor-guide.html',
  '/hubs/the-league.html',
  '/hubs/tale-of-the-tape.html',
  '/hubs/blacktop-kings.html',
  '/hubs/dry-county/',
  '/hubs/pond/',
  '/glossary/',
  '/detour-shelf/',
  '/tools/',
  '/ready/',
  ...(passConfig.enabled ? ['/pass/', '/pass-setup/'] : []),
  '/calendar/',
  '/fact-check-friday/',
  '/showcase/',
  '/announcements/',
  '/about/',
];

export const GET: APIRoute = ({ site }) => {
  const urls = paths
    .map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
