// courseShelves.ts — puts every StoryHub and course game on the right shelf of its course page.
//
// The StoryHub catalog (storyhubs.ts) labels units loosely ("unit 02 / the gilded age",
// "bytesize / presidents 18 and 19"). Course pages need each lesson under one real unit.
// Rules below read the catalog label; `overrides` wins for any hub a rule gets wrong.
// A hub no rule matches still shows up, on the course's last series shelf, so a new
// StoryHub is never missing from its course page.
import { storyHubs, type StoryHub } from './storyhubs.ts';
import { interactiveExperiences } from './interactiveExperiences.ts';

export type CourseKey = 'US History' | 'Hidden History' | 'Beyond the Scoreboard';

export interface ShelfItem {
  kind: 'story' | 'bytesize' | 'play';
  href: string;
  title: string;
  period: string;
  question: string;
  cover?: string;
  coverAlt?: string;
  badge?: string;
  start: number;
  search: string;
}

export interface SeriesShelf {
  id: string;
  title: string;
  /** Short label for the jump bar. */
  chip?: string;
  blurb: string;
}

interface Extra {
  href: string;
  title: string;
  period: string;
  question: string;
  cover: string;
  coverAlt: string;
  target: string;
  badge?: string;
}

interface CourseShelfConfig {
  catalogCourses: string[];
  playCourses: string[];
  rules: [RegExp, string][];
  overrides: Record<string, string>;
  series: SeriesShelf[];
  playTargets: Record<string, string>;
  extras: Extra[];
}

const ALL_CLASSES_PLAY = new Set([
  '/hubs/jeopardy-buzz.html',
  '/hubs/evidence-locker.html',
  '/hubs/boss-fight-review.html',
  '/hubs/classroom-jeopardy.html',
  '/hubs/constitution-day-2026-09-18.html',
]);

const config: Record<CourseKey, CourseShelfConfig> = {
  'US History': {
    catalogCourses: ['us history 9', 'us history'],
    playCourses: ['u.s. history 9', 'us history'],
    rules: [
      [/reconstruction|foundations/, 'Reconstruction'],
      [/gilded|industrializ|presidents (18|20|22)/, 'The Gilded Age'],
      [/progressive|muckrak|empire/, 'The Progressive Era & Empire'],
      [/world war ii|pacific/, 'World War II'],
      [/world war i|great war|1920s|roaring|harlem/, 'WWI & the Twenties'],
      [/depression|new deal/, 'Depression & the New Deal'],
      [/cold war/, 'Cold War America'],
      [/civil rights/, 'Civil Rights & the Soundtrack of a Movement'],
      [/vietnam|watergate/, 'Vietnam to Watergate'],
      [/reagan/, 'Reagan to Right Now'],
    ],
    overrides: {},
    series: [],
    playTargets: {
      '/hubs/reconstruction-case-file-student.html': 'Reconstruction',
      '/hubs/empire-exchange.html': 'The Gilded Age',
      '/hubs/robber-barons.html': 'The Gilded Age',
      '/hubs/ush9-splendid-little-war.html': 'The Progressive Era & Empire',
      '/hubs/ush9-stop-the-presses.html': 'The Progressive Era & Empire',
      '/hubs/ush9-square-deal.html': 'The Progressive Era & Empire',
      '/hubs/ush9-progressive-era-jeopardy-v3.html': 'The Progressive Era & Empire',
      '/hubs/ush9-muckrakers-review.html': 'The Progressive Era & Empire',
      '/hubs/ush9-over-there.html': 'WWI & the Twenties',
      '/hubs/ush9-the-line.html': 'WWI & the Twenties',
      '/hubs/ush9-over-the-somme.html': 'WWI & the Twenties',
      '/hubs/ush9-the-arsenal.html': 'WWI & the Twenties',
      '/hubs/ush9-over-the-top.html': 'WWI & the Twenties',
      '/hubs/ush9-wwi-jeopardy.html': 'WWI & the Twenties',
      '/hubs/ush9-medal-of-honor.html': 'WWI & the Twenties',
      '/hubs/blitzkrieg/': 'World War II',
      '/hubs/situation-room.html': 'Cold War America',
    },
    extras: [],
  },
  'Hidden History': {
    catalogCourses: ['hidden history'],
    playCourses: ['hidden history'],
    rules: [
      [/official story|roswell/, 'The Official Story vs. The Rumor'],
      [/watergate|follow the evidence/, 'Follow the Evidence'],
      [/reading the record|pearl harbor/, 'Reading the Record'],
      [/trust and verify|mkultra|extraordinary claims/, 'Trust and Verify'],
      [/watching the watchers|cointelpro/, 'Watching the Watchers'],
      [/the verdict/, 'The Verdict'],
      [/mind games|rabbit hole/, 'series:mind-games'],
      [/history is still happening/, 'series:still-happening'],
      [/organized crime|mafia/, 'series:organized-crime'],
    ],
    overrides: {},
    series: [
      { id: 'mind-games', title: 'mind games', blurb: 'The psychology side of the course: why brains fall for a pattern, a panic or a perfect story.' },
      { id: 'organized-crime', title: 'american organized crime', chip: 'organized crime', blurb: 'How the Mafia grew in American cities, and what the record proves about it.' },
      { id: 'still-happening', title: 'history is still happening', chip: 'still happening', blurb: 'Recent history you lived through, read like a historian would read 1947.' },
      { id: 'case-files', title: 'case files & special editions', chip: 'case files', blurb: 'Standalone investigations and Friday features from across the year.' },
    ],
    playTargets: {
      '/hubs/hh-roswell-signal.html': 'The Official Story vs. The Rumor',
      '/hubs/hidden-history-unit1.html': 'The Official Story vs. The Rumor',
      '/hubs/jeopardy-hidden-history-unit1.html': 'The Official Story vs. The Rumor',
      '/hubs/hh-mkultra-review.html': 'Trust and Verify',
    },
    extras: [],
  },
  'Beyond the Scoreboard': {
    catalogCourses: ['beyond the scoreboard'],
    playCourses: ['beyond the scoreboard'],
    rules: [
      [/inventing american sport|unit 01/, 'Inventing American Sport, 1860s–1900'],
      [/national stage|unit 02/, 'The National Stage, 1900–1945'],
      [/jackie robinson|integration/, 'Integration and the Cold War, 1945–1963'],
      [/athlete revolt|unit 04/, 'The Athlete Revolt, 1967–1980'],
      [/money game|friday night|labor and the media/, 'The Money Game, 1979–2005'],
      [/modern arena|unit 06|second chances|media and the athlete|cheating/, 'The Modern Arena, 2005–today'],
      [/olympic/, 'series:olympics'],
      [/invincible|routes to the nfl/, 'series:route-tree'],
    ],
    overrides: {},
    series: [
      { id: 'olympics', title: 'the olympic games', chip: 'olympics', blurb: 'Athens 1896 to Paris 2024: the games, the judging and the teams that carried a country.' },
      { id: 'route-tree', title: 'the route tree', blurb: 'Vince Papale and the wild roads players took to an NFL roster, with two ways to do the assignment.' },
      { id: 'specials', title: 'special editions', blurb: 'Standalone stories built for one class or one big question.' },
    ],
    playTargets: {
      '/hubs/jeopardy-scoreboard-unit1.html': 'Inventing American Sport, 1860s–1900',
      '/hubs/scoreboard-unit1.html': 'Inventing American Sport, 1860s–1900',
      '/hubs/tale-of-the-tape.html': 'The National Stage, 1900–1945',
      '/hubs/bts-robinson-review.html': 'Integration and the Cold War, 1945–1963',
      '/hubs/the-league.html': 'The Money Game, 1979–2005',
      '/hubs/bts-bs-high-student.html': 'The Modern Arena, 2005–today',
    },
    extras: [
      {
        href: '/hubs/bts-the-olympiad.html',
        title: 'The Olympiad',
        period: '1896–2008',
        question: 'Travel stadium to stadium from Athens 1896 to Beijing 2008 and see what each host city wanted the world to believe.',
        cover: '/hubs/olympiad/1896-panathenaic-stadium.jpg',
        coverAlt: 'The marble Panathenaic Stadium in Athens packed for the first modern Olympic Games in 1896',
        target: 'series:olympics',
      },
    ],
  },
};

const firstYear = (period: string) => {
  const match = period.match(/\d{4}/);
  return match ? Number(match[0]) : 9999;
};

const searchText = (...parts: (string | string[] | undefined)[]) =>
  parts.flat().filter(Boolean).join(' ').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

const storyItem = (hub: StoryHub): ShelfItem => ({
  kind: hub.bytesize ? 'bytesize' : 'story',
  href: hub.href,
  title: hub.title,
  period: hub.period,
  question: hub.question,
  cover: hub.cover,
  coverAlt: hub.coverAlt,
  badge: hub.bytesize ?? hub.edition,
  start: firstYear(hub.period),
  search: searchText(hub.title, hub.question, hub.period, hub.unit, hub.topics, hub.bytesize, hub.edition),
});

export interface CourseShelves {
  units: Map<string, ShelfItem[]>;
  series: { shelf: SeriesShelf; items: ShelfItem[] }[];
  play: ShelfItem[];
  storyCount: number;
  playCount: number;
}

export function buildCourseShelves(course: CourseKey, unitNames: string[]): CourseShelves {
  const c = config[course];
  const fallback = c.series.at(-1)?.id;
  const units = new Map(unitNames.map((name) => [name, [] as ShelfItem[]]));
  const seriesItems = new Map(c.series.map((shelf) => [shelf.id, [] as ShelfItem[]]));
  const play: ShelfItem[] = [];
  const seen = new Set<string>();

  const place = (target: string | undefined, item: ShelfItem, spill: ShelfItem[] | undefined) => {
    if (target?.startsWith('series:') && seriesItems.has(target.slice(7))) seriesItems.get(target.slice(7))!.push(item);
    else if (target && units.has(target)) units.get(target)!.push(item);
    else if (spill) spill.push(item);
    else if (fallback) seriesItems.get(fallback)!.push(item);
    else units.get(unitNames.at(-1)!)!.push(item);
  };

  let storyCount = 0;
  for (const hub of storyHubs) {
    if (!c.catalogCourses.includes(hub.course) || seen.has(hub.href)) continue;
    seen.add(hub.href);
    storyCount += 1;
    const label = hub.unit.toLowerCase();
    const target = c.overrides[hub.slug] ?? c.rules.find(([pattern]) => pattern.test(label))?.[1];
    place(target, storyItem(hub), undefined);
  }

  for (const extra of c.extras) {
    if (seen.has(extra.href)) continue;
    seen.add(extra.href);
    storyCount += 1;
    place(extra.target, {
      kind: 'story',
      href: extra.href,
      title: extra.title,
      period: extra.period,
      question: extra.question,
      cover: extra.cover,
      coverAlt: extra.coverAlt,
      badge: extra.badge,
      start: firstYear(extra.period),
      search: searchText(extra.title, extra.question, extra.period),
    }, undefined);
  }

  let playCount = 0;
  for (const hub of interactiveExperiences) {
    if (hub.archived || seen.has(hub.href)) continue;
    const mine = c.playCourses.includes(hub.course.toLowerCase()) || c.playCourses.includes(hub.course);
    if (!mine && !(hub.course === 'all classes' && ALL_CLASSES_PLAY.has(hub.href))) continue;
    seen.add(hub.href);
    playCount += 1;
    place(c.playTargets[hub.href], {
      kind: 'play',
      href: hub.href,
      title: hub.name,
      period: hub.previewEyebrow,
      question: hub.blurb,
      badge: hub.kind,
      start: firstYear(hub.previewEyebrow),
      search: searchText(hub.name, hub.blurb, hub.kind, hub.previewEyebrow, hub.section),
    }, play);
  }

  const order = (a: ShelfItem, b: ShelfItem) => a.start - b.start || a.title.localeCompare(b.title);
  for (const list of units.values()) list.sort(order);
  for (const list of seriesItems.values()) list.sort(order);
  play.sort((a, b) => a.title.localeCompare(b.title));

  return {
    units,
    series: c.series.map((shelf) => ({ shelf, items: seriesItems.get(shelf.id)! })).filter(({ items }) => items.length > 0),
    play,
    storyCount,
    playCount,
  };
}

/** Same-origin covers for a course, in catalog order. The cover wall script reads this. */
export function coverPool(course: CourseKey) {
  const c = config[course];
  return [
    ...storyHubs.filter((hub) => c.catalogCourses.includes(hub.course)).map((hub) => hub.cover),
    ...c.extras.map((extra) => extra.cover),
  ].filter((cover) => cover.startsWith('/'));
}
